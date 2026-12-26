// Two-colour survey lines, wash and pen illustrations for a folded tourist map.
// All geometry lives in the same coordinate system as the interactive labels.
setup.printAtlas=function(canvas,bath,places,roads,title){
  'use strict';
  const W=1000,H=832,S=2,pi=Math.PI,tau=pi*2;
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  canvas.width=S*W;canvas.height=S*H;
  c.scale(S,S);c.lineCap='round';c.lineJoin='round';
  let seed=bath?18758:567385;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const rand=(a,b)=>a+(b-a)*rnd();
  const ink='#3d3021',dark='#332919',sand='#f5e6bc',brick='#a23d28',
    blue='#366468',leaf='#525f42',tile='#4d5d57',cream='#f5dfae';
  const serif='"AppleMyungjo","Batang","Noto Serif CJK KR","Songti SC",serif';
  function at(x,y,s,angle,draw){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);draw();c.restore();
  }
  function stroke(p,color,width){
    if(!color||!width)return;
    c.lineWidth=width;c.strokeStyle=color;c.stroke(p);
  }
  function fill(p,color){if(color){c.fillStyle=color;c.fill(p);}}
  function draw(d,color,border=ink,w=1.5){
    const p=typeof d==='string'?new Path2D(d):d;
    fill(p,color);stroke(p,border,w);return p;
  }
  function line(x,y,u,v,color=ink,w=1){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function box(x,y,w,h,f,b=ink,l=1.3){
    if(f){c.fillStyle=f;c.fillRect(x,y,w,h);}
    if(b){c.lineWidth=l;c.strokeStyle=b;c.strokeRect(x,y,w,h);}
  }
  function oval(x,y,w,h,f,b=ink,l=1.3,t=0){
    const p=new Path2D();p.ellipse(x,y,w,h,t,0,tau);return draw(p,f,b,l);
  }
  function text(t,x,y,size,color=ink,halo=0,deg=0,bold=true){
    at(x,y,1,deg,()=>{
      c.textAlign='center';c.textBaseline='middle';c.font=(bold?'bold ':'')+size+'px '+serif;
      if(halo){c.strokeStyle=sand;c.lineWidth=halo;c.strokeText(t,0,0);}
      c.fillStyle=color;c.fillText(t,0,0);
    });
  }
  function wash(x,y,rx,ry,col){
    at(x,y,1,0,()=>{
      c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      box(-1,-1,2,2,g,null);
    });
  }
  function hatch(p,x,y,w,h,gap,col=ink){
    c.save();c.clip(p);
    for(let i=x-h;i<x+w;i+=gap)line(i,y+h,i+h*.6+rand(-2,2),y,col,rand(.45,1.3));
    c.restore();
  }
  // Trace level curves as one connected elevation field. The valley follows
  // the stream, and the rest stop sits below the wooded ridges.
  function relief(){
    const step=4,n=W/step+1,m=H/step+1;
    const grid=new Float32Array(n*m);
    const hills=bath?[[50,264,151,201,4],[717,50,220,142,5],[980,410,178,300,6],[596,795,330,133,2],[65,596,115,158,3]]
      :[[84,114,235,251,5],[620,15,238,154,6],[1002,245,187,280,6],[80,750,213,94,4],[963,789,239,147,5]];
    for(const [x,y,w,h] of hills)wash(x,y,w*1.9,h*1.9,'#6b835673');
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const x=i*step,y=j*step;
      let z=0;
      const s=x+17*Math.sin(y*.034)+9*Math.sin((x+y)/28)+2*Math.sin(y*.22+x*.15);
      const t=y+14*Math.cos(x*.029)+6*Math.cos((x-y)/19)+2*Math.sin(y*.15-x*.086);
      for(const [a,b,w,h,high] of hills)z+=high*Math.exp(-(((s-a)/w)**2+((t-b)/h)**2));
      grid[i+j*n]=z+.07*Math.sin(s/20+t/29)+.03*Math.cos(s/14-t/13);
    }
    for(let k=1;k<25;k++){
      const level=k*.277,iso=new Path2D();
      for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){
        const r=i+j*n,a=grid[r],b=grid[r+1],d=grid[r+n],e=grid[r+n+1];
        if(Math.min(a,b,d,e)>=level||Math.max(a,b,d,e)<level)continue;
        const x=i*step,y=j*step;
        let on=false;
        const edge=(u,v)=>{
          if(on)iso.lineTo(u,v);else iso.moveTo(u,v);
          on=!on;
        };
        if((a>=level)!==(b>=level))edge(x+step*(level-a)/(b-a),y);
        if((b>=level)!==(e>=level))edge(x+step,y+step*(level-b)/(e-b));
        if((d>=level)!==(e>=level))edge(x+step*(level-d)/(e-d),y+step);
        if((a>=level)!==(d>=level))edge(x,y+step*(level-a)/(d-a));
      }
      stroke(iso,k%4?'#8855276b':'#85512995',k%4?.88:1.48);
    }
    for(let x=40;x<=W;x+=115)line(x,0,x,H,'#4b787348',.85);
    for(let y=54;y<=H;y+=115)line(0,y,W,y,'#4b787348',.85);
  }
  function mountain(x,y,size){
    at(x,y,size,0,()=>{
      const left=rand(-10,10);
      const edge=new Path2D('M-93 21L-64 2 -57 0 -43 -18 -33 -21 -15 -39 -10 -38 1 -52 17 -34 24 -32 38 -12 49 -10 61 4 93 25');
      const wash=c.createLinearGradient(0,-42,0,26);
      wash.addColorStop(0,'#e7d8ac');wash.addColorStop(1,'#b2ad7000');
      draw(edge,wash,'#504a32',1.5);
      for(let i=0;i<21;i++){
        let u=rand(-8,8)+i*2.8,v=-47+i*2.5+rand(0,8);
        const p=new Path2D();p.moveTo(u,v);
        for(let t=0;t<4;t++){u+=rand(1,10);v+=rand(2,8);p.lineTo(u,v);}
        stroke(p,'#454631bb',rand(.7,1.65));
      }
      for(let i=0;i<12;i++){
        const u=left-i*3.5,v=-43+i*3.3;
        line(u,v,u-rand(6,23),v+rand(10,27),'#554d3588',.98);
      }
      draw('M-63 14L-32 -11 -26 -9 -1 -43 -10 -13 -23 -6 -28 4 -45 13 M6 -36L12 -15 31 -4 46 13 M-3 -18L-12 4 -29 17',null,'#625435',1.64);
    });
  }
  function pine(x,y,s){
    at(x,y,s,rand(-.09,.09),()=>{
      line(-6,1,11,-1,'#726841',1.2);
      line(0,0,0,-27,'#4b4529',1.9);
      const p=draw('M0 -33L-5 -22 -2 -23 -9 -15 -5 -16 -13 -6 -5 -8 -10 -4 0 -6 11 -4 7 -9 12 -7 5 -16 8 -14 3 -23 5 -21Z',
        rnd()<.48?'#8e9a68':'#a7ab77','#36462c',1.3);
      hatch(p,-14,-32,26,30,3.2,'#425030');
      for(let i=0;i<5;i++){
        const j=-24+4*i;line(0,j,3+i*1.8,j+5,'#39412c',1);
      }
    });
  }
  function grove(x,y,w,h,n,size=1){
    const trees=[];
    wash(x,y-7,w*1.18,h*1.5+18,'#66824674');
    for(let i=0;i<n;i++){
      const a=rnd()*tau,r=Math.sqrt(rnd());
      trees.push([x+r*Math.cos(a)*w,y+r*Math.sin(a)*h,rand(.48,.98)*size]);
    }
    trees.sort((a,b)=>a[1]-b[1]).forEach(t=>pine(...t));
  }
  function valley(){
    const course=new Path2D('M-16 69 Q153 139 108 241 C89 283 170 315 147 383 S62 475 106 559 C145 630 14 662 113 741 Q162 778 122 854');
    stroke(course,'#817956',42);stroke(course,'#ead7a4',39);stroke(course,blue,31);stroke(course,'#8fb6ad',27);
    for(let i=0;i<6;i++)at(i*3-8,0,1,0,()=>{
      c.setLineDash([rand(5,23),rand(4,18)]);
      stroke(course,i%2?'#33626caa':'#e1ebcdcc',rand(.75,1.7));
    });
    text('溪',82,380,22,blue,4,-.19);text('谷',71,413,22,blue,4,-.19);
    const entry=new Path2D('M-20 764Q39 720 75 709T227 688');
    stroke(entry,'#67432b',24);stroke(entry,'#e5c58b',21);
    line(15,733,51,714,ink,1.2);
    at(75,709,1,-.21,()=>{
      box(-39,-13,76,26,'#d3ae72',ink,2.4);
      for(let i=-37;i<38;i+=6)line(i,-11,i,11,ink,1.4);
      for(const y of [-15,14]){
        line(-41,y,40,y,ink,2.4);
        for(let j=-38;j<40;j+=19)box(j-1,y-4,4,6,cream);
      }
    });
    text('진 입 로',73,760,16,ink,4,-.37);
  }

  function car(x,y,s,angle,f){
    at(x,y,s,angle,()=>{
      oval(1,2,19,8,'#42311d45',null);
      draw('M-15 -5Q-13 -8 11 -7L16 -5V5Q12 8 -14 6Z',f,ink,1.7);
      box(-6,-6,12,12,cream,ink,1);
      draw('M5 -5L10 -6V6L5 5ZM-6 -5L-10 -5V5L-6 5Z',tile,ink,1);
      line(-15,-3,-15,3,brick,1.8);
    });
  }
  function motorway(){
    const inroad=new Path2D('M-30 526 C117 593 170 549 265 528 L411 517');
    const outroad=new Path2D('M407 523C510 557 563 577 606 651 S808 706 1028 548');
    for(const d of [inroad,outroad]){
      stroke(d,ink,23);stroke(d,'#c28751',20);stroke(d,'#f7dda1',15);
      c.setLineDash([8,7]);stroke(d,'#714d2c',1.2);c.setLineDash([]);
    }
    const h=new Path2D('M-80 484 C115 575 161 738 411 745 S802 732 1068 498');
    stroke(h,'#927545',62);stroke(h,'#f8edbf',58);stroke(h,ink,50);stroke(h,'#c36e42',46);
    stroke(h,'#f6cf8d',36);stroke(h,'#754329',5);stroke(h,'#f5e5ac',2);
    c.setLineDash([9,10]);stroke(h,'#61381e',1.7);c.setLineDash([]);
    car(96,591,1,.71,tile);car(300,741,.86,.24,brick);car(660,734,.94,-.18,tile);car(908,605,.88,2.53,cream);
    for(const [x,y,r] of [[175,552,-.2],[573,611,.99],[246,700,.4],[719,688,-.29],[851,663,2.67]]){
      at(x,y,1,r,()=>draw('M-13 -3L0 -3 0 -7 13 0 0 7 0 3 -13 3Z',ink,cream,.9));
    }
    text('진  입',174,517,18,ink,5,-.16);
    text('진  출',614,603,18,ink,5,.43);
    at(473,744,1,-.012,()=>{
      draw('M-101 -18H101L109 0 101 18H-101L-109 0Z',cream,ink,2);
      text('고  속  도  로',0,1,24,brick,0);
    });
  }
  function roadsAndRidges(){
    relief();
    for(const r of [[383,76,.76],[493,80,1.18],[577,106,.87],[648,88,1.36],[726,87,.94],[810,138,1.2],
      [61,231,.96],[945,260,.77],[933,405,1.37],[65,489,.86]])mountain(...r);
    const edgeTrees=[[405,93,39,10,9],[635,115,90,19,24],[718,126,76,12,16],
      [53,286,69,39,29],[931,300,101,58,44],[907,523,92,86,46],
      [364,282,45,18,12],[621,259,42,24,11],[890,430,29,22,10]];
    const trees=bath?[[206,166,84,21,22],[53,566,29,60,17],[139,609,60,28,17],[306,558,34,27,9],
      [578,468,59,14,9],[886,681,81,80,40],[601,770,40,11,12],[355,779,79,18,18],
      [67,799,49,26,19],[180,365,41,18,14],[688,339,32,18,8],[490,615,36,9,6]]
      :[[223,149,93,23,21],[66,401,67,56,39],[307,312,34,14,8],[446,327,33,17,8],[670,497,34,19,12],
        [552,531,38,19,11],[75,735,88,46,49],[145,764,106,28,40],[969,754,133,63,58],[845,765,82,26,16]];
    for(const g of [...edgeTrees,...trees])grove(...g);
    if(bath)valley();else motorway();
    for(const [x,y] of bath?[[33,322],[815,621],[558,790]]:[[44,477],[644,317],[230,784]]){
      mountain(x,y,.57);
    }
    for(const path of roads){
      stroke(path,'#825633',17);stroke(path,'#f4dfb0',14.2);
      stroke(path,'#d3b46a',8.2);stroke(path,'#f6dfaa',6.6);
      c.setLineDash([5,6]);stroke(path,'#7e4831',2.5);c.setLineDash([]);
    }
  }

  // Small ink plates. The origin of a plate sits above its place name.
  function base(w){
    oval(0,4,w*.62,9,'#896b3538',null);
    for(let i=0;i<13;i++){
      const x=rand(-w*.61,w*.52),y=rand(-7,7);
      line(x,y,x+rand(4,21),y+rand(-1,1),'#675335',rand(.6,1.7));
    }
  }
  function steam(x,y,s){
    at(x,y,s,0,()=>{
      for(let i=-1;i<=1;i++)at(i*12,Math.abs(i)*3,1,0,()=>{
        const p=new Path2D('M0 0 C-13 -15 12 -14 0 -34 C18 -18 -8 -15 0 0Z');
        stroke(p,'#f7e8c4',5);draw(p,brick,brick,1.1);
      });
    });
  }
  function chimney(x,y,h){
    at(x,y,1,0,()=>{
      draw('M-10 0L-6 -'+h+'H5L10 0Z','#b16340',ink,2);
      for(let j=-h+5;j<0;j+=6)line(-7,j,6,j,ink,.9);
      line(4,-h,7,0,'#542f1b',3);
      box(-8,-h-3,15,7,'#915032');
    });
  }
  function roof(x,y,w,color,high){
    at(x,y,1,0,()=>{
      const a=w/2;
      const p=new Path2D();p.moveTo(-a-8,1);p.quadraticCurveTo(-a+8,-5,-a+23,-high);
      p.lineTo(a-19,-high);p.quadraticCurveTo(a-5,-4,a+10,-2);
      p.bezierCurveTo(a-8,4,-a+18,6,-a-8,1);
      draw(p,color,ink,2.3);
      for(let i=-a;i<=a;i+=5){
        const x=i*(1-40/w),y=3-3*(i/a)**2;
        line(x,-high+1,i,y,ink,1.35);line(x+1,-high+2,i+1,y-1,'#fee7ab9b',.75);
      }
      line(-a+16,-high-1,a-11,-high-1,ink,3.3);
      line(-a+18,-high-2,a-13,-high-2,cream,1);
      for(const z of [-1,1]){
        line((a-19)*z,-high,(a-12)*z,-high-5,ink,2);
        oval((a-12)*z,-high-5,1.7,1.7,ink);
      }
    });
  }
  function house(type,w,h,color){
    const a=w/2,shop=['mart','drinks','shop','desk','karaoke'].includes(type);
    const bathhouse=['facade','steam'].includes(type);
    base(w);
    if(bathhouse)chimney(a-17,-h,53);
    if(type==='facade'||type==='canteen')pine(-a-11,-1,1.6);
    draw('M'+a+' 0l19 -10v-'+(h-1)+'l-19 7Z','#a88b5e',ink,2);
    for(let i=3;i<h;i+=5)line(a,-i,a+18,-i-9,ink,1);
    box(-a,-h,w,h,'#e6c791',ink,2.4);
    box(-a,-h,w,10,'#79563a',ink,1);
    for(let x=-a+5;x<a-10;x+=13){
      box(x,-h+11,10,h-17,shop?'#3f4439':'#776850',ink,1.6);
      line(x+1,-h+13,x+1,-11,sand,1.1);
      line(x,-h*.43,x+10,-h*.43,cream,.89);
      if(shop)for(let n=-h+16;n<-8;n+=8){
        line(x,n,x+10,n,'#dbc189',1);line(x+5,n+1,x+4,n+4,'#f7d6a0',2);
      }
    }
    const d=type==='plaza'?20:12;
    box(-d,-h+6,d*2,h-6,ink,ink,2);
    for(const n of [-1,1]){
      box(n*d-1,-h+7,3,h-6,brick,ink,.8);
      box(n*(d/2)-3,-h+13,6,h-22,'#676852',null);
      line(n*(d/2)-3,-h+13,n*(d/2)+3,-h+13,cream,1);
    }
    box(-d-5,-1,2*d+10,4,'#d7c29c',ink);
    line(-d-7,5,d+7,5,ink,2);
    if(type==='plaza'||type==='canteen'||type==='washroom'){
      draw('M'+(-a-4)+' '+(-h)+'l20 -18h'+(w-8)+'l16 18Z',color,ink,2);
      for(let i=-a;i<a-10;i+=7)line(i,-h,i+15,-h-17,ink,.79);
      box(-a-4,-h-2,w+14,7,cream);
      if(type==='plaza'){
        draw('M-44 -41L0 -76 44 -41Z',brick,ink,2.3);
        draw('M-33 -44L0 -69 33 -44Z',cream,ink);
        oval(0,-54,7,7,cream,ink,1.9);line(0,-54,0,-59);line(0,-54,4,-52);
        for(const x of [-34,29])box(x,-41,6,43,cream);
      }
      if(type==='washroom'){
        box(-24,-h-10,48,17,sand);text('W. C.',0,-h-1,13,blue);
      }
    }else if(shop){
      const count=11,inc=(w+12)/count;
      box(-a+2,-h-16,w+1,16,cream,ink,2);
      for(let k=0;k<count;k++){
        const u=-a-6+k*inc,f=k%2?cream:color;
        draw('M'+u+' '+(-h+4)+'l5 -12h'+inc+'l-4 12Z',f,ink,1.1);
        box(u,-h+4,inc+.3,6,f,ink,.8);
      }
      if(type==='desk')text('票',0,-h-10,14,brick);
      if(type==='karaoke')text('♪ ♫',0,-h-10,16,brick);
      if(type==='drinks')for(let k=0;k<4;k++)box(a+10-k*7,-16,5,10,cream);
      if(type==='shop')for(let k=0;k<3;k++)box(-a-8,-12-k*9,18,10,'#ba8f57');
    }else{
      roof(2,-h,w+8,color,bathhouse?26:19);
      if(bathhouse){
        box(-15,-h+5,30,22,sand,ink,1.8);
        text('湯',0,-h+16,18,brick);
      }
    }
  }

  function spa(type){
    base(135);
    const herb=type==='herb',large=type==='pool';
    if(large){
      for(const x of [-52,51])box(x,-65,5,49,'#a47847');
      roof(0,-63,130,tile,23);
    }else{
      for(let i=0;i<3;i++)pine(-56+10*i,-19,1+rnd()*.5);
      if(herb)pine(50,-23,1.38);
    }
    const outer=draw('M-59 -20Q-63 -42 1 -42 T59 -20 L58 -11Q49 5 -1 5T-59 -11Z','#b48251',ink,2);
    hatch(outer,-71,-40,140,50,4,'#503a2b');
    oval(0,-21,60,19,'#e0c295',ink,2);
    oval(0,-20,53,14,'#74a497',ink,1.7);
    for(let i=0;i<16;i++){
      const y=rand(-10,10),x=rand(-37,27);
      line(x,y-19,x+rand(6,21),y-20,rnd()>.4?cream:blue,1.3);
    }
    if(type==='jets'){
      for(let i=-1;i<=1;i++){
        const x=i*29;oval(x,-17,12,4,null,cream,1.6);
        line(x,-17,x+3,-37,cream,3);line(x+2,-17,x+6,-36,blue,1);
      }
    }
    if(herb)for(let i=0;i<6;i++){
      const x=-46+i*9;oval(x,0,8,5,'#b6ad8a',ink,1.3,rnd()*.6);
    }
    steam(4,-30,large?.78:1.06);
  }
  function plate(type){
    switch(type){
      case 'jets':case 'pool':case 'herb':return spa(type);
      case 'facade':return house(type,121,45,tile);
      case 'steam':return house(type,108,37,'#a55037');
      case 'plaza':return house(type,154,43,'#566f67');
      case 'canteen':house(type,137,36,'#ad5338');steam(0,-61,.86);break;
      case 'washroom':return house(type,84,33,tile);
      case 'mart':return house(type,116,44,'#5d8378');
      case 'desk':case 'drinks':case 'shop':case 'karaoke':
        return house(type,type==='shop'?102:84,40,type==='karaoke'?tile:brick);
      case 'shoes':case 'changing':{
        base(120);const wide=type==='changing';
        draw('M48 0L63 -8V-64L48 -56Z','#745839',ink,2);
        draw('M-48 -56L-35 -64H63L48 -56Z','#ab8d60',ink,2);
        box(-48,-56,96,56,'#c49961',ink,2.5);
        for(let i=-46;i<=34;i+=16)for(let j=-54;j<-3;j+=wide?52:17){
          box(i,j,13,wide?51:15,rnd()<.15?'#665638':'#e0c18d');
          box(i+3,j+2,7,3,sand,ink,.8);
          oval(i+10,j+(wide?22:9),1,1,ink);
        }
        if(wide){box(-63,-12,66,5,'#c68e57');line(-59,-7,-59,6,ink,3);line(-3,-7,-3,6,ink,3);}
        break;
      }
      case 'scrub':case 'shower':
        base(111);
        box(-49,-57,96,49,'#d6d1a6',ink,2);
        for(let i=-39;i<47;i+=10)line(i,-57,i,-8,'#496958',.8);
        for(let j=-48;j<-8;j+=10)line(-49,j,47,j,'#496958',.8);
        for(const x of type==='scrub'?[-35]:[-32,0,32])at(x,0,1,0,()=>{
          draw('M-4 -17V-58 Q-3 -69 9 -59',null,ink,2.8);
          draw('M2 -54Q6 -64 15 -54Z',tile,ink);
          for(let i=0;i<=4;i++)line(6+i,-51,2+i*3,-28,blue,1.2);
          box(-11,-14,21,14,'#c08451');oval(0,-14,11,3,sand);
        });
        if(type==='scrub'){
          for(const x of [-25,48])line(x,-22,x,5,ink,3);
          draw('M-31 -22L-19 -33H64L51 -22V-13H-31Z','#be8759',ink,2);
          line(-31,-22,51,-22,ink,1.8);oval(37,-30,14,5,sand);
        }
        break;
      case 'groceries':
        base(148);
        for(const x of [-65,-26,15,54]){
          box(x,-40,4,40,'#99623c');box(x+4,-41,37,5,cream);
        }
        draw('M-77 -36L-57 -54H81L64 -36Z',tile,ink,2);
        for(let i=-74;i<64;i+=6)line(i,-36,i+18,-54,cream,.9);
        for(const x of [-44,-4,36]){
          oval(x,-16,13,4,cream);line(x,-13,x,0,ink,2.5);line(x-6,0,x+6,0);
        }
        break;
      case 'parking':
        base(217);
        draw('M-128 2L-98 -79H110L135 1Z','#bca876',ink,2.4);
        for(let i=-100;i<=109;i+=26)line(i,-77,i-17,-1,sand,2);
        for(const [i,t] of [[-93,tile],[-65,cream],[11,brick],[64,ink],[89,cream]])car(i,-40,1.31,-1.34,t);
        box(-124,-104,30,31,blue,ink,2);
        text('P',-109,-87,26,sand);line(-110,-72,-110,-47,ink,3.4);
        break;
    }
  }
  function compass(){
    at(900,108,.89,0,()=>{
      oval(0,0,68,68,'#efdcafed',ink,1.9);oval(0,0,63,63,null,ink,1);
      for(let i=0;i<48;i++)at(0,0,1,i*pi/24,()=>line(0,-62,0,i%3?-59:-55,ink,i%3?.7:1.8));
      oval(0,0,37,37,null,brick,1.5);
      for(let i=0;i<8;i++)at(0,0,i%2?.6:1,i*pi/4,()=>{
        const col=i===0?brick:ink;
        draw('M0 -54L9 -9 0 0 -9 -9Z',cream,col,1.6);
        draw('M0 -54L0 0 -9 -9Z',col,col);
      });
      oval(0,0,5,5,sand,ink,1.4);oval(0,0,2,2,ink);
      text('北',0,-83,25,ink,3);text('西',-81,0,16,ink,3);text('東',81,0,16,ink,3);text('南',0,81,16,ink,3);
    });
  }
  function cartouche(){
    at(44,42,1,0,()=>{
      const w=bath?308:359;
      const p=new Path2D('M15 0H'+(w-15)+'q0 15 15 15v56q-15 0 -15 15H15Q15 71 0 71V15Q15 15 15 0Z');
      at(4,4,1,0,()=>fill(p,'#5f411aa6'));
      draw(p,'#f4e3b8',ink,2.9);
      at(5,5,1,0,()=>{c.scale((w-10)/w,76/86);stroke(p,ink,1.2);});
      for(const x of [18,w-18])for(const y of [17,69])oval(x,y,2.1,2.1,brick,brick,1.4);
      text(title,(w-33)/2,44,bath?41:37,ink,0,0,true);
      at(w-47,13,1,.035,()=>{
        box(0,0,26,60,brick,brick,2);box(1.7,1.7,22.6,56.6,null,sand,1.2);
        [...'案內圖'].forEach((ch,i)=>text(ch,13,13+i*17,17,sand));
      });
    });
  }
  function neatline(){
    box(14,14,972,804,null,ink,3);
    box(18,18,964,796,null,ink,1);
    box(25,25,950,782,null,ink,1.8);
    for(const y of [19,808])for(let x=25;x<970;x+=19){
      if((x-25)%38===0)box(x,y,19,5,ink,null);
      line(x,y,x,y+5,ink,.9);
    }
    for(const x of [19,976])for(let y=25;y<806;y+=19){
      if((y-25)%38===0)box(x,y,5,19,ink,null);
      line(x,y,x+5,y,ink,.9);
    }
    for(const x of [21,979])for(const y of [21,811]){
      oval(x,y,6,6,sand,ink,1.8);oval(x,y,3,3,brick,null);
    }
  }
  function age(){
    for(let i=0;i<95;i++)wash(rnd()*W,rnd()*H,rand(14,101),rand(12,93),rnd()<.48?'#8850281a':'#fff3bb46');
    for(let i=0;i<3200;i++){
      const x=rnd()*W,y=rnd()*H;
      line(x,y,x+rand(-3,4),y+rand(-1.6,2),rnd()<.7?'#5b3b1e44':'#fff7cf77',rand(.3,1.3));
    }
    for(let k=0;k<45;k++){
      const x=rnd()*W,y=rnd()*H,r=rand(.3,3.9);
      wash(x,y,r*4,r*4,'#88491665');
      oval(x,y,r,r*.83,'#71380627',null);
    }
    // Light on the ridge, shadow on the reverse. The fibre texture and
    // crease are baked once, so scrolling does not animate the paper grain.
    function fold(x,length){
      const grad=c.createLinearGradient(x-23,0,x+23,0);
      for(const [p,color] of [[0,'#7f552300'],[.4,'#74461d38'],[.47,'#69482252'],[.5,'#ffebc194'],[.56,'#fff5d66a'],[1,'#fff6bf00']])grad.addColorStop(p,color);
      box(x-23,0,46,length,grad,null);
      for(let y=0;y<length;y+=3){
        const i=x+rand(-1.3,1.3),w=rand(.15,2);
        line(i,y,i+rand(-1,1),y+rand(1,12),'#fff7de9e',w);
        line(i-2,y,i-1,y+rand(2,10),'#4f311654',.6);
      }
    }
    fold(335,H);fold(669,H);at(W,0,1,pi/2,()=>fold(414,W));
    const pix=c.getImageData(0,0,W*S,H*S),a=pix.data;
    const fade=Float32Array.from({length:W*S},(_,i)=>Math.exp(-i/35));
    for(let y=0,k=0;y<H*S;y++)for(let x=0;x<W*S;x++,k+=4){
      const margin=Math.min(x,y,W*S-1-x,H*S-1-y);
      const wear=fade[margin]*(33+47*rnd());
      const grain=(rnd()+rnd()+rnd()-1.5)*19;
      a[k]+=grain-wear*.79;a[k+1]+=grain-wear;a[k+2]+=grain-wear*.97;
    }
    c.putImageData(pix,0,0);
  }

  box(0,0,W,H,'#eddaac',null);
  c.save();c.beginPath();c.rect(25,25,950,782);c.clip();
  roadsAndRidges();
  for(const {type,x,y,size} of places){
    wash(x,y-39,113*size,93*size,'#f8e4bade');
    at(x,y-30,size,0,()=>plate(type));
    wash(x,y,98*size,26,'#f7e6b9f9');
  }
  compass();cartouche();c.restore();
  neatline();age();
};
