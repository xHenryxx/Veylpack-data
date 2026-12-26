import test from 'node:test';
import assert from 'node:assert/strict';
import {usSealed} from './us-sealed.mjs';
import {unitId,unitFeatures,sealedGuide} from './valuation.mjs';
import {guides} from './comparables.mjs';
import {matches} from './pricing.mjs';

const item=(id,label,group)=>({id,label,group,prices:[['Normal',19.13]]});
const deck=item(118774,'Xyz Symphony Starter Deck','Starter Deck: Xyz Symphony');
const kit=item(145609,'Code of the Duelist: Special Edition Box','Code of the Duelist');
const pack=item(246445,'Maximum Gold: El Dorado Mini-Booster Pack [1st Edition]','Maximum Gold: El Dorado');
test('the enclosing US group must confirm inverted starter and special edition identities',()=>{
 assert.equal(usSealed(item(98952,'Dark Legion Starter Deck','Starter Deck: Dark Legion')),'dark legion starter deck|deck');
 assert.equal(usSealed(item(98953,'Saber Force Starter Deck','Starter Deck: Saber Force')),'saber force starter deck|deck');
 assert.equal(usSealed(deck),'starter deck: xyz symphony|deck');
 assert.equal(usSealed(kit),'code of the duelist: special edition|bundle');
 assert.equal(usSealed(pack),'maximum gold: el dorado|pack|edition:1st');
 assert.equal(usSealed(item(265232,"5D's 2009 Starter Deck [1st Edition]","5D's Starter Deck 2009")),unitId('TCG',"Starter Deck: Yu-Gi-Oh! 5D's 2009",'deck')+'|edition:1st');
 assert.equal(usSealed(item(191930,'Ultimate Predators Speed Duel Deck','Speed Duel Decks: Ultimate Predators')),'speed duel starter decks: ultimate predators|deck');
 assert.equal(usSealed(item(77738,'Kaiba Reloaded Starter Deck [1st Edition]','Starter Deck: Kaiba Reloaded')),'starter deck: kaiba reloaded|deck|edition:1st');
 for(const x of [deck,kit,pack]){
  for(const delta of [{group:'Different group'},{code:'ABC-001'},{rarity:'Common'},{label:x.label+' Case'},{label:'Display '+x.label}])
   assert.equal(usSealed({...x,...delta}),undefined);
 }
});
test('a retail mini-box and a single booster cannot use each other as sales',()=>{
 const box=item(246446,'Maximum Gold: El Dorado Mini-Box Set [1st Edition]',pack.group);
 assert.equal(usSealed(box),undefined);
 const data=matches([],[],[],[],[deck,pack,box,kit]);
 assert.equal(data.refs['u|usd|starter deck: xyz symphony|deck'],'CSV:118774');
 assert.equal(data.refs['u|usd|code of the duelist: special edition|bundle'],'CSV:145609');
 assert.equal(data.refs['u|usd|maximum gold: el dorado|pack'],'CSV:246445');
 assert.equal(data.units['usd|maximum gold: el dorado|box'],undefined);
 assert.equal(data.units['usd|maximum gold: el dorado|bundle'],undefined);
});
test('US special names require matching SKU, title and release, and duplicate matches stay ambiguous',()=>{
 const x=item(262135,'Realm of the Sea Dragon Structure Deck [1st Edition]','Structure Deck: Realm of the Sea Emperor');
 assert.equal(usSealed(x),'structure deck: realm of the sea emperor|deck|edition:1st');
 assert.equal(usSealed({...x,id:1}),undefined);
 assert.equal(usSealed({...x,group:'Other'}),undefined);
 assert.equal(usSealed({...x,label:x.label+' [reprint]'}),undefined);
 assert.equal(matches([],[],[],[],[deck,{...deck,id:23}]).units['usd|starter deck: xyz symphony|deck'],undefined);
});
test('age and era are invariant to ISO dates and metal retail anchors have limited scope',()=>{
 assert.deepEqual(unitFeatures('TCG','pack','Set','2002-03-19',2026),unitFeatures('TCG','pack','Set',2002,2026));
 assert.deepEqual(unitFeatures('OCG','bundle','Set','2024-06-05',2026),unitFeatures('OCG','bundle','Set',2024,2026));
 const model={usd:1.25,guides:guides()};
 assert.equal(sealedGuide(model,'TCG','Masterpiece Series: Platinum Dark Magician','bundle').eur,1040);
 assert.equal(sealedGuide(model,'TCG','Masterpiece Series: Platinum Dark Magician','deck'),undefined);
 assert.equal(sealedGuide(model,'TCG','Dark Magician','bundle'),undefined);
});

test('Asia-specific guides keep rarity, currency and set membership separate',()=>{
 const groups=guides({KRW:1500}).items;
 const key=(id,grade='quarter century secret rare')=>'OCG|'+id+'|'+grade;
 const group=(id,g)=>groups[key(id,g)];
 for(const i of [76,77,78,79,80]){
  const n='ES01-AE0'+i;
  assert.ok(group(n)[1]>group(n,'ultimate rare')[1]);
  assert.equal(group(n,'secret rare'),undefined);
  if(i!==76)assert.ok(group(n)[1]<group('ES01-AE076')[0]);
 }
 assert.deepEqual(group('ESP2-KR067','secret rare').slice(0,3),[180,410000/1500,'EUR']);
 assert.equal(group('QCAC-JP019')[2],'JPY');
 assert.notDeepEqual(group('QCAC-JP019'),group('QCAC-JP021'));
 assert.equal(group('CL01-SC004','prismatic secret rare')[2],'USD');
 assert.equal(group('CL01-SC004','secret rare'),undefined);
});
