// The angular extent belongs to a photograph, not to the viewport.
// Each side overscans its neighbour. A single long drawing can meet itself.
setup.scenery = (() => {
  'use strict';
  const TAU=Math.PI*2, rad=Math.PI/180;
  // Degrees, centre half-height, horizontal lens, overlap at each end.
  // Closed panoramas use latitude for height. Other views use the tangent.
  const fit={
    facade:[151,.96,1.13,10], parking:[162,.95,1.08,3.4], plaza:[201,1.13,.67,7],
    groceries:[187,1.05,.53,5], bazaar:[173,.99,.84],
    desk:[193,1.04,1,5], lobby:[167,1.11,.63],
    shoes:[202,1.08,.88,4], locker:[158,1.16,1.12],
    changing:[181,1.02,1.1,5], mirror:[179,1.03,.88],
    drinks:[141,1.04,1.18,4], passage:[219,1.14,.98],
    pool:[240,1.28,.49,6], bathdoor:[120,1.04,.93],
    herb:[207,1.14,.67,5], basin:[153,1.07,.72],
    scrub:[360,1.15,.13,9], jets:[360,1.21,.18,5],
    steam:[360,1.09,.12,13], shower:[360,1.23,.17,8],
    washroom:[360,1.17,.13,6], canteen:[267,1.32,.38,4.5], counter:[93,1.12,1.12],
    mart:[360,1.34,.13,8], shop:[157,1.14,1.03,5], shutter:[203,1.09,.91],
    karaoke:[158,1.07,1.04,8], curtains:[202,1.08,.55],
    forest:[209,.99,.7], road:[203,.92,.66]
  };
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function ease(t){t=clamp(t,0,1);return t*t*(3-2*t);}
  function prng(seed){
    let n=seed;
    return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  }
  function surface(w,h){
    const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    g.canvas.width=w;g.canvas.height=h;return g;
  }
  function sample(g) {
    const {width:w,height:h}=g.canvas;
    const buf=g.getImageData(0,0,w,h).data;
    const data=new Uint8Array(w*h);
    for(let i=0;i<data.length;i++)data[i]=buf[4*i+1];
    g.canvas.width=g.canvas.height=1;
    return {w,h,data};
  }
  function pen(g){
    const gray=v=>'rgb('+[v,v,v].join(',')+')';
    function box(x,y,w,h,v){g.fillStyle=gray(v);g.fillRect(x,y,w,h);}
    function line(x,y,a,b,v,width=1){
      g.strokeStyle=gray(v);g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
    }
    function halo(x,y,w,h,intensity){
      g.save();g.translate(x,y);g.scale(w,h);
      const p=g.createRadialGradient(0,0,0,0,0,1);
      p.addColorStop(0,'rgba(240,240,240,'+intensity+')');
      p.addColorStop(.33,'rgba(218,218,218,'+intensity*.34+')');p.addColorStop(1,'rgba(204,204,204,0)');
      g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore();
    }
    return {box,line,halo};
  }

  // Distant ridges, pines, roadside reflectors and the rain-slick shoulder.
  function landscape(mode,seed) {
    const w=1500,h=800,g=surface(w,h),rnd=prng(seed);
    const {box,line,halo}=pen(g), forest=mode==='forest';
    const sky=g.createLinearGradient(0,0,0,450);
    sky.addColorStop(0,'#090909');sky.addColorStop(.64,'#424242');sky.addColorStop(1,'#151515');
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let i=0;i<180;i++)halo(rnd()*w,150+rnd()*200,60+rnd()*230,2+rnd()*27,.018+rnd()*.023);
    for(let layer=0;layer<4;layer++){
      const base=195+layer*51;
      const phase=rnd()*10;
      let r=0;
      for(let x=0;x<w;x++) {
        r=r*.96+2*rnd()-1;
        const y=base+Math.sin(phase+x/212)*33+Math.sin(phase*1.7+x/69)*16+Math.sin(x/27)*7+r*1.6;
        box(x,y,1,h-y,36-layer*7);
        if(layer>1&&rnd()<.48) box(x,y-rnd()*11,1,13,32-layer*7);
      }
    }
    for(let i=0;i<410;i++){
      const x=rnd()*w,ht=(35+rnd()*156)*(forest?1.1:.72),v=5+rnd()*12;
      box(x,450-ht,2,ht,v);
      for(let j=2;j<ht;j+=1.9) {
        const d=(.4+rnd()*.7)*j*.19;
        line(x,450-ht+j,x-d,450-ht+j+d*.7,v,2);
        line(x,450-ht+j,x+d,450-ht+j+d*.56,v,2);
      }
    }
    const flat=g.createLinearGradient(0,410,0,h);
    flat.addColorStop(0,'#1b1b1b');flat.addColorStop(.26,'#292929');flat.addColorStop(1,'#101010');
    g.fillStyle=flat;g.fillRect(0,410,w,h-410);
    for(let i=0;i<18600;i++){
      const x=rnd()*w,y=410+rnd()*390;
      g.globalAlpha=.1+rnd()*.24;
      box(x,y,2+rnd()*19,1,rnd()*83);
    }
    g.globalAlpha=1;
    const start=forest?875:670;
    if(forest) {
      for(let i=0;i<2;i++){
        const sign=i?1:-1;
        for(let j=0;j<12;j++)
          line(start+sign*24,412,start-870+sign*(540+j),800,48+j*2,1.5);
        g.fillStyle='#101010';g.beginPath();g.moveTo(start+sign*35,410);g.lineTo(start-870+sign*580,800);
        g.lineTo(i?w:0,800);g.lineTo(i?w:0,410);g.fill();
      }
      for(let i=0;i<13500;i++){
        const x=rnd()*w,y=410+rnd()*390;
        if(Math.abs(x-start+(y-410)*2.23)>(y-410)*1.52+36)
          line(x,y,x+rnd()*11-6,y-rnd()*(y-401)*.08,rnd()*38,1.3);
      }
    }else{
      // Keep the stalls inside the far row. Leave a clear drive aisle
      // where the two perspectives meet, and return the line at each end.
      for(let j=-2;j<=3;j++){
        const x=start+j*122;
        line(x,466,start+(x-start)*1.73,552,83,3);
      }
      line(start-244,467,start+366,467,89,3);
      for(let i=150;i<=w-150;i+=75)box(i,384,5,28,51);
      for(let i=0;i<10;i++)box(150,387+i,w-295,1,Math.abs(i-6)*9+17);
      for(const x of [150,w-150]){
        box(x-3,377,10,36,24);box(x-2,378,8,5,126);box(x,386,3,23,93);
      }
    }
    const lamps=forest?[[673,438,173],[830,415,82],[902,410,44]]:[[393,420,154],[584,412,83],[851,415,111],[1086,428,187]];
    for(const [x,y,l] of lamps){
      box(x-2,y-l,4,l,4);box(x-2,y-l,1,l,84);
      box(x-5,y-l*.23,10,l*.23,26);box(x-3,y-l*.22,2,l*.2,58);
      line(x,y-l,x+22,y-l-7,22,4);line(x+20,y-l-6,x+36,y-l-6,242,3);
      halo(x+29,y-l-5,l*.5,l*.44,.56);halo(x+29,y-l-6,30,9,.7);
      halo(x+27,y-4,l*.55,18,.15);
      for(let i=0;i<850;i++) {
        const s=rnd(),d=(rnd()+rnd()+rnd()-1.5)*(6+s*68);
        g.globalAlpha=rnd()*.55*(1-s*.68);
        box(x+28+d,y+s*l*1.5,1+rnd()*14,.6+rnd(),Math.max(45,235-Math.abs(d)*4));
      }
      g.globalAlpha=1;
    }
    for(let x=17;x<w;x+=112){if(!forest||Math.abs(x-start)>100)box(x,388+rnd()*12,3,2,150);}
    return sample(g);
  }

  const photo=async (url)=>{
    const im=new Image();im.src=url;await im.decode();
    const g=surface(im.width,im.height);g.drawImage(im,0,0);return sample(g);
  };

  // Use the metal, patterned fabric and frosted glass of the room itself.
  // The locker edges meet the glass door, the karaoke booth closes in folds.
  function returnWall(source,locker,seed) {
    const w=1280,h=768,data=new Uint8Array(w*h),rnd=prng(seed);
    const sample=(u,v)=>source.data[Math.floor(clamp(v,0,.999)*source.h)*source.w+Math.floor(clamp(u,0,.999)*source.w)];
    for(let x=0;x<w;x++){
      const s=(x+.5)/w,shift=.15*Math.sin(s*23)+.1*Math.sin(s*44);
      const phase=TAU*(s*18+shift);
      const fold=.72+.3*Math.sin(phase)+.14*Math.sin(phase*2);
      const glass=Math.abs(s-.5)<.15;
      const centre=glass?(s-.35)/.3:(s<.5?s/.35:(s-.65)/.35)*3%1;
      const u=glass?.095+centre*.198:.857+.137*centre;
      for(let y=0,k=x;y<h;y++,k+=w){
        const v=(y+.5)/h;
        let value;
        if(locker){
          const localV=glass?v:.51+(v-.51)*(.85+.93*(u-.866));
          value=sample(u,localV)*(.86+.10*Math.cos(29*s));
          if(!glass&&(centre<.019||centre>.97))value*=.32;
          if(!glass&&centre>.02&&centre<.031)value+=23;
          if(!glass&&(v<.12||v>.88))value*=.3;
          if(Math.abs(v-.12)<.003||Math.abs(v-.88)<.003)value+=13;
        }else{
          const u=.885+.11*(.5+.5*Math.sin(phase*.5+.8*v));
          value=(8+sample(u,.31+.65*v)*.67)*fold*(1-.35*v);
          if(Math.abs(s-.48)<.013+v*.01)value*=.23;
          if(v<.076||v>.933)value*=.3;
          if(Math.abs(v-.077)<.004)value+=27;
        }
        data[k]=clamp(value+4*(rnd()-.5),0,255);
      }
    }
    return {w,h,data};
  }

  // A minimum-cost path stays on similar material in an overlap. Reconcile
  // illumination across the whole overlap and keep fine edges near the path.
  function stitch(gray,W,H,{centre,w,a,b}) {
    const n=w*H,half=w>>1;
    function blurred(data){
      const tmp=new Float32Array(n),out=new Float32Array(n);
      const r=Math.min(15,w>>2),size=2*r+1;
      for(let y=0,k=0;y<H;y++,k+=w){
        let v=data[k]*r;
        for(let i=0;i<=r;i++)v+=data[k+i];
        for(let x=0;x<w;x++){
          tmp[k+x]=v/size;
          v+=data[k+Math.min(x+r+1,w-1)]-data[k+Math.max(x-r,0)];
        }
      }
      for(let x=0;x<w;x++){
        let v=tmp[x]*r;
        for(let i=0;i<=r;i++)v+=tmp[x+i*w];
        for(let y=0,k=x;y<H;y++,k+=w){
          out[k]=v/size;
          v+=tmp[x+Math.min(y+r+1,H-1)*w]-tmp[x+Math.max(y-r,0)*w];
        }
      }
      return out;
    }
    const A=blurred(a),B=blurred(b),parent=new Int8Array(n);
    let prev=new Float32Array(w),now=new Float32Array(w);
    const lo=Math.floor(w*.23),hi=w-lo;
    for(let y=0,k=0;y<H;y++,k+=w){
      for(let x=lo;x<hi;x++){
        const i=k+x;
        let cost=prev[x],dir=0;
        if(x>lo&&prev[x-1]+2<cost){cost=prev[x-1]+2;dir=-1;}
        if(x<hi-1&&prev[x+1]+2<cost){cost=prev[x+1]+2;dir=1;}
        const diff=Math.abs(a[i]-b[i])+.74*Math.abs(A[i]-B[i]);
        const edge=Math.abs(a[i-1]-a[i+1])+Math.abs(b[i-1]-b[i+1]);
        now[x]=cost+diff+edge*.38+13*((x-half)/half)**2;
        parent[i]=dir;
      }
      [prev,now]=[now,prev];
    }
    let pick=lo;
    for(let x=lo+1;x<hi;x++)if(prev[x]<prev[pick])pick=x;
    const feather=Math.max(4,w*.096);
    for(let y=H-1;y>=0;y--){
      for(let x=0;x<w;x++){
        const i=y*w+x,t=ease((x+.5)/w),f=ease(.5+.5*(x-pick)/feather);
        const tone=A[i]+(B[i]-A[i])*t;
        const detail=(1-f)*(a[i]-A[i])+f*(b[i]-B[i]);
        gray[y*W+(centre-half+x+W)%W]=clamp(Math.round(tone+detail),0,255);
      }
      pick+=parent[y*w+pick];
    }
  }

  // A continuous horizontal plane for both sides of every junction. Noise
  // uses the same world coordinates from every direction, including the poles.
  function ground(name,outside,rnd){
    const wet=['pool','scrub','herb','jets','shower','washroom'].includes(name);
    const timber=['shop','karaoke','steam'].includes(name);
    const grain=Float32Array.from({length:65536},()=>rnd()-.5);
    function noise(a,b){
      const x=Math.floor(a),y=Math.floor(b),u=a-x,v=b-y;
      const i=(y*256+x)&65535;
      return ((1-u)*grain[i]+u*grain[(i+1)&65535])*(1-v)+
        ((1-u)*grain[(i+256)&65535]+u*grain[(i+257)&65535])*v;
    }
    const tx=rnd()*16,tz=rnd()*17;
    return function(X,Z,up,fall){
      const a=X+tx,b=Z+tz;
      const broad=noise(3*a,3*b)*11+noise(9*a,9*b)*6;
      if(outside){
        if(up)return 8+fall*12+broad*.55+noise(13*a,19*b)*2;
        return 15+fall*9+broad*.46+noise(48*a,60*b)*8+noise(a*21,b*153)*12;
      }
      const size=up?2.15:wet?4.2:timber?1.4:3.45;
      const horiz=X*(timber?7.2:size)+.37,vert=Z*size+.65;
      const cellX=Math.floor(horiz),cellY=Math.floor(vert);
      const grout=Math.min(horiz-cellX,vert-cellY);
      let v=(up?16:20)+(wet?4:0)+fall*8+broad+(timber?noise(99*a,3*b)*15:noise(72*a,72*b)*9);
      v+=grain[(cellY*174+cellX*397)&65535]*6;
      if(grout<.016)v*=.48;
      else if(grout<.031)v+=6;
      if(!up&&!timber){
        const shine=Math.max(0,1-5*Math.abs(X+.16)-1.95*Math.abs(Z-.16));
        v+=shine*shine*(52+noise(49*a,138*b)*65);
        if(wet){
          const grate=Math.max(Math.abs(X+.21),Math.abs(Z+.08));
          if(grate<.078)v=grate>.065?57:Math.sin((X+Z)*382)>0?8:39;
        }
      }
      if(up&&!timber){
        const ax=Math.abs(X-.29),az=Math.abs(Z+.21);
        if(wet){
          const vent=ax*ax+az*az;
          if(vent<.019)v=vent>.017?13:vent>.013?54:Math.sin(Z*208)>0?9:43;
        }else if(name!=='mart'){
          const halo=Math.max(0,1-(ax*ax*2.3+az*az*11));
          v+=34*halo*halo;
          if(ax<.29&&az<.076)v=az>.066||ax>.27?14:Math.abs(az-.031)<.016?153:54;
        }
      }
      return v;
    };
  }

  // In open car parks the near paint and lamps need a tight join, while
  // distant peaks and haze continue much farther across the same bearing.
  function ridges(gray,W,H,half,rnd,parking){
    let rough=0;
    const streaks=Float32Array.from({length:H},()=>rnd()-.5);
    for(let x=0;x<W;x++){
      const a=TAU*((x+.5)/W-.5),d=Math.abs(a)-half;
      const wide=d<0?(parking?.46:.21):.64;
      const fade=1-ease((Math.abs(d)/wide-.08)/.92);
      if(!fade)continue;
      rough=.85*rough+(rnd()-.5)*.008;
      const crest=.305+.036*Math.sin(14*a)+.022*Math.sin(28*a)+rough;
      const wood=.126+.021*Math.sin(a*22)+.018*rnd()+rough;
      const cloud=.24*Math.sin(9*a)+.17*Math.sin(17*a);
      for(let y=H*.16|0;y<H*.5;y++){
        const h=Math.PI*(.5-(y+.5)/H);
        const n=y*W+x,v=gray[n];
        const dusk=32+5*cloud+4*Math.sin(h*16+a*6)-19*ease((h-.39)/.6);
        let sky=14+ease((h-wood)*260)*5+ease((h-crest+.076)*180)*4+
          ease((h-crest)*170)*(dusk-23);
        sky+=(rnd()-.5)*6;
        const light=ease((v-33)/35),mask=fade*ease((h-.008)/.135)*(1-light);
        gray[n]=clamp(v+mask*(sky-v),0,255);
      }
      // Reflections die off in the driving lane between the two rows.
      // Carry the asphalt across the join, keeping the individual highlights.
      const depth=d<0?(parking?.29:.128):.48;
      const patch=1-ease((Math.abs(d)/depth-.18)/.82);
      if(!patch)continue;
      for(let y=H*.5|0;y<H*.77;y++){
        const h=Math.PI*((y+.5)/H-.5);
        const n=y*W+x,v=gray[n];
        const lane=18+7*ease(h*3)+streaks[y]*6+(rnd()-.5)*11;
        const weight=patch*ease(h/.06)*(1-ease((h-.54)/.29));
        const shine=Math.max(0,v-39);
        gray[n]=clamp(v+weight*(lane+.86*shine-v),0,255);
      }
    }
  }

  return async function build(scene,assets){
    const [name,second]=scene.photos;
    const [angle,,,overlap]=fit[name];
    const single=angle===360;
    const seed=Array.from(name).reduce((n,c)=>(n*17+c.charCodeAt(0))>>>0,15),rnd=prng(seed);
    const photos=await Promise.all(scene.photos.map(n=>photo(assets[n])));
    const width=2304,H=width/2,gray=new Uint8Array(width*H);
    const frontW=2*Math.round(width*angle/720),half=frontW*Math.PI/width;
    const extra=Math.round(width*overlap/360);
    const panels=[],seams=[];
    const add=(id,im,start,count,gain)=>{
      const [,height,lens]=fit[id];
      const k=Math.atan(lens)*width/(TAU*(count/2+extra));
      const tones=Float32Array.from({length:256},(_,v)=>255*(1-(1-v/255)**gain));
      // Crop in source coordinates. Reuse this window for projecting exits.
      const [left,right]={lobby:[0,.785],shop:[.266,1]}[id]||[0,1];
      panels.push({start,count,k,height,lens,im,tones,left,span:right-left});
      seams.push({centre:start,w:extra*2,a:new Uint8Array(2*extra*H),b:new Uint8Array(2*extra*H)});
    };
    const first=(width-frontW)/2;
    add(name,photos[0],first,frontW,scene.light);
    if(!single){
      const id=second||(scene.rain?(name==='facade'?'forest':'road'):name==='shoes'?'locker':'curtains');
      const back=photos[1]||(scene.rain?landscape(id,seed):returnWall(photos[0],name==='shoes',seed));
      const scale={lobby:1.23,bathdoor:1.62,basin:.95,forest:.89,road:1,locker:1.23,curtains:1.1,mirror:1.11,shutter:1.3};
      add(id,back,first+frontW,width-frontW,scale[id]||scene.light);
    }
    function address(u,v){
      const i=Math.floor(u),side=panels[i],s=((u-i-side.left)/side.span-.5)*2*side.lens;
      const offset=Math.atan(s)/side.k;
      const rise=(1-v*2)*side.height/Math.sqrt(1+s*s);
      return {x:((1+i)*.5+offset/TAU)%1,y:.5-(single?rise:Math.atan(rise))/Math.PI};
    }
    const latitude=Float32Array.from({length:H},(_,y)=>Math.PI*(.5-(y+.5)/H));
    const slope=Float32Array.from(latitude,t=>Math.tan(t));
    const plane=ground(name,scene.rain,rnd);
    for(const [i,panel] of panels.entries()){
      const {start,count,k,height,lens,im,tones,left,span}=panel;
      const before=seams[i],after=seams[(i+1)%seams.length];
      for(let j=-extra;j<count+extra;j++){
        const x=(start+j+width)%width;
        const theta=TAU*((x+.5)/width-.5),sn=Math.sin(theta),cs=Math.cos(theta);
        const local=TAU*((j+.5-count/2)/width);
        const s=Math.tan(local*k);
        const u=left+clamp(.5+.5*s/lens,0,1)*span;
        const ux=u*(im.w-1),col=Math.min(im.w-2,ux|0),mix=ux-col;
        const sy=.5*Math.sqrt(1+s*s)/height;
        const incoming=j<extra,outgoing=j>=count-extra;
        const strip=incoming?before.b:outgoing?after.a:null;
        let idx=incoming?j+extra:j-count+extra;
        const cap=single?.415:scene.rain?.358:.378;
        for(let y=0,dst=x;y<H;y++,dst+=width){
          const t=slope[y],e=(single?latitude[y]:t)*sy,ab=Math.abs(e);
          let val=0;
          if(ab<.5){
            const yy=(.5-e)*(im.h-1),row=Math.min(im.h-2,yy|0),a=row*im.w+col,b=a+im.w;
            const m=im.data[a]+(im.data[a+1]-im.data[a])*mix;
            const n=im.data[b]+(im.data[b+1]-im.data[b])*mix;
            val=tones[Math.round(m+(n-m)*(yy-row))];
            if(name==='parking'&&i===0&&t<0){
              // Fade the ends of the foreground bay lines on the wet asphalt.
              const mask=ease((Math.abs(s/lens)-.66)/.24)*ease((-t-.29)/.18);
              val+=mask*(Math.min(val,29)-val);
            }
          }
          if(ab>cap){
            const dist=1/Math.abs(t),X=dist*sn,Z=dist*cs;
            const surface=plane(X,Z,t>0,dist/(dist+.55));
            val+=(surface-val)*ease((ab-cap)/(.5-cap));
          }
          const v=clamp(val+(rnd()+rnd()-1)*8,0,255);
          if(strip){strip[idx]=v;idx+=2*extra;}
          else gray[dst]=v;
        }
      }
    }
    for(const seam of seams)stitch(gray,width,H,seam);
    if(name==='parking'||name==='plaza')ridges(gray,width,H,half,rnd,name==='parking');
    // As all longitudes converge, so must grain and thin projected lines.
    for(const pole of [0,H-1])for(let j=0;j<13;j++){
      const base=(pole===0?j:H-1-j)*width;
      let sum=0;
      for(let x=0;x<width;x++)sum+=gray[base+x];
      const mean=sum/width,q=ease(j/13);
      for(let x=0;x<width;x++)gray[base+x]=mean+(gray[base+x]-mean)*q;
    }
    return {width,height:H,gray,address};
  };
})();
