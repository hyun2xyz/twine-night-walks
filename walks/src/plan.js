// Label positions and connections come from the actual passages. The paper
// artwork is static, the ink ring, hit areas and keyboard targets stay live.
setup.floorPlan=function(root,site,rooms,move) {
  'use strict';
  const bath=site==='bath',w=1000,h=832;
  const places=[],roads=[],labels=[],seen=new Set();
  const sizeFor={pool:1.27,facade:1.1,plaza:1.11,jets:.91,herb:.88,steam:1.03,shoes:.96,canteen:1.07};
  for(const room of rooms.values()){
    const {name,x,row:y,photos:[type]}=room;
    const size=sizeFor[type]||1;
    places.push({name,x,y,type,size});
    for(const {to} of room.links){
      const id=[name,to].sort().join('|');
      if(seen.has(id))continue;
      seen.add(id);
      const target=rooms.get(to),u=target.x,v=target.row;
      const dx=u-x,dy=v-y;
      const turn=[.076,-.13,.12,-.08,.14][roads.length%5];
      const path=new Path2D();
      path.moveTo(x,y-49);
      path.bezierCurveTo(x+dx*.35-dy*turn,y-49+dy*.31+dx*turn,
        u-dx*.36+dy*turn,v-49-dy*.28-dx*turn,u,v-49);
      roads.push(path);
    }
  }
  const page=document.createElement('canvas');
  page.id='atlas';page.setAttribute('aria-hidden','true');root.append(page);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('preserveAspectRatio','none');
  svg.id='drawing';svg.setAttribute('aria-hidden','true');
  svg.innerHTML=places.map(({x,y,size,type})=>{
    const rx=type==='parking'?127:type==='plaza'?98:78*size;
    return '<g class="zone" transform="translate('+x+' '+(y-59)+')"><ellipse class="tint" rx="'+rx+'" ry="58"/></g>';
  }).join('')+'<g id="pin"><path d="M48 -22 C-12 -35 -88 -24 -89 2 S-15 35 47 22 S105 -17 55 -23 Q-4 -37 -66 -18"/>'+
    '<path d="M65 -15C20 -36 -93 -20 -85 6S43 35 78 11Q103 -9 51 -19"/></g>';
  root.append(svg);
  const pin=svg.querySelector('#pin'),zones=svg.querySelectorAll('.zone');
  for(const [i,{name,x,y}] of places.entries()){
    const button=document.createElement('button'),zone=zones[i];
    button.className='station';button.style.left=x/w*100+'%';button.style.top=y/h*100+'%';
    button.textContent=name;button.onclick=()=>move(name);zone.dataset.place=name;
    root.append(button);
    for(const el of [button,zone]){
      el.onpointerenter=()=>button.classList.add('pointed');
      el.onpointerleave=()=>button.classList.remove('pointed');
    }
    zone.onclick=button.onclick;labels.push(button);
  }
  let printed=false;
  function ring(){
    const i=labels.findIndex(b=>b.hasAttribute('aria-current'));
    if(i<0||!root.clientWidth)return;
    const {x,y}=places[i],scale=w/root.clientWidth;
    const textW=labels[i].getBoundingClientRect().width*scale;
    const textH=parseFloat(getComputedStyle(labels[i]).fontSize)*scale;
    pin.setAttribute('transform','translate('+x+' '+y+') rotate(-4) scale('+Math.max(.66,(textW+30)/173)+' '+Math.max(.96,textH/28)+')');
  }
  new ResizeObserver(ring).observe(root);
  return { labels,
    print(){
      if(!printed){
        setup.printAtlas(page,bath,places,roads,document.getElementById('title').textContent);
        printed=true;
      }
      ring();
    },
    show(name){
      labels.forEach((btn,i)=>{
        btn.classList.remove('pointed');
        if(places[i].name===name)btn.setAttribute('aria-current','location');
        else btn.removeAttribute('aria-current');
      });
      document.getElementById('location').textContent=name;
    }
  };
};
