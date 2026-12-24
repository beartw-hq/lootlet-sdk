// Lootlet production adapter. The CLI appends this to the placement state machine.
// No bid or network access on load. No simulated credits, storage or partner keys.
(function(root){
'use strict';
if('lootlet' in root)return;
const endpoint='https://lootlet-delivery.beartw.workers.dev';
function secure(link){
  try{const url=new URL(link);return url.protocol==='https:'&&!url.username&&!url.password}
  catch{return false}
}
function videoRenderer({token}) {
  return async ({slot,signal,onPlaybackStart})=>{
    const api=new URL(endpoint);
    if(api.protocol!=='https:'||
       signal.aborted||!['rewarded','interstitial'].includes(slot.format))return 'unfilled';
    const post=async(path,body,timeout)=>{
      const res=await fetch(api.origin+path,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),
        signal:AbortSignal.any([signal,AbortSignal.timeout(timeout)])});
      if(!res.ok)throw Error('request failed');
      const data=await res.json();
      if(data.test!==false||data.live!==true)throw Error('invalid delivery');
      return data;
    };
    let ad;
    try{
      ad=await post('/v1/auction',{width:innerWidth,height:innerHeight,breakAllowed:true,fullscreen:true,
        optedIn:slot.format==='rewarded'},8500);
    } catch{return 'unfilled'}
    if(!ad.fill||signal.aborted||!secure(ad.media)||(ad.click&&!secure(ad.click))||!Number.isFinite(ad.seconds)||ad.seconds<1||ad.seconds>60)return 'unfilled';
    return new Promise(resolve=>{
      const dialog=document.createElement('dialog'),player=document.createElement('video');
      const skip=document.createElement('button'),visit=document.createElement('a');
      const screen=document.createElement('div'),label=document.createElement('strong');
      let next=0,stopped=false,settled=false,series=Promise.resolve(),watchdog;
      function finish(status) {
        if(settled)return;
        settled=true;
        stopped=true;
        clearTimeout(watchdog);
        signal.removeEventListener('abort',cancel);
        document.removeEventListener('visibilitychange',visibility);
        player.pause();player.removeAttribute('src');player.load();
        if(dialog.open)dialog.close();
        dialog.remove();
        resolve(status);
      }
      function cancel(){finish('unfilled')}
      function send(event,errorCode){
        series=series.then(async()=>{
          if(settled)return;
          const reply=await post('/v1/event',{event,errorCode},3500);
          if(reply.event!==event)throw Error('invalid transition');
          return reply;
        });
        series.catch(cancel);
        return series;
      }
      function end(event,code){
        if(stopped)return;
        stopped=true;
        clearTimeout(watchdog);
        player.pause();
        skip.disabled=true;
        send(event,code).then(reply=>{
          if(event==='skip')finish('skipped');
          else if(event==='complete' && (slot.format!=='rewarded'||reply?.grant===true))finish('completed');
          else cancel();
        },cancel);
      }
      const events=['impression','start','firstQuartile','midpoint','thirdQuartile'];
      function progress(){
        if(stopped||next<2)return;
        const time=player.currentTime;
        while(next<events.length&&time>=ad.seconds*(next-1)/4)send(events[next++]);
        skip.disabled=time+0.02<ad.skipAfter;
      }
      function visibility(){
        if(document.hidden)player.pause();
        else if(!stopped)player.play().catch(()=>end('error','405'));
      }
      try{
        dialog.setAttribute('aria-label','Advertisement');
        dialog.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;padding:0;border:0;margin:0;background:#030914;color:white;';
        screen.style.cssText='display:grid;position:relative;place-items:center;width:100%;height:100%;font:600 15px system-ui';
        player.style.cssText='width:100%;height:100%;object-fit:contain;position:absolute';
        player.controls=false;player.muted=true;player.playsInline=true;player.disablePictureInPicture=true;player.preload='auto';
        label.textContent='Ad';
        label.style.cssText='position:absolute;left:20px;top:18px;color:white;background:#0b1021bb;padding:6px 10px;border-radius:6px';
        skip.textContent='Skip ad';skip.type='button';skip.disabled=true;
        skip.style.cssText='position:absolute;right:20px;top:18px;background:#131f3a;color:white;border:1px solid #fff9;padding:10px 17px;border-radius:9px;cursor:pointer';
        skip.onclick=e=>{if(e.isTrusted&&!skip.disabled)end('skip')};
        dialog.oncancel=e=>{e.preventDefault();if(!skip.disabled)end('skip')};
        signal.addEventListener('abort',cancel,{once:true});
        document.addEventListener('visibilitychange',visibility);
        const sound=document.createElement('button');
        sound.type='button';sound.textContent='Unmute';
        sound.style.cssText='position:absolute;bottom:20px;right:20px;padding:10px;border-radius:8px';
        sound.onclick=()=>{player.muted=!player.muted;sound.textContent=player.muted?'Unmute':'Mute'};
        screen.append(player,label,skip,sound);
        if(ad.click){
          visit.href=ad.click;visit.textContent='Visit advertiser';visit.target='_blank';visit.rel='noopener noreferrer';
          visit.style.cssText='position:absolute;bottom:24px;left:24px;color:white;background:#142547;padding:10px 14px;border-radius:8px';
          visit.onclick=e=>{if(!e.isTrusted||!next||stopped){e.preventDefault();return}send('click');visit.remove()};
          screen.append(visit);
        }
        dialog.append(screen);
        document.body.append(dialog);
        dialog.showModal();
        player.onplaying=()=>{
          if(stopped||next||document.hidden)return;
          clearTimeout(watchdog);
          if(!Number.isFinite(player.duration)||Math.abs(player.duration-ad.seconds)>0.55){end('error','403');return}
          onPlaybackStart();
          send(events[next++]);send(events[next++]);progress();
        };
        player.ontimeupdate=progress;
        player.onended=()=>{
          if(!next||player.currentTime+0.25<ad.seconds)return end('error','405');
          progress();end('complete');
        };
        player.onerror=()=>end('error','401');
        watchdog=setTimeout(()=>end('error','402'),4500);
        player.src=ad.media;
        if(!document.hidden)player.play().catch(()=>end('error','405'));
      } catch{cancel()}
    });
  };
}

const runtime=root.LootletPreview.create({events:[
  {id:'playing',phase:'playing'},
  {id:'game_over',phase:'failed',reward:'One extra try'},
  {id:'results',phase:'between_rounds'}
]},['game_over','results']);
let allowed=false,active=null,request=null,session=null,generation=0,used=false;
function page(){
  try{
    const u=new URL(root.location.href);
    return secure(u.href)&&!u.port?u.origin+u.pathname:null;
  }catch{return null}
}
// Discovery uses a separate opt-in path. No requests on load or during portfolio rendering.
let phase='playing',revision=0,panel=null,discoveryRequest=null;
function clearRecommendations(){
 revision++;
 discoveryRequest?.abort();
 discoveryRequest=null;
 panel?.remove();
 panel=null;
}
function cleanPage(value){
 try{
  const url=new URL(value);
  if(secure(value)&&!url.port&&!url.search&&!url.hash&&url.href===url.origin+url.pathname)return url.href;
 }catch{}
 return null;
}
async function discovery(event,data,signal){
 try{
  const res=await fetch('https://lootlet.beartw.com/api/v1/discovery',{
   method:'POST',credentials:'omit',referrerPolicy:'origin',redirect:'error',
   keepalive:event==='click',headers:{'Content-Type':'text/plain'},
   signal:signal||AbortSignal.timeout(3500),body:JSON.stringify({event,page:page(),...data})
  });
  if(res.ok)return await res.json();
 }catch{}
 return null;
}
const ticketPattern=/^[a-f0-9-]{36}$/;
async function recordStart(){
 try{
  const url=new URL(root.location.href);
  if(!url.hash.startsWith('#lootlet='))return false;
  const ticket=url.hash.slice(9);
  if(!ticketPattern.test(ticket))return false;
  root.history.replaceState(root.history.state,'',url.pathname+url.search);
  return (await discovery('start',{ticket}))?.recorded===true;
 }catch{return false}
}
async function recommend(options={}){
 clearRecommendations();
 const rev=revision,source=page();
 const empty={shown:0};
 try{
  const {container,mode='portfolio',games=[],limit=3}=options;
  const box=typeof container==='string'?document.querySelector(container):container;
  if(!box?.isConnected||!source||!['results','game_over'].includes(phase)||used||
    !Number.isInteger(limit)||limit<1||limit>3||!['portfolio','exchange'].includes(mode))return empty;
  const exchange=mode==='exchange';
  let items=games;
  if(exchange){
   discoveryRequest=new AbortController();
   const signal=AbortSignal.any([discoveryRequest.signal,AbortSignal.timeout(3500)]);
   items=(await discovery('list',{limit},signal))?.games;
  }
  if(rev!==revision||source!==page()||!box.isConnected||!Array.isArray(items))return empty;
  const seen=new Set([source]);
  const group=document.createElement('nav');
  group.className='lootlet-games';
  group.setAttribute('aria-label',exchange?'Games from other creators':'More games from this creator');
  group.style.cssText='display:flex;flex-wrap:wrap;gap:10px';
  for(const item of items){
   const link=cleanPage(item?.url||item?.page);
   if(!link||seen.has(link)||typeof item.title!=='string'||!item.title.trim()||
      (exchange&&!ticketPattern.test(item.ticket)))continue;
   seen.add(link);
   const a=document.createElement('a');
   a.className='lootlet-game';
   a.style.cssText='display:flex;flex:1 1 132px;align-items:center;gap:12px;padding:14px;border-radius:12px;background:#eef2ff;color:#142c74;text-decoration:none;font:600 16px/1.35 system-ui;overflow-wrap:anywhere';
   a.href=link+(exchange?'#lootlet='+item.ticket:'');
   a.rel='noopener noreferrer';
   a.referrerPolicy='no-referrer';
   a.textContent=item.title.trim().slice(0,60)+' ↗';
   if(exchange)a.addEventListener('click',e=>{
    if(e.isTrusted&&revision===rev)void discovery('click',{ticket:item.ticket});
   });
   group.append(a);
   if(seen.size>limit)break;
  }
  if(seen.size===1)return empty;
  box.append(group);
  panel=group;
  return {shown:seen.size-1};
 }catch{return empty}
}
function enter(id){
  clearRecommendations();
  phase=id;
  generation++;
  request?.controller.abort();
  request=session=null;
  used=false;
  active=runtime.enter(id);
  return allowed&&page()?active:null;
}
function setAdsAllowed(value){
  const next=value===true;
  if(next!==allowed){allowed=next;enter('playing')}
}
async function prepare(){
  const url=page(),slot=active,key=generation;
  if(!allowed||!slot||!url||!root.document?.body||root.document.hidden)return null;
  if(session&&session.page===url&&session.until>Date.now())return session;
  if(request)return request.task;
  const controller=new AbortController();
  const task=(async()=>{
    try{
      const res=await fetch(endpoint+'/v1/sessions',{method:'POST',credentials:'omit',redirect:'error',
        referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(2800)]),
        headers:{'Content-Type':'application/json'},body:JSON.stringify({page:url,kind:slot.format,adsAllowed:true})});
      if(!res.ok)return null;
      const s=await res.json();
      if(key!==generation||!allowed||page()!==url||s.live!==true||s.test!==false||s.kind!==slot.format||
          !/^[a-f0-9-]{72}$/.test(s.token))return null;
      return session={page:url,token:s.token,until:Date.now()+75000};
    }catch{return null}
  })();
  request={controller,task};
  try{return await task}finally{if(request?.task===task)request=null}
}
async function available(){
  const state=generation;
  return !used&&!!(await prepare())&&state===generation&&!used;
}
function show(id,click){
  const state=generation;
  if(!allowed||used||active?.id!==id)return Promise.resolve({status:'blocked',grant:false});
  clearRecommendations();
  return runtime.show(id,{click,timeoutMs:20000,render:async context=>{
    used=true;
    const s=await prepare();
    if(!s||state!==generation||!allowed||s.page!==page()||context.signal.aborted||root.document.hidden)return 'unfilled';
    session=null;
    return videoRenderer(s)(context);
  }});
}
root.lootlet=Object.freeze({version:'0.4.0',setAdsAllowed,enter,available,recommend,recordStart,clearRecommendations,
  rewarded:click=>show('game_over',click),interstitial:()=>show('results')});
})(globalThis);
