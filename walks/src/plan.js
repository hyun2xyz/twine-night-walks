// The diagram and the keyboard/touch targets use the same passage coordinates.
// Reprint when turning the sheet, keeping the ink fixed during a pan or zoom.
setup.floorPlan=function(root,site,rooms,move) {
  'use strict';
  const w=1000,rows=832,labels=[],seen=new Set(),roads=[],places=[];
  const tilt=[-2,1.6,-1.5,1.2,-2.2,-1,1.8,-1.2,2.3,-1.7,.8];
  for(const {name,x,row,photos:[type],links} of rooms.values()){
    places.push({name,x,row,type,tilt:tilt[places.length%tilt.length]});
    for(const {to} of links){
      const id=[name,to].sort().join('|');
      if(seen.has(id))continue;
      seen.add(id);
      roads.push([rooms.get(name),rooms.get(to)]);
    }
  }
  const page=document.createElement('canvas');
  page.id='atlas';page.setAttribute('aria-hidden','true');root.append(page);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('preserveAspectRatio','none');svg.id='drawing';svg.setAttribute('aria-hidden','true');
  svg.innerHTML=places.map(()=>'<g class="zone"><ellipse class="tint"/></g>').join('')+
    '<g id="pin"><path d="M48 -22 C-12 -35 -88 -24 -89 2 S-15 35 47 22 S105 -17 55 -23 Q-4 -37 -66 -18"/>'+
    '<path d="M65 -15C20 -36 -93 -20 -85 6S43 35 78 11Q103 -9 51 -19"/></g>';
  root.append(svg);
  const pin=svg.querySelector('#pin'),zones=svg.querySelectorAll('.zone');
  for(const [i,{name,x,row,tilt}] of places.entries()){
    const button=document.createElement('button'),zone=zones[i];
    button.className='station';button.style.left=x/w*100+'%';button.style.top=row/rows*100+'%';
    button.style.setProperty('--tilt',tilt+'deg');
    button.textContent=name;button.onclick=()=>move(name);zone.dataset.place=name;
    root.append(button);
    for(const el of [button,zone]){
      el.onpointerenter=()=>button.classList.add('pointed');
      el.onpointerleave=()=>button.classList.remove('pointed');
    }
    zone.onclick=button.onclick;labels.push(button);
  }
  const paper=new Image(),words=new Image();
  let printed='',loaded=false,here=0;
  paper.src=setup.atlas.paper;words.src=setup.atlas.words;
  Promise.allSettled([paper.decode(),words.decode()]).then(()=>{loaded=true;print()});
  function print(){
    if(!root.clientWidth||!loaded)return;
    const height=Number(getComputedStyle(root).getPropertyValue('--sheet-height'));
    const portrait=height>1000,small=root.parentElement.clientWidth<560;
    const key=height+'-'+small;
    if(printed!==key){
      const fontSize=small?39:31;
      const rise=portrait?76:58;
      svg.setAttribute('viewBox','0 0 '+w+' '+height);
      for(const [i,p] of places.entries()){
        p.y=p.row*height/rows;
        p.symbolY=p.y-rise;
        p.word=words.naturalWidth&&setup.atlas.labels[p.name];
        p.w=p.word?p.word[2]*fontSize/96:p.name.length*fontSize;
        p.h=p.word?p.word[3]*fontSize/96:fontSize;
        labels[i].style.width=(p.w+10)/10+'%';
        labels[i].classList.toggle('printed',!!p.word);
        const ellipse=zones[i].firstChild;
        ellipse.setAttribute('cx',p.x);
        ellipse.setAttribute('cy',p.symbolY);
        ellipse.setAttribute('rx',Math.max(p.w/2+10,p.type==='parking'?95:66));
        ellipse.setAttribute('ry',rise*.98);
      }
      setup.printAtlas(page,site==='bath',places,roads,paper,words,height,rise,small);
      printed=key;
    }
    const p=places[here];
    pin.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+(p.tilt-3)+') scale('+((p.w+34)/172)+' '+((p.h+19)/54)+')');
  }
  new ResizeObserver(print).observe(root);
  return {labels,print,
    show(name){
      labels.forEach((btn,i)=>{
        btn.classList.remove('pointed');
        if(places[i].name===name){here=i;btn.setAttribute('aria-current','location')}
        else btn.removeAttribute('aria-current');
      });
    }
  };
};
