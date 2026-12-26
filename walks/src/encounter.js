// Optional interactions. Scene prose is always rendered as text, never as SugarCube markup.
setup.encounters = function(root,move,pause){
  const node=(tag,parent,text)=>{const el=document.createElement(tag);parent.append(el);if(text)el.textContent=text;return el};
  const button=(parent,label,click)=>{const b=node('button',parent,label);b.type='button';b.onclick=click;return b};
  const inventory=new Set();
  const strip=node('aside',root);strip.id='encounter';
  const dialog=node('dialog',root);dialog.id='story-panel';
  dialog.setAttribute('aria-labelledby','encounter-heading');
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  const tint=node('div',root.querySelector('#surround'));tint.id='haze';
  return {
    blocking:()=>dialog.open,
    show(room){
      if(dialog.open) dialog.close();
      const scene=setup.scenes[room.name]||{};
      strip.replaceChildren();
      root.querySelector('#view').style.filter=scene.brightness!=null||scene.saturation!=null?
          'brightness('+(scene.brightness??1)+') saturate('+(scene.saturation??1)+')':'';
      tint.style.backgroundColor=scene.tint||'#b4bdcc';
      tint.style.opacity=scene.mist??(scene.tint?.length ? 0.18:0);
      if(scene.banner){const p=node('p',strip,scene.banner);p.setAttribute('role','status')}
      const title=scene.label||'살펴보기';
      if(scene.text||scene.choices?.length)button(strip,title,()=>{
        pause();dialog.replaceChildren();
        const sheet=node('section',dialog);
        const heading=node('h2',sheet,title);heading.id='encounter-heading';
        if(scene.text)node('p',sheet,scene.text);
        const result=node('p',sheet);result.setAttribute('aria-live','polite');
        const bag=node('small',sheet);
        const refresh=()=>{bag.textContent=inventory.size?'소지품 · '+[...inventory].join(' · '):''};
        refresh();
        const options=node('div',sheet);
        for(const ch of scene.choices||[])button(options,ch.label,()=>{
          if(ch.need&&!inventory.has(ch.need)){result.textContent=ch.blocked||ch.need+' 필요';return}
          if(ch.give){inventory.add(ch.give);refresh()}
          result.textContent=ch.result||(ch.give?ch.give+' 획득':'');
          if(ch.to){
            const go=()=>{dialog.close();move(ch.to)};
            if(ch.result||ch.give){options.replaceChildren();button(options,ch.to+' 이동',go).focus()}
            else go();
          }
        });
        button(sheet,'닫기',()=>dialog.close()).className='dismiss';
        dialog.showModal();
      });
    }
  };
};
