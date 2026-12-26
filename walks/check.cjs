// Run after build.cjs, with Playwright and the Chrome channel installed.
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const root=path.resolve(__dirname,'..');
const base=fs.existsSync(path.join(root,'sauna.html'))?root:path.join(root,'docs');
const notes=process.env.SHOTS;
const errors=[];
const graph=id=>fs.readFileSync(path.join(__dirname,'story',id+'.twee'),'utf8').split(/^:: /m)
  .filter(s=>s.split('\n')[0].includes('[room'))
  .map(s=>[s.split(' [room')[0],Array.from(s.matchAll(/\[\[(.*?)\]\]/g),m=>m[1])]);
async function check(browser,id,phone){
  const rooms=graph(id);
  const [first,exits]=rooms[0];
  const viewport=phone?{width:390,height:844}:{width:1366,height:768};
  const p=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'reduce',offline:true});
  p.setDefaultTimeout(4000);
  p.on('pageerror',error=>errors.push(String(error).slice(0,200)));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,200));});
  p.on('request',req=>{if(/^https?:/.test(req.url())) errors.push('network '+req.url().slice(0,90));});
  const at=name=>p.waitForFunction(name=>document.querySelector('#walk:not(.loading) #room')?.textContent===name,name);
  const press=loc=>phone?loc.tap():loc.click();
  const button=s=>press(p.locator('#'+s));
  const shot=async suffix=>{
    if(notes)await p.screenshot({path:path.join(notes,id+'-'+(phone?'touch':'wide')+'-'+suffix+'.jpg'),quality:91});
  };
  const picture=()=>p.locator('#view').evaluate(el=>{
    const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
    let h=567; for(let i=0;i<data.length;i+=988)h=(h*31+data[i])>>>0;
    return h;
  });
  const open=async name=>{
    await button('map');
    assert.equal(await p.locator('.station').count(),rooms.length);
    await press(p.locator('#diagram').getByRole('button',{name,exact:true})); await at(name);
  };
  await p.goto(pathToFileURL(path.join(base,id+'.html')).href);
  await at(first);
  assert.equal(await p.locator('#place svg').count(),0);
  await p.evaluate(()=>document.fonts.ready);
  await shot('start');
  const h=await picture();
  const meter=()=>p.locator('#view').evaluate(el=>{
    const {width:w,height:h}=el,buf=el.getContext('2d').getImageData(0,0,w,h).data;
    let core=0,edge=0,n=0,m=0,periphery=0;
    const tones=new Set();
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const v=buf[(y*w+x)*4],dist=((x+.5-w/2)**2+(y+.5-h/2)**2)/Math.min(w,h)**2;
      tones.add(v);
      if(dist<.01){core+=v;n++;}
      if(dist>.09){edge+=v;m++;periphery=(Math.imul(periphery,31)+v)>>>0;}
    }
    return {core:core/n,edge:edge/m,levels:tones.size,periphery};
  });
  const dim=await meter();
  await button('torch');assert.notEqual(await picture(),h);
  const bright=await meter();
  assert(dim.levels<=8&&bright.levels<=8,'dither palette');
  assert(bright.core>dim.core*1.8,'flashlight centre exposure');
  assert.equal(bright.edge,dim.edge,'outside flashlight radius');
  assert.equal(bright.periphery,dim.periphery,'unchanged peripheral pixels');
  console.log(id,phone?'touch':'desktop','centre brightness',Math.round(dim.core),'->',Math.round(bright.core));
  await shot('torch');await button('torch');assert.equal(await picture(),h);
  await button('eyes'); assert(!await p.locator('.exit').first().isVisible());
  await button('eyes');
  if(phone) {
    const t=await p.context().newCDPSession(p);
    for(const [type,x] of [['touchStart',327],['touchMove',249],['touchMove',113],['touchEnd',0]]){
      await t.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:302}]:[]});
    }
    await t.detach();
  }else{
    await p.mouse.move(831,280);await p.mouse.down();await p.mouse.move(340,242,{steps:4});await p.mouse.up();
  }
  await sleep(70);
  assert.notEqual(await picture(),h,'drag');await button('center');assert.equal(await picture(),h,'center');
  await p.keyboard.press('ArrowUp');assert.notEqual(await picture(),h,'keyboard pitch');
  await p.keyboard.press('KeyR');await sleep(60);assert.equal(await picture(),h,'reset');
  await p.keyboard.press('KeyW');await at(exits[0]);await p.keyboard.press('KeyS');await at(first);
  await p.keyboard.press('KeyM');await p.locator('#plan[open]').waitFor();
  await p.locator('.station.printed').first().waitFor();
  await shot('map');
  assert.equal(await p.locator('#drawing .zone').count(),rooms.length);
  assert.equal(await p.locator('.station.printed').count(),rooms.length);
  assert.equal(await p.locator('#plan .legend,#keys,#map-title,#location').count(),0);
  assert.equal((await p.locator('.plan-head').innerText()).trim(),'');
  assert.equal(await p.locator('.station[aria-current="location"]').textContent(),first);
  const chart=await p.locator('#atlas').evaluate(c=>{
    const ink=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const levels=new Set();
    let holes=0;
    for(let i=0;i<ink.length;i+=28){
      if(ink[i+3]===255)levels.add(ink[i]);
      if(!ink[i+3])holes++;
    }
    return {ratio:c.width/c.height,count:levels.size,holes};
  });
  assert.equal(chart.ratio,1000/(phone?1248:832));
  assert(chart.count>=5&&chart.count<=8&&chart.holes>300,'screened ink on transparent paper edges');
  assert.equal(await p.locator('#zoom').getAttribute('aria-label'),'지도 확대');
  await button('zoom');
  assert.equal(await p.locator('#zoom').getAttribute('aria-label'),'지도 축소');
  assert(await p.locator('#plot').evaluate(v=>v.scrollWidth>v.clientWidth&&v.scrollHeight>v.clientHeight));
  await button('zoom');await p.keyboard.press('Escape');await p.locator('#plan[open]').waitFor({state:'detached'});
  await button('map');
  await press(p.locator('#drawing .zone').nth(1).locator('.tint'));await at(rooms[1][0]);
  await button('back');await at(first);
  const pictures=new Set();
  let links=0;
  for(const [from,targets] of rooms){
    await open(from);
    await button('center');
    const view=await picture();
    assert.equal(await p.locator('.station[aria-current]').textContent(),from);
    const headings=await p.evaluate(()=>{
      const c=document.querySelector('#view'),g=c.getContext('2d');
      const checksum=()=>{
        const data=g.getImageData(0,0,c.width,c.height).data;
        let v=211;
        for(let i=0;i<data.length;i+=236)v=(v*31+data[i])>>>0;
        return v;
      };
      const first=checksum(), visited=new Set([first]);
      for(let i=0;i<19;i++){
        document.querySelector('#right').click();
        const v=checksum();
        if(v===first)return visited.size;
        visited.add(v);
      }
      return 0;
    });
    assert(headings>=5,'360° return '+from);
    assert.equal(await picture(),view,'360° pixel match '+from);
    assert(!pictures.has(view),'repeated view '+from);pictures.add(view);
    if([first,'한방탕','사우나','대중탕','야외 통로','잡화점','코인 노래방','편의점','식당','탈의실','매점','신발장'].includes(from))await shot(from);
    assert.deepEqual(await p.locator('#portals .exit').allTextContents(),targets);
    for(const to of targets){
      const dest=p.locator('button.exit').filter({hasText:to});
      let n=0;
      while(!await dest.isVisible()&&n<26){await button('right');n++;}
      assert(await dest.isVisible(),'unreachable '+from+' -> '+to);
      const heading=await picture();
      await press(dest);await at(to);
      assert.notEqual(await picture(),heading);
      await button('back');await at(from);
      assert.equal(await picture(),heading,'back view '+from);
      links++;
    }
    if(phone){
      const layout=await p.evaluate(()=>[document.body.scrollWidth,innerWidth,document.body.scrollHeight,innerHeight]);
      assert(layout[0]<=layout[1]&&layout[2]<=layout[3],'mobile overflow');
    }
  }
  if(phone){
    await button('map');
    await p.setViewportSize({width:844,height:390});
    await p.waitForFunction(()=>{const c=document.querySelector('#atlas');return c.width/c.height===1000/832});
    await shot('landscape');
    await press(p.locator('#diagram').getByRole('button',{name:first,exact:true}));await at(first);
    await press(p.locator('button.exit').first()); await at(exits[0]);
  }
  console.log(id,phone?'touch':'desktop',pictures.size+' distinct views, '+links+' exits clicked and returned');
  await p.close();
}
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const tests=await Promise.allSettled(['sauna','rest-stop'].map(async id=>{for(const phone of [false,true])await check(browser,id,phone)}));
 for(const t of tests)if(t.status==='rejected')errors.push(t.reason.stack?.slice(0,680)||String(t.reason));
 if(errors.length)throw Error(errors.join('\n'));
 console.log('PASS offline, mouse drag, touch swipe, keyboard, map, back, light, hide UI, landscape, no page errors');
}finally{await browser.close()}
})().catch(error=>{console.error(error.message);process.exitCode=1});
