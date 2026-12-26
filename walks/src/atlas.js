// Ink the unfolded map once. The passage coordinates are in a 1000 x 832
// frame; portrait adds space between rows without elongating the drawings.
setup.printAtlas=function(canvas,bath,places,roads,paper,words,H,rise,small){
  'use strict';
  const W=1000,px=1.5,ky=H/832,tall=ky>1,pi=Math.PI;
  canvas.width=W*px;canvas.height=H*px;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.scale(px,px);c.lineCap=c.lineJoin='round';
  const ink='#21170e';
  c.strokeStyle=c.fillStyle=ink;
  let seed=bath?9633:10251;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rand=(a,b)=>a+random()*(b-a);
  function at(x,y,scale,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);fn();c.restore();
  }
  // Unequal pressure and a slight drift on long marks leave individual pen
  // strokes visible at the map's zoom level. The seed stays tied to the site.
  function pen(points,width=1.3,opacity=.87,wobble=.55){
    let [x,y]=points;
    c.beginPath();c.moveTo(x,y);
    for(let i=2;i<points.length;i+=2){
      const dx=points[i]-x,dy=points[i+1]-y,n=Math.ceil(Math.hypot(dx,dy)/6);
      for(let j=1;j<n;j++){
        c.lineTo(x+dx*j/n+rand(-wobble,wobble),y+dy*j/n+rand(-wobble,wobble));
      }
      x+=dx;y+=dy;c.lineTo(x,y);
    }
    c.globalAlpha=opacity;c.lineWidth=width*rand(.86,1.13);c.stroke();
  }
  function oval(x,y,rx,ry,width=1.25,alpha=.9){
    const p=[],n=Math.max(10,Math.ceil(rx*1.7));
    for(let j=0;j<=n;j++){
      const t=2*pi*j/n;
      p.push(x+rx*Math.sin(t)+rand(-.55,.55),y+ry*Math.cos(t)+rand(-.6,.6));
    }
    pen(p,width,alpha,.24);
  }
  function star(x,y,size){
    at(x,y,size,rand(-.22,.22),()=>{
      for(let i=0;i<4;i++)at(0,0,i%2?.65:1,i*pi/4,()=>pen([0,-8,0,8],1.25,.84));
    });
  }
  function tree(x,y,size){
    at(x,y,size,rand(-.19,.19),()=>{
      const peak=rand(-25,-18);
      pen([0,peak+1,.8,-7,-.6,1],1.14,.83);
      for(let i=0;i<3;i++){
        const s=4+i*1.6,h=peak+5*i;
        pen([-s,h+8,rand(-1,1),h,s+rand(0,2),h+8,s-3,h+7],1.05,.83);
      }
      if(random()<.55)pen([-2,1,5,0],.91,.62);
    });
  }
  const forest=[];
  function grove(x,y,w,h,count){
    // Keep the hatching of neighbouring trees separate, even in dense groves.
    for(let j=0,planted=0;j<count*7&&planted<count;j++){
      const dy=rand(-1,1),dx=rand(-1,1)*Math.sqrt(1-dy*dy);
      const u=x+dx*w,v=y+dy*h;
      if(u<32||u>968||v<43||v>803)continue;
      if(bath&&Math.abs(u-stream(v))<24)continue;
      if(forest.some(([a,b])=>(u-a)**2+((v-b)*ky*.82)**2<135))continue;
      forest.push([u,v]);planted++;
      tree(u,v*ky,rand(.59,1.09));
    }
  }
  function mountain(x,y,s){
    at(x,y*ky,s,rand(-.12,.12),()=>{
      const peak=rand(-7,7),h=rand(-25,-15),end=rand(16,25);
      pen([-23,1,-14,-6,-11,-7,peak,h,peak+6,h+6,peak+7,h+5,end,0],1.25,.94,.94);
      pen([peak+1,h+2,peak-1,h+7,peak+3,h+12,peak-3,-4],1.04,.87);
      for(let i=0;i<7;i++){
        const t=i/8,a=peak+(end-peak)*t,b=h*(1-t);
        pen([a+rand(-3,0),b+1,a-rand(1,7),Math.min(1,b+rand(5,14))],rand(.6,1.35),.76);
      }
      for(let i=0;i<4;i++){
        const u=rand(-18,-5);
        pen([u,-1,u+rand(2,6),-rand(3,7)],.97,.62);
      }
    });
  }
  function ridge(x,y,w,n){
    let u=x;
    for(let j=0;j<n;j++){
      const r=rand(.59,1.46);
      mountain(u,y+rand(-11,10)+8*Math.sin(j*1.9),r);
      u+=w/n*rand(.79,1.23);
    }
  }
  function hills(){
    const rows=bath?
      [[65,100,218,6],[111,123,171,5],[191,69,125,4],[401,84,149,5],[576,109,210,6],
       [628,82,133,4],[819,290,133,4],[70,453,80,3],[77,539,73,3],[819,616,124,4],
       [478,615,85,3],[338,792,95,3],[860,729,74,3]]:
      [[48,135,206,7],[132,91,223,6],[235,118,110,4],[404,69,214,6],[574,110,189,6],
       [651,75,105,4],[865,308,78,3],[597,489,86,3],[70,309,68,3],[53,701,82,3],
       [127,747,102,3],[800,756,128,4],[885,718,60,3]];
    for(const row of rows)ridge(...row);
    const woods=bath?
      [[105,208,56,80,31],[149,160,50,32,16],[93,341,58,54,28],[415,268,39,33,11],
       [635,155,44,29,15],[903,181,50,54,22],[885,354,62,37,22],
       [585,466,71,24,15],[859,520,99,49,35],[911,567,46,28,13],
       [108,598,51,30,17],[478,633,56,12,9],[590,774,91,20,22],[808,765,59,24,11]]:
      [[76,219,27,52,18],[324,161,42,31,16],[628,147,64,18,10],[869,188,63,51,26],
       [428,324,50,24,12],[101,409,67,76,41],[190,474,48,23,11],[930,385,45,49,15],
       [637,527,48,20,11],[908,508,34,29,12],[71,736,41,56,19],[264,777,64,26,17],
       [903,777,48,32,16]];
    for(const group of woods)grove(...group);
    if(tall){
      for(const g of bath?[[202,350,54,15,9],[445,305,32,17,7],[728,335,52,15,11],
        [289,623,82,20,18],[796,599,56,24,18]]:[[197,318,45,24,9],[509,296,42,15,11],[658,342,31,30,9],
        [603,605,35,17,9],[737,618,56,12,10]])grove(...g);
    }
  }
  // A line of watershed and outcrop marks at the edge of the paper.
  function borderland(x,y,len,angle){
    at(x,y*ky,1,angle,()=>{
      let a=0,b=0;
      const p=[0,0];
      while(a<len){
        a+=rand(3,13);b+=rand(-6,6);
        p.push(a,b);
        if(random()<.26)pen([a-1,b,a+4,b+3,a+rand(2,13),b+rand(3,12)],.8,.55);
      }
      pen(p,.88,.63,1.1);
    });
  }
  // The two banks are offsets of the same meandering stream. Draw planks
  // where the actual paths cross it rather than covering a route with water.
  const stream=y=>351-216/(1+Math.exp(-(y-528)/19))+14*Math.sin(y*.037)+6*Math.cos(y*.129)+11*Math.sin(y*.021);
  function valley(){
    for(let i=0;i<4;i++){
      const p=[];
      for(let y=30;y<=805;y+=2){
        p.push(stream(y)+[-10,-5,4,10][i]+Math.sin(y*.046+i*2)*2+rand(-1,1),y*ky);
      }
      pen(p,i===0||i===3?1.3:.83,i===1?.57:.85);
    }
    for(const [x,y,s] of [[332,98,-1],[147,569,-1],[352,241,1],[146,753,1]]){
      const u=stream(y);
      pen([u,y*ky,u+s*17,(y-7)*ky,x+s*34,(y-35)*ky,x+s*59,(y-41)*ky,x+s*76,(y-65)*ky],.87,.65,1.9);
    }
    pen([50,779*ky,89,756*ky,123,750*ky,172,722*ky,205,730*ky-rise],1.7,.83,1.4);
    pen([51,787*ky,91,763*ky,127,758*ky,174,730*ky,211,730*ky-rise],1,.8,1.4);
    bridge(stream(755),755*ky,-.34);
  }
  function bridge(x,y,angle){
    at(x,y,1,angle,()=>{
      c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=1;
      c.fillRect(-19,-7,38,14);c.restore();
      pen([-22,-7,-9,-6,22,-7],2);pen([-22,7,22,6],1.9);
      for(let i=-19;i<=20;i+=4)pen([i,-8,i+rand(-1,2),8],1.3,.85);
      for(const j of [-1,1])pen([j*19,-10,j*19,10],2.1);
    });
  }
  function highway(){
    // Curved divided carriageway and two slip roads, in the same iron ink.
    const main=u=>[u,(737-.00074*(u-476)**2+8*Math.sin(u*.009))*ky];
    for(const off of [-20,-16,0,4,20,24]){
      const p=[];
      for(let u=24;u<=978;u+=8){
        const [x,y]=main(u);p.push(x,y+off+rand(-.94,.94));
      }
      pen(p,off===-20||off===24?1.92:1.12,.87);
    }
    for(const off of [-8,12])for(let u=41;u<963;u+=24){
      const [x,y]=main(u),[a,b]=main(u+10);pen([x,y+off,a,b+off],1.36,.77);
    }
    for(const x of [169,346,660,837]){
      const [,y]=main(x),a=Math.atan((main(x+5)[1]-y)/5);
      at(x,y,1,a,()=>{
        for(const i of [1,-1])at(0,0,1,i<0?pi:0,()=>{
          pen([-14,-8,12,-8,5,-12,12,-8,4,-3],1.8,1);
        });
      });
    }
    const entry=new Path2D(),exit=new Path2D();
    entry.moveTo(70,main(70)[1]-17);
    entry.bezierCurveTo(202,664*ky,138,512*ky,405,599*ky-rise);
    exit.moveTo(406,599*ky-rise);
    exit.bezierCurveTo(618,529*ky,494,790*ky,903,main(903)[1]-18);
    for(const path of [entry,exit]){
      for(const d of [-6,6])at(0,d,1,0,()=>{c.globalAlpha=.92;c.lineWidth=1.7;c.stroke(path)});
    }
    for(const x of [117,200,657,887]){
      const [,y]=main(x),delta=x<400?-1:1;
      at(x,y+delta*11,.7,Math.atan((main(x+6)[1]-y)/6),()=>car());
    }
  }
  function paths(){
    const crossings=[];
    for(const [i,[a,b]] of roads.entries()){
      const dx=b.x-a.x,dy=(b.row-a.row)*ky;
      const length=Math.hypot(dx,dy),bend=[.08,-.11,.1,-.085,.12][i%5];
      let x=a.x,y=a.row*ky-rise,side=x-stream(y/ky);
      for(let j=0;j<length;){
        const step=rand(9,13),t=Math.min(1,(j+step)/length);
        const f=bend*Math.sin(2*pi*t)*.57+.014*Math.sin(t*13);
        const u=a.x+t*dx-dy*f,v=a.row*ky-rise+t*dy+dx*f;
        const d=u-stream(v/ky);
        if(bath&&side*d<0)crossings.push([(x+u)/2,(y+v)/2,Math.atan2(v-y,u-x)]);
        pen([x,y,x+.5*(u-x),y+.5*(v-y)],rand(2.1,3.1),.96);
        x=u;y=v;side=d;j+=step;
      }
    }
    for(const p of crossings)bridge(...p);
  }
  function erase(x,y,w,h){
    c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=1;
    c.translate(x,y);c.scale(w,h);
    const fade=c.createRadialGradient(0,0,.72,0,0,1);
    fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
    c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore();
  }
  function hatch(x,y,w,h,step=3,lean=3){
    for(let u=x;u<=x+w;u+=step)pen([u,y+rand(-1,1),u+lean,y+h],1.02,.81);
  }
  function ground(w){
    for(let i=0;i<11;i++){
      const x=rand(-w*.6,w*.45),y=rand(-2,5);
      pen([x,y,x+rand(3,18),y+rand(-2,1)],rand(.65,1.5),.73);
    }
  }
  function steam(x,y){
    for(const u of [x-9,x,x+9]){
      const h=rand(11,18);
      pen([u,y,u-2,y-4,u+1,y-h*.65,u-1,y-h],1.68);
    }
  }
  function roof(w,y,h){
    const a=w/2;
    pen([-a-6,y+1,-a+4,y-4,-a+14,y-h,a-11,y-h+1,a-3,y-4,a+8,y-1,a-2,y+1,0,y+3,-a-7,y],1.9,.98);
    pen([-a+8,y-h-2,a-6,y-h-1],2.2);
    for(let i=-a+2;i<=a;i+=3.5)pen([i*(1-26/w),y-h+1,i,y+1],rand(.8,1.8),.95);
  }
  function house(type){
    const main=type==='facade'||type==='plaza',spa=type==='steam'||type==='facade';
    const width=main?78:type==='canteen'?69:55,a=width/2;
    ground(width);
    if(spa){
      pen([a-16,-28,a-15,-49,a-9,-50,a-7,-29],1.75);
      hatch(a-14,-48,4,20,2);
      pen([a-18,-50,a-7,-51],2.4);steam(a-10,-55);
    }
    roof(width,-20,main?16:13);
    pen([-a,-19,-a+1,0,0,-1,a,0,a-2,-19],2,.96);
    for(let j=-a+3;j<a-6;j+=11){
      if(Math.abs(j+3)<8)continue;
      pen([j,-9,j,-15,j+7,-15,j+7,-8,j,-9],1.6);
      hatch(j+2,-14,4,6,2,0);
    }
    pen([-6,0,-7,-15,7,-16,7,0],1.8);hatch(-5,-15,10,14,2,1);
    if(type==='canteen')steam(8,-36);
    if(main){
      pen([-12,-20,-4,-32,1,-36,16,-20,-13,-19],1.8);oval(1,-26,3,3);
      tree(-a-9,2,1.4);tree(a+4,3,.91);
    }
  }
  function stall(type){
    const a=type==='groceries'?42:30;
    ground(a*2);
    pen([-a,-26,-a+9,-37,a+5,-36,a+10,-23,-a-3,-25],2);
    for(let i=-a;i<a+6;i+=9){
      hatch(i,-35,3,10,1.7,-3);pen([i-3,-25,i,-21,i+6,-24],1.45);
    }
    pen([-a+2,-24,-a+1,0,a,0,a,-24],1.65);
    pen([-a,-11,0,-12,a,-10],2);hatch(-a+2,-9,a*2-5,8,4,1);
    for(let j=-a+12;j<a;j+=16)pen([j,-23,j,-11],1.25);
    if(type==='drinks'||type==='shop'||type==='mart')for(let i=0;i<6;i++){
      const u=i*6-17,h=rand(4,10);pen([u,-12,u,-12-h,u+3,-11-h,u+3,-12],1.18);
    }
    if(type==='karaoke'){
      pen([-9,-42,-9,-56,8,-59,8,-46],2.1);oval(-12,-42,3.9,2.6,2);oval(5,-46,3.7,2.6,2);
    }
    if(type==='desk')pen([-13,-28,-13,-39,13,-38,14,-27,-14,-28],1.9);
  }
  function pool(type){
    const large=type==='pool',a=large?43:32;
    ground(a*2);
    if(large){
      roof(76,-40,14);
      for(const u of [-36,36])pen([u,-39,u,-20],2.4);
    }
    oval(0,-12,a,10,1.75);oval(0,-12,a-5,7,1.33);
    pen([-a,-12,-a+1,-6,-a+8,-1,1,2,a-9,-1,a-2,-5,a,-12],1.8);
    for(let i=-a+3;i<a;i+=4){
      const y=-3-6*(i/a)**2;
      pen([i,y,i+1,y+4],1.3);
    }
    if(type==='herb'){
      tree(-a,-15,.94);tree(-a+9,-20,.73);tree(a,-14,1.23);
      for(let i=0;i<6;i++)oval(4+i*5,rand(-3,0),4.3,2.9);
    }
    if(type==='jets'){
      for(const u of [-17,0,17]){
        pen([u-6,-15,u-6,-26,u-3,-31,u+4,-33,u+7,-30],1.75);
        pen([u+7,-30,u+9,-25,u+10,-17],1.2);
      }
    }else steam(0,-18);
    for(let j=0;j<7;j++){
      const u=rand(-a+10,a-16),v=rand(-16,-9);
      pen([u,v,u+rand(4,13),v-1],1.16,.86);
    }
  }
  function lockers(type){
    ground(66);
    pen([-32,0,-33,-36,24,-34,25,1,-32,0,-25,-3],1.7);
    pen([-33,-36,-23,-43,33,-41,34,-4,25,1,24,-34,33,-41],1.6);
    hatch(26,-36,6,33,2,1);
    const shoes=type==='shoes';
    for(let i=-32;i<23;i+=11){
      pen([i,-34,i,0],1.2);
      for(let y=-31;y<0;y+=shoes?11:33){
        pen([i+3,y,i+8,y],1.6);pen([i+8,y+4,i+8,y+6],2);
      }
    }
    if(shoes)for(const y of [-23,-12])pen([-32,y,24,y],1.25);
    else pen([-42,3,-42,-6,-5,-7,-5,4,-6,-6,-43,-5],2);
  }
  function shower(type){
    ground(63);
    for(const x of type==='scrub'?[-26]:[-27,-5,17]){
      pen([x,0,x,-34,x+2,-39,x+6,-42,x+10,-40,x+11,-36],2);
      pen([x+6,-33,x+10,-38,x+16,-32,x+5,-33],1.8);
      for(let j=0;j<3;j++)pen([x+8+j*3,-30,x+5+j*6,rand(-18,-11)],1.06);
    }
    if(type==='scrub'){
      pen([-23,-8,-16,-18,37,-17,30,-8,-23,-8,-23,1],2);pen([30,-8,30,1],2);
      hatch(-21,-7,50,3,3,0);oval(22,-17,9,3);
    }
  }
  function car(){
    pen([-16,0,-15,-7,-9,-9,-4,-15,8,-15,12,-9,17,-8,18,-1,-17,0],1.8);
    pen([-9,-9,12,-9,2,-9,1,-15],1.28);hatch(-13,-6,27,4,3);
    for(const u of [-10,11])oval(u,0,3.2,3.2,2);
  }
  function place(type){
    switch(type){
      case 'herb':case 'pool':case 'jets':return pool(type);
      case 'changing':case 'shoes':return lockers(type);
      case 'shower':case 'scrub':return shower(type);
      case 'facade':case 'steam':case 'plaza':case 'washroom':case 'canteen':return house(type);
      case 'parking':
        ground(126);
        for(let i=-60;i<=60;i+=40)pen([i,0,i+13,-31],1.24,.65);
        for(const u of [-35,6,45])at(u,-5,1,rand(-.1,.1),car);
        break;
      default:stall(type);
    }
  }
  function north(){
    at(878,91*ky,1,-.16,()=>{
      oval(0,0,28,27,1.22,.8);oval(-.6,0,31,31,.83,.67);
      for(let i=0;i<8;i++)at(0,0,i%2?.49:1,i*pi/4,()=>{
        pen([0,-44,-4,-5,0,0,4,-4,0,-43,0,0],1.46);
        pen([-.8,-29,-2,-5],1.84);
      });
      oval(0,0,4,4,1.67);
    });
  }
  function screen(){
    // Ordered halftone covers the paper, drawings and printed room names
    // together. Keep transparent fibres intact and dots fixed to the sheet.
    const im=c.getImageData(0,0,canvas.width,canvas.height),data=im.data;
    const tones=[[18,12,8],[61,43,30],[103,77,51],[144,111,77],
      [180,150,106],[215,188,145],[245,226,187],[255,244,214]];
    const threshold=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    const dot=small?5:2;
    const colors=Array.from({length:16},(_,i)=>Array.from({length:256},(_,lum)=>{
      const level=(lum-13)/35+(threshold[i]+.5)/16;
      return tones[Math.min(tones.length-1,Math.max(0,Math.floor(level)))];
    }));
    for(let y=0,k=0;y<im.height;y++){
      const row=((y/dot|0)&3)*4;
      for(let x=0;x<im.width;x++,k+=4){
        // Transparent dust outside the sheet and slight translucency across
        // its interior would otherwise blend other colours into the palette.
        if(data[k+3]<12){data[k+3]=0;continue}
        if(data[k+3]>229)data[k+3]=255;
        const v=(data[k]*3+data[k+1]*4+data[k+2])>>3;
        const rgb=colors[row+((x/dot|0)&3)][v];
        data[k]=rgb[0];data[k+1]=rgb[1];data[k+2]=rgb[2];
      }
    }
    c.putImageData(im,0,0);
  }
  for(const g of [[47,55,218,.38],[306,71,305,.24],[710,39,155,.78],[945,130,155,1.68],
    [941,415,155,2.23],[645,310,193,.72],[45,334,155,.46],[55,510,201,.44],[80,769,203,-.47],
    [757,785,211,-.91],[433,750,161,.1],[650,222,153,-.34]])borderland(...g);
  hills();
  if(bath)valley();else highway();
  paths();
  for(const p of [[57,164],[278,60],[821,162],[577,302],[145,490],[817,586],[342,764],[913,676]])
    star(p[0],p[1]*ky,rand(.65,1.28));
  north();
  for(const {type,x,y,symbolY,w,h,tilt,word} of places){
    const wide=['pool','plaza','facade','groceries','parking'].includes(type);
    const k=tall?1.16:1;
    erase(x,symbolY,(wide?62:44)*k,(type==='parking'?22:35)*k);
    erase(x,y,w*.72+14,h*.86);
    at(x,symbolY+20*k,k,tilt*pi/180,()=>place(type));
    if(word)at(x,y,1,tilt*pi/180,()=>{
      c.globalAlpha=.92;c.drawImage(words,...word,-w/2,-h/2,w,h);
    });
  }
  c.globalAlpha=1;
  c.globalCompositeOperation='destination-over';
  if(paper.naturalWidth){
    if(tall)at(W,0,1,pi/2,()=>c.drawImage(paper,0,0,H,W));
    else c.drawImage(paper,0,0,W,H);
  }else{
    c.fillStyle='#d4b989';c.fillRect(6,6,W-12,H-12);
  }
  screen();
};
