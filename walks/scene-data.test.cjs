const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {apply,validate,rooms}=require('./scene-data.cjs');
const story=fs.readFileSync(path.join(__dirname,'story/rest-stop.twee'),'utf8');
const edit=set=>apply(story,{},[{room:'주차장',set}]);
test('the original map is preserved and scene changes are reversible',()=>{
  assert.equal(rooms(story).length,8);
  const data=edit({banner:'사라진 표',turn:-45,rain:false});
  const next=apply(story,data,[{room:'주차장',set:{banner:null}}]);
  assert.deepEqual(next,{'주차장':{turn:-45,rain:false}});
  assert.ok(data['주차장'].banner);
});
test('no scripts, raw links, control codes, contacts, unknown keys or exits',()=>{
  for(const banner of ['<script>','https://x.dev','hello\nworld','010 1234 5678','@everyone','javascript:alert(1)','유효'.repeat(40)])assert.throws(()=>edit({banner}));
  for(const set of [{file:'x'},{tint:42},{turn:'19'},{mist:1},{rain:1},{choices:[{label:'go',to:'매표소'}]},JSON.parse('{"__proto__":{}}')])assert.throws(()=>edit(set));
  assert.throws(()=>validate({'장소':{}},rooms(story)));
});
test('all required items must be attainable, including transitive dependencies',()=>{
  const a={label:'꺼낸다',give:'병'},b={label:'병을 연다',need:'병',give:'쪽지'},c={label:'읽는다',need:'쪽지',result:'달'};
  assert.ok(edit({choices:[c,b,a]}));
  assert.throws(()=>edit({choices:[b,c]}),/missing-item/);
  assert.throws(()=>edit({choices:[{...a,need:'쪽지'},b,c]}),/item-cycle/);
});
