// Use the direction through the back of the phone, independent of how the
// screen is rotated. Only relative movement after a user gesture is applied.
setup.deviceLook=function(camera,button,notice,paused){
  'use strict';
  const tau=Math.PI*2,r=tau/360;
  const events=window.DeviceOrientationEvent;
  const limit=y=>Math.min(.982,Math.max(.018,y));
  let enabled=false,waiting=false,epoch=0,frame=0,timeout,toast;
  let origin,target,last=0,ignoreUntil=0,previousHeading;
  const available=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches||
    typeof events?.requestPermission==='function';
  button.hidden=!available;
  function message(text,ms=3000){
    clearTimeout(toast);
    notice.textContent=text;
    toast=setTimeout(()=>{notice.textContent='';},ms);
  }
  function reset(delay=0){
    cancelAnimationFrame(frame);frame=0;last=0;
    origin=target=previousHeading=undefined;
    ignoreUntil=performance.now()+delay;
  }
  function status(){
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-busy',String(waiting));
    button.title=waiting?'센서 연결 취소':enabled?'자이로 끄기':'자이로 켜기';
  }
  function stop(reason){
    epoch++;enabled=waiting=false;status();
    clearTimeout(timeout);reset();
    window.removeEventListener('deviceorientation',read);
    message(reason);
  }
  function paint(time){
    frame=0;
    if(!enabled||!target||paused()||document.hidden){reset();return;}
    const dx=camera.near(target.yaw-camera.yaw),dy=target.y-camera.y;
    // Stop sub-pixel noise from continuously reprojecting the scene.
    if(Math.abs(dx)<.0002&&Math.abs(dy)<.00048){last=0;return;}
    const dt=last?Math.min(80,time-last):17;
    const weight=1-Math.exp(-dt/48);
    last=time;
    camera.look(camera.yaw+dx*weight,camera.y+dy*weight);
    frame=requestAnimationFrame(paint);
  }
  function read({alpha,beta,gamma}){
    if(!(waiting||enabled)||![alpha,beta,gamma].every(Number.isFinite))return;
    // Z, X', Y'' rotation of the device's negative Z axis. Roll does not
    // tilt the horizon. Avoid changing yaw when pointing straight up/down.
    const a=alpha*r,b=beta*r,g=gamma*r;
    const east=-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g);
    const north=-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g);
    const up=-Math.cos(b)*Math.cos(g);
    const horizontal=Math.hypot(east,north);
    const elevation=Math.atan2(up,horizontal)/Math.PI;
    if(document.hidden||paused()||performance.now()<ignoreUntil)return;
    if(horizontal<.08&&previousHeading===undefined)return;
    const heading=horizontal<.08?previousHeading:Math.atan2(east,north)/tau;
    previousHeading=heading;
    if(waiting){
      enabled=true;waiting=false;clearTimeout(timeout);status();
      document.getElementById('walk').classList.add('looked');
      message('자이로 켜짐 · 아래 눈금을 누르면 정면으로 돌아옵니다',2500);
    }
    if(!origin){
      origin={heading,elevation,yaw:camera.yaw,y:camera.y};
      return;
    }
    target={yaw:origin.yaw+camera.near(heading-origin.heading),y:limit(origin.y+origin.elevation-elevation)};
    if(!frame)frame=requestAnimationFrame(paint);
  }
  button.onclick=async()=>{
    if(enabled||waiting){stop('자이로 꺼짐 · 드래그로 둘러보기');return;}
    if(!window.isSecureContext){message('자이로는 HTTPS 주소에서 열어 주세요. 드래그로도 볼 수 있어요.');return;}
    if(!events){message('이 브라우저는 자이로를 지원하지 않아요. 드래그로 둘러보세요.');return;}
    const request=++epoch;
    waiting=true;status();reset();
    try{
      // iOS requires that this call stay in the actual click handler.
      if(typeof events.requestPermission==='function'){
        const result=await events.requestPermission();
        if(request!==epoch)return;
        if(result!=='granted'){
          stop('동작 및 방향 권한이 필요해요. 드래그로도 볼 수 있어요.');return;
        }
      }
      message('휴대폰을 세워 가볍게 돌려 보세요.');
      window.addEventListener('deviceorientation',read,{passive:true});
      timeout=setTimeout(()=>{
        if(waiting&&request===epoch)stop('센서 신호가 없어요. 휴대폰을 세우고 다시 켜거나 드래그해 주세요.');
      },4200);
    }catch{
      if(request===epoch)stop('센서 권한을 확인해 주세요. 드래그로도 볼 수 있어요.');
    }
  };
  const rotate=()=>reset(250);
  window.screen.orientation?.addEventListener?.('change',rotate);
  window.addEventListener('orientationchange',rotate);
  document.addEventListener('visibilitychange',()=>reset());
  window.addEventListener('pageshow',()=>reset());
  return {reset};
};
