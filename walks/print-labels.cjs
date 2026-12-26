// Run only when the passage names change. A single sheet of printed words
// keeps the original typeface on phones without packaging the font file.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const font=process.env.MAP_FONT || path.join(os.homedir(),'Library/Fonts/SM3견출명조-Regular.otf');
const names=['sauna','rest-stop'].flatMap(id=>{
  const source=fs.readFileSync(path.join(__dirname,'story',id+'.twee'),'utf8');
  return Array.from(source.matchAll(/^:: (.+?) \[room\b/gm),m=>m[1]);
});
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({offline:true});
    const {labels,image}=await page.evaluate(async({names,bytes})=>{
      const face=new FontFace('MapPrint',Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)));
      document.fonts.add(await face.load());
      const sheet=document.createElement('canvas'),scale=96,row=128;
      sheet.width=640;sheet.height=row*names.length;
      const c=sheet.getContext('2d'),labels={};
      c.font=scale+'px MapPrint';c.letterSpacing='-2px';c.fillStyle='#140e08';
      names.forEach((name,i)=>{
        const m=c.measureText(name),w=Math.ceil(m.actualBoundingBoxRight+m.actualBoundingBoxLeft)+6;
        const h=Math.ceil(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)+6;
        if(h>row||w>sheet.width)throw Error('Label too large: '+name);
        c.fillText(name,3+m.actualBoundingBoxLeft,i*row+3+m.actualBoundingBoxAscent);
        labels[name]=[0,i*row,w,h];
      });
      return {labels,image:sheet.toDataURL('image/webp',.96)};
    },{names,bytes:fs.readFileSync(font).toString('base64')});
    fs.writeFileSync(path.join(__dirname,'art/map-labels.webp'),Buffer.from(image.split(',')[1],'base64'));
    fs.writeFileSync(path.join(__dirname,'art/map-labels.json'),JSON.stringify(labels,null,1)+'\n');
    console.log('Printed',Object.keys(labels).length,'names using',path.basename(font));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
