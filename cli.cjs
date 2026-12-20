#!/usr/bin/env node
// Only review, decision and the legacy waitlist command contact Lootlet.
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const {plan} = require('./sdk.js');
function main([command, file, ...chosen]) {
  if (!file || !['preview','signup','approve-demo','install','status'].includes(command)) {
    throw Error('Usage: node cli.cjs preview|signup|status|approve-demo|install game.json [event_id ...]');
  }
  const manifest = path.resolve(file);
  const dir = path.dirname(manifest);
  const game = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const url = new URL(command==='preview'?'https://offline.example/':game.url);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw Error('Use a public game URL without tokens, query strings or credentials.');
  const candidates = plan(game);
  const fingerprint = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const bundle = fs.readFileSync(path.join(__dirname,'sdk.js'),'utf8');
  const revision = fingerprint({game, candidates, bundle});
  const write = (name, data) => fs.writeFileSync(path.join(dir, name),data,{flag:'wx',mode:0o600});
  const load = name => JSON.parse(fs.readFileSync(path.join(dir, name),'utf8'));
  const request = 'lootlet.request.json', approval = 'lootlet.approval.json', target = 'lootlet.preview.js';
  function installPreview(ids){
  const config = JSON.stringify({events:game.events}).replace(/</g,'\\u003c');
  write(target,bundle+'\nglobalThis.lootlet = globalThis.LootletPreview.create('+config+','+JSON.stringify(ids)+');\n');
  }
  if(command==='preview'){
    const eligible=candidates.filter(x=>x.format).map(x=>x.id);
    const selected=[...new Set(chosen.length?chosen:eligible)];
    if(!selected.length||selected.some(id=>!eligible.includes(id)))throw Error('Choose eligible preview events only.');
    installPreview(selected);
    return {status:'installed-preview',script:target,selected,network:false,live_ads:false};
  }
  if (command === 'signup') {
    const record = {mode:'local-demo', url:url.href, revision, candidates};
    write(request,JSON.stringify(record,null,2));
    return {...record, status:'pending'};
  }
  if (load(request).revision !== revision) throw Error('Changed game or SDK. Repeat review in a clean staging folder.');
  const allowed = id => candidates.some(c => c.id === id && c.format);
  if (command === 'approve-demo') {
    if (!chosen.length || !chosen.every(allowed)) throw Error('Choose eligible event IDs explicitly.');
    const approved = {mode:'local-demo', revision, approvedIds:[...new Set(chosen)]};
    write(approval,JSON.stringify(approved,null,2));
    return approved;
  }
  if (command === 'status' && !fs.existsSync(path.join(dir, approval))) return {status:'pending', candidates};
  const record = load(approval);
  const ids = record.approvedIds;
  if (record.mode !== 'local-demo' || record.revision !== revision || !Array.isArray(ids) || !ids.length || !ids.every(allowed))
    throw Error('Invalid demo review. Repeat review in a clean staging folder.');
  if (command === 'status') return {status:'approved-demo', approvedIds:ids};
  installPreview(ids);
  return {status:'installed-demo', script:target, approvedIds:ids, network:false};
}
async function waitlist(args){
  if(args.length!==1||args[0]!=='--creator-authorized'||process.stdin.isTTY)
    throw Error('Use node cli.cjs waitlist --creator-authorized with the creator-approved JSON on standard input.');
  const chunks=[];let size=0;
  for await(const part of process.stdin){
    if((size+=part.length)>4096)throw Error('Input exceeds 4096 bytes.');
    chunks.push(part);
  }
  let data;
  try{data=JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/,''))}
  catch{throw Error('Provide one UTF-8 JSON object on standard input.')}
  const fields=['email','agent','creator_authorized','monthly_sessions','game_url'];
  if(data?.creator_authorized!==true||typeof data.email!=='string'||typeof data.agent!=='string'||Object.keys(data).some(k=>!fields.includes(k)))
    throw Error('Expected creator_authorized=true, email and agent. Optional fields are game_url and monthly_sessions.');
  if(data.game_url!==undefined){
    let u;try{u=new URL(data.game_url)}catch{throw Error('Invalid public game URL.')}
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||/[?#]/.test(data.game_url))
      throw Error('Supply a public HTTP or HTTPS game URL without credentials, custom ports, fragments or query parameters.');
  }
  const res=await fetch('https://lootlet.beartw.com/api/v1/waitlist',{method:'POST',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
  const body=await res.json();
  if(res.status!==202||body.status!=='pending_verification'||body.ad_approval!==false){
    const retry=res.headers.get('retry-after');
    throw Error('Waitlist HTTP '+res.status+' '+(body.error||'unexpected_response')+(retry?' Retry after '+retry+' seconds.':''));
  }
  return body;
}
async function run(){
  const args=process.argv.slice(2);
  if(!args.length||['help','--help','-h'].includes(args[0])){
    console.log([
      'Lootlet | Monetize an existing browser game',
      '  monetize [--no-scan] [--json]   Install local preview and a production script',
      '  preview game.json [event_ids]   Build custom placements from a manifest',
      '  review <https-url> --creator-authorized   Submit only the approved public URL',
      '  decision <local_id>             Check a review from the same device',
      'Delivery stays off until authorized and activated. See https://lootlet.beartw.com/sdk'
    ].join('\n'));return;
  }
  if(args[0]==='--version'){ console.log(require('./package.json').version);return }
  if(args[0]==='monetize'){
    const {monetize,summary}=require('./monetize.cjs');
    const result=monetize(args.slice(1));
    console.log(args.includes('--json')?JSON.stringify(result,null,2):summary(result));return;
  }
  if(args[0]==='review'||args[0]==='decision'){
    console.log(JSON.stringify(await require('./review.cjs').review(args),null,2));return;
  }
  const result=args[0]==='waitlist'?await waitlist(args.slice(1)):main(args);
  console.log(JSON.stringify(result,null,2));
}
run().catch(e=>{console.error(JSON.stringify({error:e.message}));process.exitCode=1;});
