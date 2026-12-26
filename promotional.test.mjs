import test from 'node:test';
import assert from 'node:assert/strict';
import {promotional} from './promotional.mjs';
import {completeReleases} from './regional.mjs';
import {guides} from './comparables.mjs';
import {calibrate} from './calibration.mjs';
import {canonicalIssue} from './issues.mjs';
import {listedId,printId,qualifiedId,collectible} from './valuation.mjs';

const npr='Normal Parallel Rare',ur='Ultra Rare',sc='Secret Rare';
const row=(name,code,g,id)=>[name,g,1,code,{id}];
const p=(name,...rows)=>({market:'TCG',name,rows});
const single=(idProduct,idExpansion,name)=>({idProduct,idExpansion,name,idCategory:5});
const sale=(idProduct,avg30,low)=>({idProduct,avg30,low,idCategory:5});

test('collaboration requires exact checklist, serial, region, manufacturer SKU, finish, passcode and subject',()=>{
 const name='Crocodile',code='CRC1-EN001',id=77699839;
 const card={id,name,card_sets:[{set_code:code,set_rarity:npr}]};
 const x=single(909790,1365,name),v=sale(x.idProduct,113.33);
 const csv={id:717402,code,label:'Crocodile (Crocs Exclusive)',group:'Miscellaneous Promotional Cards',
  rarity:'Parallel Rare',prices:[['Limited',122.53]]};
 const k=printId('TCG',id,code,npr);
 const run=(c=[card],eu=[x],g=[v],us=[csv],products=[])=>{
  const prices={},refs={};promotional(c,products,eu,g,us,prices,refs);
  return {prices,refs,q:prices[k]};
 };
 const ok=run();
 assert.deepEqual(ok.q,[122.53,113.33]);
 assert.equal(ok.refs['q|'+k],'CSV:717402+CM:909790');
 assert.deepEqual(ok.prices[k+'|edition:limited'],[122.53,null]);
 assert.equal(run([{...card,id:1}]).q,undefined);
 assert.equal(run([{...card,card_sets:[]}]).q,undefined);
 assert.equal(run(undefined,undefined,undefined,undefined,[p('Crocs',row('Other',code,npr,id))]).q,undefined);
 for(const diff of [{group:'Reissue'},{code:'CRC1-JP001'},{id:1},{label:name},{rarity:'Common'},{prices:[['1st',350]]}]){
  assert.deepEqual(run(undefined,undefined,undefined,[{...csv,...diff}]).q,[null,113.33]);
 }
 for(const diff of [{name:'Different'},{idCategory:6},{idProduct:909789},{idExpansion:99}]){
  assert.deepEqual(run(undefined,[{...x,...diff}]).q,[122.53,null]);
 }
 assert.deepEqual(run(undefined,[x,x]).q,[122.53,null]);
 assert.deepEqual(run(undefined,undefined,[v,v]).q,[122.53,null]);
 assert.equal(run(undefined,[],[],[csv,csv]).q,undefined);
});

test('an edition-specific CM sale takes precedence over an old provisional set price',()=>{
 const name='Blue-Eyes White Dragon',code='JMP-EN001',id=89631139;
 const cards=[{name,id,card_sets:[{set_code:code,set_rarity:ur,set_price:260}]}];
 const k=printId('TCG',id,code,ur),prices={[k]:[260,null]},refs={['q|'+k]:'YGO'};
 const singles=[single(651767,1066,name)],guide=[sale(651767,39.63)];
 promotional(cards,[],singles,guide,[],prices,refs);
 const result=calibrate({prices,refs,hints:{}},cards,[],singles,guide,{USD:1.04});
 assert.deepEqual(result.prices[k],[null,39.63]);
 assert.equal(result.refs['q|'+k],'CM:651767');
 assert.equal(result.prices[printId('TCG',id,'JMP-001',ur)],undefined);
});

test('a token without passcode requires its own series and exact name',()=>{
 const name='NEYMAR JR',code='EFC1-ENTKN',set='eFootball collaboration cards';
 const key=listedId(code,npr,set,name);
 const get=title=>{
  const prices={};promotional([],[p(title,row(name,code,npr,null))],[single(851659,1365,name)],[sale(851659,6.42)],[],prices,{});
  return prices;
 };
 assert.deepEqual(get(set),{[key]:[null,6.42]});
 assert.deepEqual(get('Other'),{});
});

test('one aberrant toy insert guide is withheld until a consistent sale replaces it',()=>{
 const name='Elemental HERO Sparkman',code='MF03-EN004',id=20721928,k=printId('TCG',id,code,npr);
 function quote(price){
  const prices={};
  promotional([{id,name}],[p('Mattel Action Figure promotional cards: Series 3',row(name,code,npr,id))],
   [single(103214,1102,name)],[sale(103214,price,500)],[],prices,{});
  return prices[k];
 }
 assert(!quote(.2));assert(!quote(null));
 assert.deepEqual(quote(340),[null,340]);
});

test('complete card lists are necessary for regional magazines and toys',()=>{
 const m='Banzai!',a='Blue-Eyes White Dragon',b='Red-Eyes Black Dragon';
 const r=row(a,'BNZ-G001',ur,89631139),s=row(b,'BNZ-DE002',ur,74677427);
 const eu=[single(102212,1090,a),single(105319,1090,b)];
 const get=(entries,items=eu)=>completeReleases([],[p(m,...entries)],items,[sale(102212,12),sale(105319,3)]).direct;
 assert.equal(get([r,s]).size,2);
 assert.equal(get([r]).size,0);
 assert.equal(get([r,s],eu.slice(1)).size,0);
 assert.equal(get([r,row(a,'BNZ-DE002',ur,74677427)]).size,0);
});

test('YCS stamp never resolves an unspecified circuit, and SR text in a sales title does not redefine the grade',()=>{
 const k=printId('TCG',89631139,'25YC-ENP01','Rare'),n='Blue-Eyes White Dragon';
 const expected=qualifiedId(k,'Yu-Gi-Oh! Championship Series 2025 Prize Cards',n);
 assert.equal(qualifiedId(k,'YCS 2025–2026 — Top 16 — Effect Veiler',n),expected);
 assert.notEqual(qualifiedId(k,'YCS / WCQ 2025–2026 — Day 2 Promo Card Pack',n),expected);
 const t='Jupiter the Power Patron of Destruction',x={id:654634,code:'DOOD-ENSP1',group:'Doom of Dimensions',rarity:sc,label:t+' (SR) (DOOD-ENSP1)'};
 assert.equal(canonicalIssue(x).label,t);
 assert.notEqual(canonicalIssue({...x,id:123}).label,t);
});

test('historical bonus wrappers do not rewrite ordinary game premiums or the opposite region',()=>{
 const model={guides:guides(),usd:1.1,jpy:170};
 const deck='Starter Deck 2018 (first print)';
 const lookup=(set,code,g,name)=>collectible(model,'OCG',code,g,set,name);
 const first=lookup(deck,'SCB1-JPP01',ur,'Blue-Eyes White Dragon');
 const game=lookup('Other','SCB1-JPP01',ur,'Blue-Eyes White Dragon');
 assert.equal(first.source,'hidden');assert(first.eur>game.eur);
 assert.equal(lookup(deck,'',sc,'Blue-Eyes White Dragon').source,'hidden');
 assert(!lookup('Other','',sc,'Blue-Eyes White Dragon'));
 assert(!lookup('Make-A-Wish Foundation','TYL-EN001',ur,'Tyler the Great Warrior'));
 const tyler=collectible(model,'TCG','TYL-EN001',ur,'Make-A-Wish Foundation','Tyler the Great Warrior');
 assert.equal(tyler.kind,'estimate');assert.equal(tyler.eur,311211/1.1);
});
