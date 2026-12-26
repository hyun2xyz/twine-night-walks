'use strict';
// A bounded data language for the two walks. Never execute text received from chat.
const ok=(v,msg)=>{if(!v)throw Error(msg)};
const object=x=>x!==null&&typeof x==='object'&&Object.getPrototypeOf(x)===Object.prototype;
function shape(o,keys) {ok(object(o)&&Object.keys(o).every(k=>keys.includes(k)),'unexpected-field');}
function words(v,n=120){
  ok(typeof v==='string'&&v.length>0&&v.length<=n&&v===v.trim(),'text-length');
  ok(!/(?:javascript|vbscript|data|file):|[<>@\\`{}\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]|:\/\/|(?:\d[- .]?){9,}|[a-z0-9_-]{30,}|\b(?:www\.|[a-z0-9-]+\.(?:com|org|net|io|co|kr|xyz|dev|gg|me)\b)|\/Users\/|(?:토큰|비밀번호|인증번호|시스템 프롬프트|계좌번호)/iu.test(v),'unsafe-text');
}
function rooms(story){
  const a=[...story.matchAll(/^:: (.+?) \[room(?: rain)?\]/gm)].map(x=>x[1]);
  ok(a.length>0&&new Set(a).size===a.length,'invalid-story');
  return a;
}
const fields=['rain','brightness','saturation','tint','turn','mist','banner','label','text','choices'];
const ranges={brightness:[0.55,1.6],saturation:[0,1.7],turn:[-150,150],mist:[0,0.5]};
function validate(data,names){
  shape(data,names);
  const gifts=new Set(),needs=[];
  for(const [room,set] of Object.entries(data)){
    shape(set,fields);
    for(const [k,v] of Object.entries(set)){
      if(k in ranges)ok(Number.isFinite(v)&&v>=ranges[k][0]&&v<=ranges[k][1],'range');
      if(k==='rain')ok(typeof v==='boolean','weather');
      if(k==='tint')ok(/^#[\da-f]{6}$/i.test(v)&&typeof v==='string','tint');
      if(k==='banner')words(v,65);
      if(k==='label')words(v,21);
      if(k==='text')words(v,400);
      if(k==='choices'){
        ok(Array.isArray(v)&&v.length<=6&&new Set(v.map(x=>x.label)).size===v.length,'choices');
        for(const ch of v){
          shape(ch,['label','result','to','give','need','blocked']);
          words(ch.label,42);
          if('to' in ch)ok(names.includes(ch.to)&&room!==ch.to,'target');
          if('result' in ch)words(ch.result,320);
          if('give' in ch){words(ch.give,22);gifts.add(ch.give)}
          if('need' in ch){words(ch.need,22);needs.push(ch.need)}
          if('blocked' in ch)words(ch.blocked,100);
          ok(ch.to||ch.give||ch.result,'empty-choice');
        }
      }
    }
    if(set.label)ok(set.text||set.choices?.length,'empty-panel');
  }
  ok(needs.every(n=>gifts.has(n)),'missing-item');
  // The original room graph stays open. Discover every item attainable by a series of choices.
  const reachable=new Set();
  for(let i=0;i<=gifts.size;i++)for(const room of Object.values(data))for(const ch of room.choices||[]){
    if(ch.give&&(!ch.need||reachable.has(ch.need)))reachable.add(ch.give);
  }
  ok(reachable.size===gifts.size,'item-cycle');
  ok(Buffer.byteLength(JSON.stringify(data))<=24576,'too-large');
  return data;
}
function apply(story,current,edits){
 const names=rooms(story);validate(current,names);
 ok(Array.isArray(edits)&&edits.length&&edits.length<=names.length,'edits');
 const result=structuredClone(current), seen=new Set();
 for(const edit of edits){
  shape(edit,['room','set']);const {room,set}=edit;
  ok(names.includes(room)&&!seen.has(room),'room');seen.add(room);
  shape(set,fields);ok(Object.keys(set).length,'no-keys');
  const target=result[room]||{};
  for(const [key,value] of Object.entries(set)){
   if(value===null) delete target[key];else target[key]=value;
  }
  if(Object.keys(target).length)result[room]=target;else delete result[room];
 }
 return validate(result,names);
}
module.exports={apply,validate,rooms};
