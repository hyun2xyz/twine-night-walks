// Run with Playwright and Chrome. Uses synthetic orientation events only.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../play.html');
const entry=process.argv[2]||pathToFileURL(fs.existsSync(file)?file:path.resolve(__dirname,'../docs/index.html')).href;
const shots=process.env.SHOTS;
const errors=[];
async function exercise(browser,sauna){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.message));
  const id=sauna?'sauna':'rest-stop',mode=sauna?'prompt':'automatic',first=sauna?'목욕탕 앞':'주차장',next=sauna?'매표소':'정문';
  const shot=async name=>{if(shots)await p.screenshot({path:path.join(shots,id+'-'+name+'.jpg'),quality:90})};
  await p.addInitScript(mode=>{
    window.requests=0;window.access='granted';
    if(mode==='prompt')Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async()=>{
      window.requests++;if(!navigator.userActivation.isActive)throw Error('missing user gesture');return window.access;
    }});
    if(mode==='automatic')Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:undefined});
    window.signal=(alpha,beta,gamma)=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha,beta,gamma}));
    window.hash=()=>{
      const c=document.querySelector('#view'),g=c.getContext('2d'),a=g.getImageData(0,0,c.width,c.height).data;
      let v=17;for(let i=0;i<a.length;i+=172)v=(Math.imul(31,v)+a[i])>>>0;
      return v;
    };
  },mode);
  const at=n=>p.waitForFunction(n=>document.querySelector('#walk:not(.loading) #room')?.textContent===n,n);
  const tap=id=>p.locator('#'+id).tap();
  const signal=async(a,b=90,g=0)=>{await p.evaluate(d=>window.signal(...d),[a,b,g]);await p.waitForTimeout(420)};
  const hash=()=>p.evaluate(()=>window.hash());
  const active=async v=>assert.equal(await p.locator('#gyro').getAttribute('aria-pressed'),String(v));
  await p.goto(entry,{waitUntil:'load',timeout:30000});await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('a').count(),2);assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  if(sauna)await shot('select');
  await p.locator('a[href*="'+id+'"]').tap();await at(first);await p.evaluate(()=>document.fonts.ready);
  assert(await p.evaluate(()=>window.isSecureContext));
  assert.equal(await p.evaluate(()=>window.requests),0);
  await active(false);await shot('phone');
  // Wait for the initial ResizeObserver redraw before sampling the idle camera.
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
  const before=await hash();await signal(142);assert.equal(await hash(),before);
  await tap('gyro');
  await p.waitForFunction(()=>document.querySelector('#sensor-note').textContent.includes('세워'));
  await signal(358);await active(true);assert.equal(await hash(),before);
  assert.equal(await p.evaluate(()=>window.requests),sauna?1:0);
  await signal(319);const right=await hash();assert.notEqual(right,before);
  await signal(319,110);assert.notEqual(await hash(),right);await shot('moving');
  await tap('center');assert.equal(await hash(),before);await signal(5);assert.equal(await hash(),before);
  await signal(340);assert.notEqual(await hash(),before);
  await tap('map');const paused=await hash();await signal(140);assert.equal(await hash(),paused);
  await p.locator('#diagram').getByRole('button',{name:next,exact:true}).tap();await at(next);
  const fresh=await hash();await signal(225);assert.equal(await hash(),fresh);await active(true);
  await signal(170);assert.notEqual(await hash(),fresh);
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(450);
  const land=await hash();await signal(280,0,-90);assert.equal(await hash(),land);
  await signal(220,0,-90);assert.notEqual(await hash(),land);await shot('land');
  await tap('gyro');await active(false);const off=await hash();await signal(332,17,14);assert.equal(await hash(),off);
  if(sauna){
    await p.evaluate(()=>{window.access='denied'});await tap('gyro');await active(false);
    assert.match(await p.locator('#sensor-note').textContent(),/권한/);
  }else{
    await tap('gyro');await signal(null,null,null);
    await p.waitForFunction(()=>document.querySelector('#gyro').getAttribute('aria-busy')==='false');
    await active(false);assert.match(await p.locator('#sensor-note').textContent(),/신호/);
  }
  await tap('right');assert.notEqual(await hash(),off);
  await p.setViewportSize({width:320,height:568});await p.waitForTimeout(160);
  assert(await p.evaluate(()=>document.querySelector('#place').getBoundingClientRect().right<=document.querySelector('#tools').getBoundingClientRect().left));
  await shot('small');
  console.log(id,'PASS',new URL(p.url()).protocol,mode,'opt-in, relative yaw & pitch, recenter, pause, move, landscape, stop, fallback');
  await p.close();
}
(async()=>{
  const b=await chromium.launch({headless:true,channel:'chrome'});
  try{
    for(const id of [true,false])await exercise(b,id);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
