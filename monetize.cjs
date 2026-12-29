'use strict';
const fs = require('node:fs');
const path = require('node:path');

const signals = [
  ['game_over', /\b(?:on|show|handle|trigger)?(?:game[_-]?over|level[_-]?failed|out[_-]?of[_-]?(?:moves|lives)|time[_-]?up|player[_-]?died|lose[_-]?life)\b/i],
  ['results', /\b(?:on|show|handle|trigger)?(?:round[_-]?(?:end|over|complete)|level[_-]?(?:complete|end)|results(?:screen)?|end[_-]?round)\b/i]
];
const excluded = /^(node_modules|vendor|dist|build|coverage|out|target|lootlet|tests?|__tests__|bower_components|generated|dependencies|third_party)$/i;
function inspect(root) {
  const hits = [], queue = [['',0]];
  let inspected = 0, bytes = 0, entries = 0, limited = false;
  // Bounded, local, read-only hints. Never execute or copy game source.
  while (queue.length && entries < 3000 && inspected < 250 && bytes < 8*1024*1024) {
    const [dir,depth] = queue.shift();
    let listing;
    try { listing = fs.readdirSync(path.join(root,dir),{withFileTypes:true}); }
    catch { limited=true;continue; }
    for(const item of listing) {
      if(++entries > 3000 || inspected>=250 || bytes>=8*1024*1024) { limited=true;break; }
      if(item.isSymbolicLink() || item.name.startsWith('.') || excluded.test(item.name)) continue;
      const name = path.join(dir,item.name);
      if(item.isDirectory()) {
        if(depth<5)queue.push([name,depth+1]);else limited=true;
        continue;
      }
      if(!item.isFile() || !/\.(?:[cm]?js|jsx|tsx?|html?)$/i.test(name) || /\.(?:min|spec|test|bundle)\./i.test(name))continue;
      let source;
      try {
        const file=path.join(root,name);
        const size=fs.statSync(file).size;
        if(size>524288 || size+bytes>8*1024*1024){limited=true;continue}
        source=fs.readFileSync(file,'utf8');
        bytes+=size;inspected++;
      } catch {limited=true;continue}
      const lines=source.split('\n');
      for(const [slot,re] of signals){
        if(hits.filter(h=>h.slot===slot).length>=5)continue;
        const at=lines.findIndex(line=>!/^\s*(?:\/\/|\/\*|\*|<!--)/.test(line) && re.test(line));
        if(at!==-1)hits.push({slot,file:name.split(path.sep).join('/'),line:at+1});
      }
    }
  }
  return {inspected,limited:limited||queue.length>0,hints:hits};
}

function monetize(args,root=process.cwd()){
  if(args.some(x=>!['--no-scan','--json'].includes(x)))throw Error('Usage: lootlet monetize [--no-scan] [--json]');
  const target=path.join(root,'lootlet');
  const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
  const files={
    'LICENSE':read('LICENSE'),
    'lootlet.js':read('sdk.js')+'\n'+read('starter/player.js'),
    'lootlet.production.js':read('sdk.js')+'\n'+read('starter/production.js'),
    'index.html':read('starter/index.html'),
    'CONNECT.md':read('starter/CONNECT.md')
  };
  let status='installed';
  try {fs.mkdirSync(target)}
  catch(error){
    if(error.code!=='EEXIST')throw error;
    const info=fs.lstatSync(target);
    const same=info.isDirectory() && !info.isSymbolicLink() && Object.entries(files).every(([file,text])=>{
      try{
        const p=path.join(target,file),s=fs.lstatSync(p);
        return s.isFile()&&!s.isSymbolicLink()&&s.size===Buffer.byteLength(text)&&fs.readFileSync(p,'utf8')===text;
      }catch{return false}
    });
    if(!same)throw Error('An existing lootlet path differs. Nothing was replaced. Run from a clean test directory.');
    status='already-installed';
  }
  if(status==='installed'){
    for(const [file,value] of Object.entries(files))fs.writeFileSync(path.join(target,file),value,{flag:'wx'});
  }
  const scan=args.includes('--no-scan')?null:inspect(root);
  return {status,preview:'lootlet/index.html',script:'lootlet/lootlet.js',guide:'lootlet/CONNECT.md',scan,
    production:'lootlet/lootlet.production.js',simulated:true,live_ads:false,submitted:false,
    review_url:'https://lootlet.beartw.com/agents#direct',
    next:'Test an optional rewarded retry offline. Connect the production script to player permissions and game events. Keep free replay. Ask before submitting the public URL for review. No traffic minimum to apply. Paid ads require approval, terms, eligible players and demand.'};
}
function summary(r){
  const hints=r.scan?.hints||[];
  return ['Lootlet  /  Browser game monetization', '',
    'Open '+r.preview+' in your browser to try the placements.',
    'Use '+r.guide+' to connect '+r.production+'. '+r.script+' is for local preview only.', '',
    ...(!r.scan?['Local scan skipped.']:['Local source check ('+r.scan.inspected+' files'+(r.scan.limited?', partial':'')+')',
      ...(hints.length?hints.map(x=>'  '+JSON.stringify(x.file)+':'+x.line+'  '+(x.slot==='game_over'?'Check for an optional rewarded retry':'Check for a break after results')):
        ['  No recognizable game breaks found. Check the game loop manually.'])]),
    '',r.next,'No game files changed. No data submitted. No live ads.',
    'https://lootlet.beartw.com/#signup'].join('\n');
}
module.exports={monetize,summary};
