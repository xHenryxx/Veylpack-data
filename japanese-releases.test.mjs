// GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {regionalSeals,lateSubjects} from './japanese-releases.mjs';
import {guideKey,unitId,localUnit,regionalPack,sealedGuide} from './valuation.mjs';
import {guides} from './comparables.mjs';
import {valueProducts} from './composition.mjs';

test('verify the union of a multi-deck release before admitting a Japanese expansion',()=>{
 const make=(name,prefix,sub)=>({market:'OCG',region:'jp',name,rows:sub.map((x,i)=>[x,'Common',1,prefix+'0'+i])});
 const p=[make('Tactical-Try Deck: Rescue-ACE','TT02-JPA',['A','B']),
  make('Tactical-Try Deck: Exosister','TT02-JPB',['B','C'])];
 const sealed=p.map((x,i)=>({name:x.name,idExpansion:6156,idProduct:827065+i}));
 const singles=['A','B','B','C'].map(name=>({name,idExpansion:6156}));
 function check(products,items=sealed,cards=singles){
  const found=new Map();regionalSeals(found,products,items,cards);return found.size;
 }
 assert.equal(check(p),2);
 assert.equal(check(p.slice(0,1)),0);
 assert.equal(check([p[0],{...p[1],region:'ae'}]),0);
 assert.equal(check(p,sealed,singles.slice(0,-1)),0);
 assert.equal(check(p,sealed.concat(sealed)),0);
 assert.equal(check(p,[sealed[0],{...sealed[1],idProduct:99}]),0);
 assert.equal(check([{...p[0],rows:[['A','Common',1,'TT02-KRA01']]},p[1]]),0);
 assert.equal(unitId('OCG',p[1].name,'bundle'),unitId('OCG',p[1].name,'deck'));
 assert.notEqual(unitId('TCG',p[0].name,'bundle'),unitId('OCG',p[0].name,'deck'));
});
test('a later guide retains the number of unpriced finishes, rejects drift and never infers order',()=>{
 const box={name:"30th Anniversary Demon's Pack Booster",idExpansion:6622,idProduct:893959};
 const rows=['A','A','B'].map((name,i)=>({name,idExpansion:6622,idProduct:10+i}));
 function run(a,unit=box){
  const prices=new Map();
  lateSubjects(regionalSeals(new Map(),[],[unit],a),new Map([[10,9],[12,7]]),(k,v)=>prices.set(k,v));return prices;
 }
 assert.deepEqual(run(rows),run(rows.toReversed()));
 assert.deepEqual(run(rows).get(guideKey(6622,'A',2,0)),[null,9]);
 assert.deepEqual(run(rows).get(guideKey(6622,'B',1,0)),[null,7]);
 assert(!run(rows).has(guideKey(6622,'A',1,0)));
 assert.equal(run(rows.slice(0,2)).size,0);
 assert.equal(run(rows,{...box,name:'Other Booster'}).size,0);
 assert.equal(run([rows[0],rows[0],rows[2]]).size,0);
});
test('Asian-English, Korean and Japanese commercial units are isolated even with a shared name',()=>{
 const n="Pharaoh's Servant",mk=code=>[['A','Rare',1,code]];
 assert.equal(regionalPack(n,mk('PSV-000')),'ae');
 assert.equal(regionalPack(n,mk('PSV-K000')),'kr');
 assert.equal(regionalPack(n,mk('PS-00')),'');
 assert.equal(localUnit('OCG',n+' (Japanese)','pack',''),"ocg|pharaoh's servant|pack");
 const key=localUnit('OCG',n,'pack','ae'),j=unitId('OCG',n,'pack');
 assert.notEqual(key,j);
 const a={ref:'one',market:'OCG',name:n,region:'ae',rows:mk('PSV-000')},model={guides:guides(),usd:1.2,jpy:180,year:2026,beta:{base:0}};
 const run=units=>{const out={};valueProducts({prices:{},units},[a],model,{},out);return out['p|one']};
 assert(run({[j]:90})>0);
 assert.notEqual(run({[j]:90}),90);
 assert.equal(run({[j]:90,[key]:18}),undefined);
});
test('specific release comparisons respect markets, packages, currency and prepaid kits',()=>{
 const model={guides:guides(),usd:1.2,jpy:180};
 const gx="Yu-Gi-Oh! GX Ultimate Beginner's Pack";
 const sale=sealedGuide(model,'TCG',gx,'bundle');
 assert.equal(sale.kind,'estimate');
 assert.equal(sale.eur,Math.sqrt(3500*3720)/1.2);
 assert.equal(sealedGuide(model,'TCG',gx,'pack'),undefined);
 assert.equal(sealedGuide(model,'OCG',gx,'bundle'),undefined);
 const retail=sealedGuide(model,'OCG','Premium Pack 6 (retail, 2004)','pack');
 assert(retail.eur>8&&retail.eur<14);
 assert.equal(sealedGuide(model,'OCG','Premium Pack 6 (pre-release, 2003)','pack'),undefined);
});

test('Beyond the Brave aliases require a unique passcode and a single target in the expansion',()=>{
 const ref={name:'First Translation',idProduct:10,idMetacard:42};
 const card={name:'Final Name',id:101,misc_info:[{beta_name:ref.name}]};
 const run=(inputs=[card],rows=[ref],id=6666)=>{
  const result=new Map(),missing=new Map();
  lateSubjects(new Map([[id,rows]]),new Map([[10,2]]),(k,v)=>result.set(k,v),inputs,missing);
  return {result,missing};
 };
 const k=guideKey(6666,card.name,1,0);
 assert.deepEqual(run().result.get(k),[null,2]);
 assert(!run([card,{id:5,name:ref.name}]).result.has(k));
 assert(!run([card,{id:5,name:card.name}]).result.has(k));
 assert(!run([card],[ref,{...ref,name:card.name,idProduct:11}]).result.size);
 assert(!run([card],[ref],111).result.has(guideKey(111,card.name,1,0)));
 const pair=run([card],[ref,{...ref,idProduct:11}]);
 assert(!pair.result.has(k));
 assert.equal(pair.missing.get(guideKey(6666,card.name,2,1)),11);
});
