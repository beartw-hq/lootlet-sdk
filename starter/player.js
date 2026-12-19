// Optional, simulated placements for an existing browser game.
(function (root) {
  'use strict';
  if ('lootlet' in root) return;
  const runtime=root.LootletPreview.create({events:[
    {id:'playing',phase:'playing'},
    {id:'game_over',phase:'failed',reward:'One extra try'},
    {id:'results',phase:'between_rounds'}
  ]},['game_over','results']);
  function render({slot, signal, onPlaybackStart}){
    if(signal.aborted || !document.body || typeof HTMLDialogElement==='undefined')return 'unfilled';
    return new Promise(resolve=>{
      const dialog=document.createElement('dialog');
      const title=document.createElement('strong'),info=document.createElement('p');
      const skip=document.createElement('button'),meter=document.createElement('progress');
      dialog.setAttribute('aria-label','Lootlet simulated ad');
      dialog.style.cssText='padding:28px;border:0;border-radius:20px;width:min(320px,72vw);color:#f8fbff;background:#101938;font:16px/1.5 system-ui;text-align:center';
      title.textContent='Sample ad · 3 seconds';
      info.textContent=slot.format==='rewarded'?'Finish to try again. Skipping gives no reward.':'Your next round follows this break.';
      meter.max=3000;meter.value=0;meter.style.cssText='display:block;width:100%;accent-color:#79b1ff;margin:18px auto';
      skip.type='button';skip.textContent='Skip ad';
      skip.style.cssText='font:inherit;cursor:pointer;color:white;border:1px solid #889ac5;background:transparent;border-radius:8px;padding:6px 16px';
      dialog.append(title,info,meter,skip);
      let timer;
      const done=reason=>{
        clearInterval(timer);
        if(dialog.open)dialog.close();
        dialog.remove();
        resolve(reason);
      };
      signal.addEventListener('abort',()=>done('cancelled'),{once:true});
      dialog.oncancel=e=>{e.preventDefault();done('skipped')};
      dialog.onclose=()=>{if(dialog.isConnected)done('skipped')};
      skip.onclick=()=>done('skipped');
      try{
        document.body.append(dialog);
        dialog.showModal();
        if(signal.aborted)return done('cancelled');
        onPlaybackStart();
        timer=setInterval(()=>{
          if(document.hidden)return;
          meter.value+=100;
          if(meter.value>=meter.max)done('completed');
        },100);
      }catch{done('unfilled')}
    });
  }
  root.lootlet=Object.freeze({
    enter:runtime.enter,
    rewarded:click=>runtime.show('game_over',{click,render}),
    interstitial:()=>runtime.show('results',{render})
  });
})(globalThis);
