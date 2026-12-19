'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const {plan,create}=require('./sdk.js');
const game=require('./sample/game.json');
async function testPlaybackTimers(){
  // Virtual time covers a 30-second ad without slowing down the suite.
  const timers=new Map();
  let now=0, serial=0;
  const context={AbortController,
    setTimeout(fn,ms){timers.set(++serial,{fn,due:now+ms});return serial},
    clearTimeout(id){timers.delete(id)}
  };
  require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'sdk.js'),'utf8'),context);
  function advance(ms){
    now+=ms;
    for(const [key,timer] of timers)if(timer.due<=now){timers.delete(key);timer.fn()}
  }
  function attempt(timeoutMs){
    const sdk=context.LootletPreview.create(game,['results']);
    sdk.enter('results');
    let start,complete,signal;
    const pending=sdk.show('results',{timeoutMs,render:args=>{
      start=args.onPlaybackStart;signal=args.signal;
      return new Promise(resolve=>{complete=()=>resolve('completed')});
    }});
    return {start,complete,signal,pending,cancel:()=>sdk.enter('race_active')};
  }
  const long=attempt();
  advance(14000);long.start();advance(30000);long.complete();
  assert.equal((await long.pending).status,'completed');
  assert.equal(timers.size,0);
  const loading=attempt(1000);
  advance(1000);loading.start();assert.equal(timers.size,0);
  assert.equal((await loading.pending).status,'timeout');
  assert.ok(loading.signal.aborted);
  assert.equal(timers.size,0);
  const stalled=attempt();
  stalled.start();advance(89999);stalled.start();advance(1);assert.equal(timers.size,0);
  const expired=await stalled.pending;
  assert.equal(expired.status,'timeout');assert.equal(expired.grant,false);
  assert.ok(stalled.signal.aborted);assert.equal(timers.size,0);
  const cancelled=attempt();
  cancelled.start();cancelled.cancel();cancelled.start();cancelled.complete();
  assert.equal((await cancelled.pending).status,'cancelled');
  assert.equal(timers.size,0);
}
const root=fs.mkdtempSync(path.join(os.tmpdir(),'lootlet-check-'));
const manifest=path.join(root,'game.json');
const writeManifest=data=>fs.writeFileSync(manifest,JSON.stringify(data));
const cli=(expected,command,...ids)=>{
  const run=spawnSync(process.execPath,[path.join(__dirname,'cli.cjs'),command,manifest,...ids],{encoding:'utf8'});
  assert.equal(run.status,expected,run.stderr||run.stdout);
  return JSON.parse(run.status===0?run.stdout:run.stderr);
};
(async()=>{
  await testPlaybackTimers();
  writeManifest({events:game.events});
  cli(1,'preview','race_active');
  const preview=cli(0,'preview','time_up','results');
  assert.equal(preview.network,false);
  assert.equal(preview.live_ads,false);
  assert.deepEqual(preview.selected,['time_up','results']);
  assert.deepEqual(fs.readdirSync(root).sort(),['game.json','lootlet.preview.js']);
  cli(1,'preview');
  fs.unlinkSync(path.join(root,'lootlet.preview.js'));
  writeManifest(game);
  assert.equal(cli(0,'signup').status,'pending');
  cli(1,'install');
  cli(1,'approve-demo','race_active');
  cli(0,'approve-demo','results');
  writeManifest({...game,url:'https://different.example/'});
  cli(1,'install');
  writeManifest(game);
  assert.equal(cli(0,'install').network,false);
  cli(1,'install');
  const sandbox={};
  require('node:vm').runInNewContext(fs.readFileSync(path.join(root,'lootlet.preview.js'),'utf8'),sandbox);
  assert.equal(sandbox.lootlet.enter('time_up'),null);
  assert.equal(sandbox.lootlet.enter('results').format,'interstitial');
  assert.equal(plan({events:[{id:'other',phase:'unknown'}]})[0].format,null);
  assert.equal(plan({events:[{id:'menu',phase:'menu'}]})[0].format,null);
  assert.throws(()=>plan({events:[game.events[0],game.events[0]]}));
  const sdk=create(game,['time_up','results']);
  assert.equal(sdk.enter('race_active'),null);
  assert.equal(sdk.enter('main_menu'),null);
  sdk.enter('time_up');
  assert.equal((await sdk.show('time_up',{render:()=> 'completed'})).status,'opt_in_required');
  sdk.enter('results');
  const open=sdk.show('results',{render:()=>new Promise(()=>{})});
  assert.equal((await sdk.show('results')).status,'blocked');
  sdk.enter('race_active');
  assert.equal((await open).status,'cancelled');
  for(const [expected,render] of [['timeout',()=>new Promise(()=>{})],['unfilled',()=>{throw Error('sample')}],['unfilled',()=> 'unfilled'],['skipped',()=> 'skipped']]){
    sdk.enter('results');
    const result=await sdk.show('results',{render,timeoutMs:30});
    assert.equal(result.status,expected);assert.equal(result.grant,false);
  }
  assert.equal(sdk.enter('results'),null);
  console.log('PASS: signup, approval, stale review, install, no overwrite, placement rules, opt-in, duplicate calls, cancellation, loading and playback timeouts, error, no-fill, skip, cap.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  for(const file of ['game.json','lootlet.request.json','lootlet.approval.json','lootlet.preview.js']){
    const name=path.join(root,file);
    if(fs.existsSync(name))fs.unlinkSync(name);
  }
  fs.rmdirSync(root);
});
