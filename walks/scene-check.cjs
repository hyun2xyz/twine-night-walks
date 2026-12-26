// Offline Chrome check for the interactive layer, including mobile keyboard isolation.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {rooms,validate}=require('./scene-data.cjs');
async function run(browser,id,mobile){
  const names=rooms(fs.readFileSync(path.join(__dirname,'story',id+'.twee'),'utf8'));
  const data=validate(JSON.parse(fs.readFileSync(path.join(__dirname,'story',id+'.json'),'utf8')),names);
  const p=await browser.newPage({viewport:mobile?{width:375,height:740}:{width:1320,height:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',offline:true});
  const errors=[];
  p.setDefaultTimeout(8500);
  p.on('pageerror',e=>errors.push(e.name));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  const press=loc=>mobile?loc.tap():loc.click();
  const at=name=>p.waitForFunction(n=>document.querySelector('#walk:not(.loading) #room')?.textContent===n,name);
  const here=()=>p.locator('#room').textContent();
  const go=async name=>{
    if(await here()!==name){
      await press(p.locator('#map'));
      await press(p.locator('#diagram').getByRole('button',{name,exact:true}));
      await at(name);
    }
  };
  await p.goto(pathToFileURL(path.join(__dirname,'../docs',id+'.html')).href);
  await at(names[0]);
  const panel=p.locator('#story-panel');
  const trigger=p.locator('#encounter button');
  const bag=new Set();
  for(const name of new Set([...Object.keys(data),names[0]])){
    const d=data[name]||{};
    await go(name);
    assert.equal(await p.locator('#encounter p').count(),Number(!!d.banner));
    if(d.banner)assert.equal(await p.locator('#encounter p').textContent(),d.banner);
    if(d.brightness!=null)assert.ok((await p.locator('#view').evaluate(v=>v.style.filter)).includes('brightness'));
    if(d.mist!=null)assert.equal(await p.locator('#haze').evaluate(el=>Number(el.style.opacity)),d.mist);
    const interactive=!!(d.text||d.choices?.length);
    assert.equal(await trigger.isVisible(),interactive);
    if(!interactive)continue;
    const open=async()=>{
      await press(trigger);
      assert.equal(await panel.isVisible(),true);
      assert.equal(await panel.locator('h2').textContent(),d.label||'살펴보기');
      if(d.text)assert.equal(await panel.locator('section>p').first().textContent(),d.text);
      assert.equal(await panel.locator('section>div>button').count(),d.choices?.length||0);
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    };
    await open();await p.keyboard.press('KeyM');
    assert.equal(await p.locator('#plan').isVisible(),false);
    await press(panel.locator('.dismiss'));
    for(const [i,ch] of (d.choices||[]).entries()){
      await open();
      const btn=panel.locator('section>div>button').nth(i);
      assert.equal(await btn.textContent(),ch.label);
      await press(btn);
      if(ch.need&&!bag.has(ch.need)){
        assert.equal(await panel.locator('[aria-live]').textContent(),ch.blocked||ch.need+' 필요');
      }else{
        if(ch.give)bag.add(ch.give);
        if(ch.result||ch.give)assert.equal(await panel.locator('[aria-live]').textContent(),ch.result||ch.give+' 획득');
        if(ch.to){
          if(ch.result||ch.give)await press(panel.locator('section>div>button'));
          await at(ch.to);await press(p.locator('#back'));await at(name);
          continue;
        }
      }
      await press(panel.locator('.dismiss'));
    }
  }
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS',id,mobile?'touch':'desktop',Object.keys(data).length,'custom rooms');
}
(async()=>{
  const b=await chromium.launch({headless:true,channel:'chrome'});
  try{for(const id of ['rest-stop','sauna'])for(const mobile of [false,true])await run(b,id,mobile)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
