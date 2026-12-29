'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const {monetize}=require('./monetize.cjs');
const {review}=require('./review.cjs');
const {randomUUID}=require('node:crypto');

function temp(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'lootlet-preview-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  return root;
}
test('a real CLI invocation installs a preview and returns game-specific hints',t=>{
  const cwd=temp(t);
  fs.writeFileSync(path.join(cwd,'game.js'),'// gameOver\nfunction onGameOver() { /* unchanged */ }\nfunction showResults(){}');
  fs.mkdirSync(path.join(cwd,'node_modules'));
  fs.writeFileSync(path.join(cwd,'node_modules','ignore.js'),'showResults()');
  fs.writeFileSync(path.join(cwd,'.hidden.js'),'gameOver()');
  const run=spawnSync(process.execPath,[path.join(__dirname,'cli.cjs'),'monetize','--json'],{cwd,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  const info=JSON.parse(run.stdout);
  assert.equal(info.live_ads,false);
  assert.equal(info.submitted,false);
  assert.match(info.next,/rewarded retry/);
  assert.equal(info.review_url,'https://lootlet.beartw.com/agents#direct');
  assert.equal(info.submitted,false);
  assert.equal(info.scan.inspected,1);
  assert.deepEqual(info.scan.hints.map(h=>[h.slot,h.line]),[['game_over',2],['results',3]]);
  assert.ok(!run.stdout.includes('unchanged'));
  for(const key of ['preview','guide','script'])assert.ok(fs.statSync(path.join(cwd,info[key])).isFile());
  assert.equal(info.production,'lootlet/lootlet.production.js');
  const code=fs.readFileSync(path.join(cwd,info.production),'utf8');
  assert.doesNotMatch(code,/fixture-access|TEST_PARTNERS|TEST AD|[Ss]ample ad|OPERATOR|rtb-sandbox/);
  const sdk={URL,AbortController,AbortSignal,location:{href:'https://game.dev/play'},fetch(){assert.fail('unexpected request')}};
  vm.runInNewContext(code,sdk);
  assert.equal(sdk.lootlet.version,'0.4.2');
  assert.equal(sdk.lootlet.enter('game_over'),null);
  assert.match(fs.readFileSync(path.join(cwd,'game.js'),'utf8'),/unchanged/);
  assert.equal(monetize(['--no-scan'],cwd).status,'already-installed');
  assert.equal(monetize(['--no-scan'],cwd).scan,null);
});
test('existing user files and unknown arguments are protected',t=>{
  const dir=temp(t);
  assert.throws(()=>monetize(['--live'],dir),/Usage/);
  const file=path.join(dir,'lootlet');
  fs.writeFileSync(file,'original');
  assert.throws(()=>monetize([],dir),/Nothing was replaced/);
  assert.equal(fs.readFileSync(file,'utf8'),'original');
});
test('generated script protects gameplay and opt-in and works without a DOM',async t=>{
  const dir=temp(t),info=monetize([],dir);
  const sandbox={AbortController,clearTimeout,setTimeout,Event};
  const source=fs.readFileSync(path.join(dir,info.script),'utf8');
  assert.doesNotMatch(source,/fetch\(|XMLHttpRequest|localStorage|sendBeacon/);
  vm.runInNewContext(source,sandbox);
  const sdk=sandbox.lootlet;
  assert.equal(sdk.enter('playing'),null);
  assert.equal((await sdk.interstitial()).status,'blocked');
  assert.equal(sdk.enter('game_over').format,'rewarded');
  assert.equal((await sdk.rewarded(new Event('click'))).status,'opt_in_required');
  sdk.enter('results');
  assert.equal((await sdk.interstitial()).status,'unfilled');
});
test('explicit permission and clean public URLs required before sending',async t=>{
  const home=temp(t);
  let calls=0;
  const send=()=>{calls++;throw Error('unexpected call')};
  for(const params of [['review','https://publicgame.dev'],...['http://game.dev','https://game.dev/?key=1','https://example.com','https://localhost','https://a:b@game.dev','https://127.0.0.1'].map(u=>['review',u,'--creator-authorized']),['decision','../bad']]){
    await assert.rejects(review(params,{home,send}));
  }
  assert.equal(calls,0);
});
test('mock review submits only URL and permission and keeps receipt out of output',async t=>{
  const home=temp(t),receipt=randomUUID();
  const send=async (endpoint,req)=>{
    assert.equal(endpoint,'https://lootlet.beartw.com/api/v1/reviews');
    assert.equal(req.redirect,'error');
    if(req.method==='POST'){
      assert.deepEqual(JSON.parse(req.body),{game_url:'https://game.dev/play',creator_authorized:true});
      return Response.json({status:'received',receipt,ad_approval:false},{status:202});
    }
    assert.equal(req.headers.Authorization,'Bearer '+receipt);
    return Response.json({review:'approved',live_ads:false});
  };
  const result=await review(['review','https://game.dev/play','--creator-authorized'],{home,send});
  assert.equal(JSON.stringify(result).includes(receipt),false);
  const decision=await review(['decision',result.local_id],{home,send});
  assert.deepEqual(decision,{review:'approved',live_ads:false});
});
test('review failures never claim success',async t=>{
  const home=temp(t);
  for(const send of [async()=>Response.json({},{status:429}),async()=>Response.json({status:'received'},{status:202})]){
    await assert.rejects(review(['review','https://game.dev/play','--creator-authorized'],{home,send}));
  }
});
