(() => {
  'use strict';
  Config.history.controls = false;
  Config.history.maxStates = 40;
  const el = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rooms = new Map();
  const stack = [];
  const held = new Set();
  let encounters,root, camera, room, ready=false, busy=false, resume, turning, pointer, keysFrame;
  let visible=[], markers=[], guide, floor,gyro;

  // The .twee passages are the editable source of both exits and map routes.
  function readPassage(p) {
    const [first,...rest]=p.text.trim().split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
    const [photos,x,row,u,y,light,depth,narrow=u]=first.split(/\s+/);
    const links=rest.map(text=>{
      const [,to,u,v]=text.match(/^\[\[([^\]]+)\]\]\s+([\d.]+)\s+([\d.]+)$/);
      return {to,u:+u,y:+v};
    });
    return {name:p.name,photos:photos.split(','),rain:setup.scenes[p.name]?.rain??p.tags.includes('rain'),x:+x,row:+row,u:+u,narrow:+narrow,y:+y,light:+light,depth:+depth,links};
  }
  function move(name, back=false) {
    if(busy || !rooms.has(name))return;
    const shortcut=el('plan').open;
    if(shortcut) el('plan').close();
    if(name===room.name) return;
    if(back) resume=stack.pop();
    else {
      stack.push({name:room.name,yaw:camera.yaw,y:camera.y});
      if(stack.length>120) stack.shift();
    }
    const door=markers.find(b=>!b.hidden&&b.textContent===name);
    if(!back&&!shortcut&&door&&!reduced.matches){
      el('surround').style.transformOrigin=door.style.left+' '+door.style.top;
      root.classList.add('step');
    }
    busy=true;stopInput();root.classList.add('loading','looked');
    window.setTimeout(()=>Engine.play(name),reduced.matches?0:198);
  }
  function previous(){ if(stack.length)move(stack[stack.length-1].name,true); }
  function makeMap(){
    el('plan').setAttribute('aria-label',Story.name+' 지도');
    floor=setup.floorPlan(el('diagram'),setup.site,rooms,move);
    const plot=el('plot');
    let grab;
    plot.addEventListener('pointerdown',e=>{
      if(!plot.classList.contains('zoomed')||e.pointerType!=='mouse'||e.button!==0)return;
      grab={x:e.clientX,y:e.clientY,ox:plot.scrollLeft,oy:plot.scrollTop};
    });
    plot.addEventListener('pointermove',e=>{
      if(!grab||!e.buttons)return;
      const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
      if(!grab.panning&&Math.hypot(dx,dy)<5)return;
      if(!grab.panning){
        grab.panning=true;
        plot.setPointerCapture(e.pointerId);
        plot.classList.add('grabbing');
      }
      plot.scrollTo(grab.ox-dx,grab.oy-dy);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])plot.addEventListener(event,()=>{
      grab=null;plot.classList.remove('grabbing');
    });
    el('zoom').onclick=()=>{
      const zoom=plot.classList.toggle('zoomed');
      el('zoom').setAttribute('aria-label',zoom?'지도 축소':'지도 확대');
      el('zoom').setAttribute('aria-pressed',zoom);
      const btn=floor.labels.find(b=>b.hasAttribute('aria-current'));
      if(zoom&&btn){
        plot.scrollLeft=btn.offsetLeft-plot.clientWidth/2;
        plot.scrollTop=btn.offsetTop-plot.clientHeight/2;
      }
    };
  }
  function map(){
    const box=el('plan');
    if(box.open) {box.close();return;}
    if(busy) return;
    stopInput();
    el('plot').classList.remove('zoomed');
    el('zoom').setAttribute('aria-label','지도 확대');el('zoom').setAttribute('aria-pressed',false);
    box.showModal();floor.print();
    floor.labels.find(b=>b.hasAttribute('aria-current'))?.focus({preventScroll:true});
  }
  function makeMarkers() {
    const wrap=el('portals'); wrap.replaceChildren();
    markers=room.links.map(({to})=>{
      const btn=document.createElement('button');
      btn.className='exit';
      btn.setAttribute('aria-label',to+' 이동');
      btn.innerHTML='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="m10 18 8-8 8 8m-16 8 8-8 8 8"/></svg><span></span>';
      btn.querySelector('span').textContent=to;
      btn.onclick=()=>move(to);
      wrap.append(btn);
      return btn;
    });
    guide=document.createElement('button');guide.hidden=true;
    guide.innerHTML='<svg viewBox="0 0 24 24"><path d="m15 4-8 8 8 8"/></svg><span></span>';
    wrap.append(guide);
  }
  function plot(exits){
    const w=root.clientWidth, h=root.clientHeight;
    if(exits.length!==markers.length||exits.some((e,i)=>e.to!==room.links[i].to))return;
    visible=[];
    let nearest, distance=Infinity;
    exits.forEach(({to,x,y,point},i)=>{
      const btn=markers[i];
      const dx=camera.near(x-camera.yaw);
      if(Math.abs(dx)<distance) {
        nearest={dx,x,y,to};distance=Math.abs(dx);
      }
      const pad=Math.max(41,to.length*9+16);
      btn.hidden=!point || (point.x*w<pad || point.x*w>w-pad || point.y*h<Math.min(94,h*.26) || point.y*h>h-Math.min(122,h*.27));
      if(btn.hidden)return;
      btn.style.left=(point.x*100)+'%';btn.style.top=(point.y*100)+'%';
      visible.push({to,dist:Math.abs(dx)});
    });
    visible.sort((a,b)=>a.dist-b.dist);
    guide.hidden=!!visible.length;
    if(!visible.length&&nearest){
      guide.className='edge '+(nearest.dx<0?'left':'right');
      guide.querySelector('span').textContent=nearest.to;
      guide.setAttribute('aria-label',nearest.to+' 쪽 보기');
      guide.onclick=()=>pan(nearest.x,nearest.y);
    }
  }
  function stopInput() {
    held.clear();cancelAnimationFrame(keysFrame);keysFrame=0;pointer=null;
    cancelAnimationFrame(turning);turning=0;gyro?.reset();
    el('surround').classList.remove('moving');
  }
  function pan(x,y) {
    if(busy)return;
    stopInput();root.classList.add('looked');
    const dx=camera.near(x-camera.yaw),dy=y-camera.y;
    const x0=camera.yaw, y0=camera.y;
    if(reduced.matches) {camera.look(x,y);return;}
    const start=performance.now();
    function step(t){
      const p=Math.min(1,Math.max(0,(t-start)/340)),q=p*p*(3-2*p);
      camera.look(x0+q*dx,y0+q*dy);
      turning=p<1?requestAnimationFrame(step):0;
    }
    turning=requestAnimationFrame(step);
  }
  function rotate(dir){
    // Whole divisions of a turn guarantee the original heading on the last tap.
    const count=Math.ceil(1/(camera.span*.62));
    pan(camera.yaw+dir/count,camera.y);
  }
  function center(){pan(camera.front,camera.frontY);}
  function light(){
    camera.lit=!camera.lit;
    el('torch').setAttribute('aria-pressed',camera.lit);
    camera.paint();
  }
  function quiet(){
    const off=root.classList.toggle('quiet');
    el('eyes').setAttribute('aria-pressed',off);
    el('eyes').setAttribute('aria-label',off?'표시 켜기':'표시 숨기기');
    el('eyes').title=(off?'표시 켜기':'표시 숨기기')+' (H)';
    el('place').inert=el('portals').inert=root.querySelector('footer').inert=off;
  }
  function setInput(){
    const surface=el('surround');
    gyro=setup.deviceLook(camera,el('gyro'),el('sensor-note'),
      ()=>busy||encounters.blocking()||pointer||turning||held.size||el('plan').open);
    el('plan').addEventListener('close',()=>gyro.reset());
    let cancelled=false;
    surface.addEventListener('pointerdown',e=>{
      if(busy||e.button!==0||!e.isPrimary||pointer)return;
      stopInput();cancelled=false;
      pointer={x:e.clientX,y:e.clientY,yaw:camera.yaw,v:camera.y,id:e.pointerId};
      (e.target.closest('button')||surface).setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove',e=>{
      if(!pointer||pointer.id!==e.pointerId)return;
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
      if(!cancelled&&Math.hypot(dx,dy)<5)return;
      cancelled=true;surface.classList.add('moving'); root.classList.add('looked');
      camera.look(pointer.yaw-dx/root.clientWidth*camera.span*1.06,pointer.v-dy/root.clientHeight*camera.depth*1.06);
    });
    function release(e){
      if(e.pointerId!==pointer?.id)return;
      pointer=null;surface.classList.remove('moving');
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,release);
    surface.addEventListener('click',e=>{
      if(cancelled&&e.detail){e.stopPropagation();e.preventDefault();}
    },true);
    window.addEventListener('blur',stopInput);
    surface.addEventListener('wheel',e=>{
      if(busy||e.ctrlKey)return;
      e.preventDefault();cancelAnimationFrame(turning);turning=0;gyro.reset(125);root.classList.add('looked');
      const scale=e.deltaMode===1?14:1;
      camera.look(camera.yaw+e.deltaX*scale*camera.span/root.clientWidth,camera.y+e.deltaY*scale*camera.depth/root.clientHeight);
    },{passive:false});
    let last;
    function keyLoop(now){
      const delta=Math.max(0,Math.min(.044,(now-last)/1000));last=now;
      const dx=Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'));
      const dy=Number(held.has('ArrowDown'))-Number(held.has('ArrowUp'));
      camera.look(camera.yaw+delta*dx*.22,camera.y+delta*dy*.36);
      keysFrame=held.size?requestAnimationFrame(keyLoop):0;
    }
    document.addEventListener('keydown',e=>{
      if(busy||encounters.blocking()||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
      if(el('plan').open) {
        if(e.code==='KeyM'&&!e.repeat)map();
        return;
      }
      if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','KeyA','KeyD'].includes(e.code)){
        e.preventDefault();cancelAnimationFrame(turning);turning=0;gyro.reset();
        if(!held.has(e.code)){
          held.add(e.code);root.classList.add('looked');
          if(!keysFrame){last=performance.now()-28;keyLoop(performance.now());}
        }
        return;
      }
      if(e.repeat)return;
      switch(e.code){
        case 'KeyW': if(visible.length)move(visible[0].to);else guide.click();break;
        case 'KeyS':case 'Backspace':previous();break;
        case 'KeyM':map();break;
        case 'KeyF':light();break;
        case 'KeyH':quiet();break;
        case 'KeyR':center();break;
        case 'Escape': if(root.classList.contains('quiet'))quiet();break;
        default:return;
      }
      e.preventDefault();
    });
    document.addEventListener('keyup',e=>held.delete(e.code));
    el('map').onclick=el('close').onclick=map;
    el('plan').onclick=e=>{if(e.target===el('plan'))map();};
    el('torch').onclick=light;el('eyes').onclick=quiet;el('back').onclick=previous;
    el('left').onclick=()=>rotate(-1);el('right').onclick=()=>rotate(1);
    el('center').onclick=center;
    el('expand').hidden=!document.fullscreenEnabled;
    el('expand').onclick=async()=>{
      try {
        if(document.fullscreenElement) await document.exitFullscreen();
        else await root.requestFullscreen();
      } catch { el('expand').hidden=true; }
    };
    document.addEventListener('fullscreenchange',()=>{
      const label=document.fullscreenElement?'전체 화면 종료':'전체 화면';
      el('expand').title=label;el('expand').setAttribute('aria-label',label);
    });
  }
  async function display(){
    if(!ready){
      root=el('walk');
      for(const p of Story.filter(p=>p.tags.includes('room')))rooms.set(p.name,readPassage(p));
      document.documentElement.lang='ko';
      el('title').textContent=Story.name;
      camera=setup.panorama(el('view'),el('dial'),el('rain'),setup.photos);
      camera.onpaint=plot;
      encounters=setup.encounters(root,move,stopInput);
      makeMap();setInput();ready=true;
    }
    busy=true;
    room=rooms.get(State.passage);
    makeMarkers();
    const pose=resume;resume=undefined;
    await camera.show(room,pose);
    gyro.reset();
    el('room').textContent=room.name;
    el('view').setAttribute('aria-label',Story.name+' '+room.name+' 파노라마');
    el('back').disabled=stack.length===0;
    floor.show(room.name);
    encounters.show(room);
    root.classList.remove('loading','step');busy=false;
  }
  $(document).on(':passageend.walk',()=>{
    display().catch(error=>{
      console.error(error);
      el('loading').textContent='공간을 불러오지 못했습니다. 파일을 다시 열어 주세요.';
    });
  });
})();
