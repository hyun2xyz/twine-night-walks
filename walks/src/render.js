// Rectilinear view of a sphere. Angles are stored in turns (yaw) and
// half-turns (pitch) so travelling back can restore the exact same view.
setup.panorama = function(canvas,dial,rain,assets){
  'use strict';
  const ctx=canvas.getContext('2d',{alpha:false}),compass=dial.getContext('2d'),drops=rain.getContext('2d');
  const mod=(n,m)=>((n%m)+m)%m, near=n=>mod(n+.5,1)-.5;
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),pi=Math.PI,tau=2*pi;
  const cache=new Map(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const camera={yaw:0,y:.5,lit:false,span:.25,depth:.4};
  let frame,pixels,room,tex,exits=[],tanX,tanY,rx,ry,inv,lut,beam,bits,lastPitch,fracX,fracY;
  // Ordered screening stays on the display's pixel grid during a pan.
  const bayer=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,
    12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
    3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,
    15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  const colors=[3,15,34,61,97,146,202,248];
  const ink=Uint32Array.from({length:64*256},(_,idx)=>{
    const v=idx&255,t=(bayer[idx>>>8]+.5)/64;
    let a=0;
    while(a<colors.length-2&&v>colors[a+1])a++;
    return 0xff000000|0x10101*(v-colors[a]>(colors[a+1]-colors[a])*t?colors[a+1]:colors[a]);
  });
  const dark=Uint8Array.from({length:256},(_,v)=>Math.round(v*.42+Math.max(0,v-105)*.22));
  const soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  function lens(){
    const w=frame.width,h=frame.height,ratio=w/h;
    tanY=Math.min(1.19,1.27/ratio)*(.98+(room.depth-.8)*.46);
    tanX=tanY*ratio;
    camera.span=Math.atan(tanX)/pi;camera.depth=2*Math.atan(tanY)/pi;
    rx=Float32Array.from({length:w},(_,x)=>(2*(x+.5)/w-1)*tanX);
    ry=Float32Array.from({length:h},(_,y)=>(1-2*(y+.5)/h)*tanY);
    inv=new Float32Array(w*h);lut=new Int32Array(w*h);beam=new Float32Array(w*h);bits=new Uint16Array(w*h);
    fracX=new Float32Array(w*h);fracY=new Float32Array(w*h);
    // The circle is measured in pixels, not NDC: it stays round in portrait.
    const radius=Math.min(w,h)*.298;
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
      inv[k]=1/Math.sqrt(rx[x]*rx[x]+ry[y]*ry[y]+1);
      const r=Math.sqrt((x+.5-w/2)**2+(y+.5-h/2)**2)/radius;
      beam[k]=.81*soft((.86-r)/.56)+.19*soft((1-r)/.91);
      bits[k]=((x&7)+(y&7)*8)<<8;
    }
    lastPitch=NaN;
  }
  function resize(){
    if(!tex)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const s=Math.min(.8,680/w,512/h);
    const W=Math.max(1,Math.round(w*s)), H=Math.max(1,Math.round(h*s));
    if(!frame||frame.width!==W||frame.height!==H) {
      canvas.width=W;canvas.height=H;frame=ctx.createImageData(W,H);
      pixels=new Uint32Array(frame.data.buffer);rain.width=W;rain.height=H;
    }
    const centered=Math.abs(near(camera.yaw-camera.front))<1e-6&&Math.abs(camera.y-camera.frontY)<1e-6;
    const home=tex.address(w/h<.86?room.narrow:room.u,room.y);
    if(setup.scenes[room.name]?.turn) home.x=mod(home.x+setup.scenes[room.name].turn/360,1);
    camera.front=home.x;camera.frontY=home.y;
    if(centered){camera.yaw=home.x;camera.y=home.y;}
    lens();paint();
  }
  function rays(cos,sin){
    const W=tex.width,H=tex.height;
    for(let y=0,k=0;y<frame.height;y++){
      const high=cos*ry[y]+sin, forward=cos-sin*ry[y];
      for(let x=0;x<frame.width;x++,k++){
        const horizontal=Math.atan2(rx[x],forward)/tau;
        const vertical=.5-Math.asin(clamp(high*inv[k],-1,1))/pi;
        // Keep the row and a positive longitude in separate integer lanes.
        const u=W*(1+horizontal)-.5,v=clamp(vertical*H-.5,0,H-1.00001);
        lut[k]=((v|0)<<16)+(u|0);
        fracX[k]=u-(u|0);fracY[k]=v-(v|0);
      }
    }
    lastPitch=camera.y;
  }
  function project(e,cos,sin){
    const delta=(e.x-camera.yaw)*tau,angle=(.5-e.y)*pi;
    const x=Math.cos(angle)*Math.sin(delta),y=Math.sin(angle),z=Math.cos(angle)*Math.cos(delta);
    const depth=sin*y+cos*z;
    if(depth<=0)return null;
    return {x:.5+x/(2*tanX*depth),y:.5-(cos*y-sin*z)/(2*tanY*depth)};
  }
  function drawCompass(){
    const c=compass;
    c.clearRect(0,0,340,76);
    c.fillStyle='white';
    for(let i=0;i<72;i++) {
      const x=170+near(i/72-camera.yaw)*330;
      const h=i%9===0?17:i%3===0?11:6;
      c.globalAlpha=i%9===0?.9:.52;
      c.fillRect(Math.round(x)-1,43-h/2,2,h);
    }
    c.globalAlpha=1;
    c.beginPath();c.moveTo(162,8);c.lineTo(178,8);c.lineTo(170,19);c.fill();
    for(const exit of exits) {
      const x=Math.round(170+near(exit.x-camera.yaw)*330);
      c.beginPath();c.moveTo(x,53);c.lineTo(x+6,59);c.lineTo(x,65);c.lineTo(x-6,59);c.fill();
    }
  }

  function paint(){
    if(!tex||!frame)return;
    const p=(.5-camera.y)*pi,cos=Math.cos(p),sin=Math.sin(p);
    if(lastPitch!==camera.y)rays(cos,sin);
    const {width,gray}=tex,turn=camera.yaw*width,shift=turn|0,sub=turn-shift;
    const on=camera.lit;
    for(let i=0;i<pixels.length;i++){
      // Longitude repeats. Both bilinear taps must wrap independently at 0°.
      const addr=lut[i],f=fracX[i]+sub,step=f|0,dx=f-step,dy=fracY[i];
      const col=((addr&65535)+shift+step)%width;
      const a=(addr>>>16)*width+col,b=col===width-1?a+1-width:a+1;
      const top=gray[a]+dx*(gray[b]-gray[a]);
      const bottom=gray[a+width]+dx*(gray[b+width]-gray[a+width]);
      const level=Math.round(top+dy*(bottom-top));
      const v=on?Math.round(dark[level]+(level-dark[level])*beam[i]):dark[level];
      pixels[i]=ink[bits[i]+v];
    }
    ctx.putImageData(frame,0,0);
    drawCompass();
    camera.onpaint?.(exits.map(exit=>({...exit,point:project(exit,cos,sin)})));
  }
  // Rain only runs outdoors. Idle interiors have no render loop.
  let weather=0;
  const seeds=Array.from({length:125},()=>[Math.random(),Math.random(),Math.random()]);
  function weatherTick(time){
    if(rain.hidden || document.hidden) { weather=0;return; }
    weather=requestAnimationFrame(weatherTick);
    if(time-lastRain<38) return;
    lastRain=time;
    const w=rain.width, h=rain.height;
    drops.clearRect(0,0,w,h);
    drops.lineWidth=1;
    for(let i=0;i<seeds.length;i++) {
      const [u,v,z]=seeds[i];
      const t=mod(v+time*.00075*(z+.6),1);
      const x=mod(u-.12*t-camera.yaw,1)*w;
      const y=t*h;
      drops.strokeStyle='rgba(238,242,247,'+(z*.095+.018)+')';
      drops.beginPath();drops.moveTo(x,y);drops.lineTo(x-z*2,y+z*13+4);drops.stroke();
    }
  }
  let lastRain=0;
  function weatherChange(){
    rain.hidden=!room?.rain||motion.matches;
    if(!rain.hidden && !weather && !document.hidden) weather=requestAnimationFrame(weatherTick);
  }
  document.addEventListener('visibilitychange',weatherChange);
  motion.addEventListener?.('change',weatherChange);
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(canvas);
  return Object.assign(camera,{
    near,paint,
    async show(next,pose){
      if(!cache.has(next.name)){
        const sphere=await setup.scenery(next,assets);
        if(cache.size>=3)cache.delete(cache.keys().next().value);
        cache.set(next.name,sphere);
      }
      tex=cache.get(next.name);room=next;
      exits=next.links.map(e=>({...e,...tex.address(e.u,e.y)}));
      const home=tex.address(canvas.clientWidth/canvas.clientHeight<.86?next.narrow:next.u,next.y);
      if(setup.scenes[room.name]?.turn) home.x=mod(home.x+setup.scenes[room.name].turn/360,1);
      camera.front=home.x;camera.frontY=home.y;
      camera.yaw=pose?.yaw??home.x;camera.y=pose?.y??home.y;
      resize();weatherChange();
    },
    look(yaw,y){
      camera.yaw=mod(yaw,1);camera.y=clamp(y,.018,.982);
      paint();
    }
  });
};
