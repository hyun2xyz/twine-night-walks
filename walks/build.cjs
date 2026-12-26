'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {tmpdir,homedir} = require('node:os');
const {join}=path;
const pages=process.argv.includes('--pages');
const output=join(__dirname,'..',pages?'docs':'.');
fs.mkdirSync(output,{recursive:true});
const read=name=>fs.readFileSync(join(__dirname,name),'utf8');
const base64=name=>fs.readFileSync(join(__dirname,name)).toString('base64');
const installed=join(homedir(),'Documents','wonyeonggung','.tools');
const bin=process.env.TWEEGO_BIN||(fs.existsSync(join(installed,'bin/tweego'))?join(installed,'bin/tweego'):'tweego');
const env={...process.env};
if(!env.TWEEGO_PATH && fs.existsSync(join(installed,'storyformats')))env.TWEEGO_PATH=join(installed,'storyformats');
const css='/* '+read('fonts/Galmuri-OFL.txt')+' */\n@font-face{font-family:Galmuri;font-weight:400;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,'+base64('fonts/Galmuri11.woff2')+') format("woff2")}\n'+read('src/game.css')+'\n'+read('src/plan.css');
const atlas={
  paper:'data:image/webp;base64,'+base64('art/folded-map.webp'),
  words:'data:image/webp;base64,'+base64('art/map-labels.webp'),
  labels:JSON.parse(read('art/map-labels.json'))
};
const assemble = (id,site) => {
  const source=read('story/'+id+'.twee');
  const codec=require('./scene-data.cjs');
  const scenes=codec.validate(JSON.parse(read('story/'+id+'.json')),codec.rooms(source));
  const parts=source.split(/^:: /m).filter(t=>t.split('\n')[0].includes('[room'));
  const rooms=new Map(), photos={};
  for(const text of parts){
    const [heading,attrs,...links]=text.trim().split('\n');
    const name=heading.split(' [room')[0];
    const [images,...params]=attrs.split(' ');
    if(rooms.has(name)||![6,7].includes(params.length)||!params.every(v=>Number.isFinite(+v)))throw Error(name);
    const names=images.split(',');
    for(const img of names)photos[img]='data:image/webp;base64,'+base64('art/'+img+'.webp');
    rooms.set(name,links.map(link=>{
      const match=/^\[\[([^\]]+)\]\] ([\d.]+) ([\d.]+)$/.exec(link);
      if(!match||+match[2]>=2||+match[3]>1)throw Error(link);
      return match[1];
    }));
  }
  const start=JSON.parse(source.split(':: StoryData')[1].split('::')[0]).start;
  const visit=new Set([start]);
  for(const from of visit){
    for(const to of rooms.get(from)){
      if(!rooms.get(to)?.includes(from))throw Error(from+' → '+to+' 연결 확인');
      visit.add(to);
    }
  }
  if(visit.size!==rooms.size)throw Error('연결되지 않은 공간');
  const dir=fs.mkdtempSync(join(tmpdir(),'pano-'));
  const file=(name,s)=>{fs.writeFileSync(join(dir,name),s);};
  try {
    file('walk.twee',source+'\n'+read('src/interface.twee'));
    file('style.css',css+'\n'+read('src/encounter.css'));
    file('walk.js','setup.scenes='+JSON.stringify(scenes)+';\nsetup.site='+JSON.stringify(site)+';\nsetup.photos='+JSON.stringify(photos)+';\nsetup.atlas='+JSON.stringify(atlas)+';\n'+read('src/scenery.js')+'\n'+read('src/render.js')+'\n'+read('src/atlas.js')+'\n'+read('src/plan.js')+'\n'+read('src/gyro.js')+'\n'+read('src/encounter.js')+'\n'+read('src/game.js'));
    execFileSync(bin,['-f','sugarcube-2','--head='+join(__dirname,'src/preview.html'),'-o',join(dir,id+'.html'),join(dir,'walk.twee'),join(dir,'style.css'),join(dir,'walk.js')],{env,stdio:'inherit'});
    const out=join(output,id+'.html');
    fs.copyFileSync(join(dir,id+'.html'),out);
    console.log(id,rooms.size+' rooms',Array.from(rooms.values()).flat().length+' exits', Math.round(fs.statSync(out).size/1024)+' KiB');
  }finally {fs.rmSync(dir,{recursive:true,force:true});}
};
assemble('sauna','bath');
assemble('rest-stop','road');
const menu=read('src/start.html')
  .replace('@LICENSE@',()=>read('fonts/Galmuri-OFL.txt'))
  .replace('@FONT@',()=>base64('fonts/Galmuri11.woff2'))
  .replace('@BATH@',()=>base64('art/facade.webp'))
  .replace('@ROAD@',()=>base64('art/parking.webp'));
fs.writeFileSync(join(output,pages?'index.html':'play.html'),menu);
if(pages)fs.writeFileSync(join(output,'.nojekyll'),'');
