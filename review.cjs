'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {randomUUID}=require('node:crypto');
const endpoint='https://lootlet.beartw.com/api/v1/reviews';
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
async function review([action,param,permission,...rest],{home=os.homedir(),send=fetch}={}){
  const folder=path.join(home,'.lootlet-review-receipts');
  const req={redirect:'error',signal:AbortSignal.timeout(15000)};
  if(action==='review'){
    if(permission!=='--creator-authorized'||rest.length||!param)throw Error('Only with creator permission: lootlet review https://your-game.example/play --creator-authorized');
    let u;
    try{u=new URL(param)}catch{throw Error('Use a public HTTPS game link.')}
    if(!/^https:\/\//i.test(param)||u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>512||/[?#\\\s]/.test(param)||
       !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(u.hostname)||/\.(local|localhost|internal|invalid|test|example)$/i.test(u.hostname)||/(^|\.)example\.(com|org|net)$/.test(u.hostname))
      throw Error('Provide a public HTTPS game link without a login, port, query, fragment or sample domain.');
    const rel=path.relative(process.cwd(),folder);
    if(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep))throw Error('Run from a project below your home directory so the receipt stays outside the project.');
    try{fs.mkdirSync(folder,{mode:0o700})}catch(e){if(e.code!=='EEXIST')throw e}
    const dir=fs.lstatSync(folder);
    if(!dir.isDirectory()||dir.isSymbolicLink()||(process.platform!=='win32'&&(dir.mode&0o077)))throw Error('Receipt directory must be private.');
    const id=randomUUID(), file=path.join(folder,id);
    const fd=fs.openSync(file,'wx',0o600);
    let saved=false;
    try{
      const response=await send(endpoint,{...req,method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({game_url:u.href,creator_authorized:true})});
      if(response.status!==202)throw Error('Game review request failed. HTTP '+response.status+'.');
      const body=await response.json();
      if(body.status!=='received'||body.ad_approval!==false||typeof body.receipt!=='string'||!uuid.test(body.receipt))throw Error('No valid review receipt. Do not automatically resubmit.');
      fs.writeFileSync(fd,body.receipt);saved=true;
      return {status:'received',local_id:id,live_ads:false,next:'Use decision '+id+' from this device within 30 days.'};
    }finally{fs.closeSync(fd);if(!saved)fs.unlinkSync(file)}
  }
  if(action!=='decision'||!uuid.test(param||'')||permission!==undefined||rest.length)throw Error('Usage: lootlet decision <local_id>');
  const file=path.join(folder,param);
  let receipt;
  try{
    if(!fs.lstatSync(folder).isDirectory()||!fs.lstatSync(file).isFile())throw Error();
    receipt=fs.readFileSync(file,'utf8');
    if(!uuid.test(receipt))throw Error();
  }catch{throw Error('No valid receipt for this local ID on this device.')}
  const response=await send(endpoint,{...req,headers:{Authorization:'Bearer '+receipt}});
  if(response.status===404)throw Error('Receipt unknown or expired.');
  if(response.status!==200)throw Error('Review check failed. HTTP '+response.status+'.');
  const body=await response.json();
  if(!['pending','approved','declined'].includes(body.review)||typeof body.live_ads!=='boolean'||(body.live_ads&&body.review!=='approved'))throw Error('Unrecognized review decision.');
  return {review:body.review,live_ads:body.live_ads};
}
module.exports={review};
