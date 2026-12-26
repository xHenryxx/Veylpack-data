import test from 'node:test';
import assert from 'node:assert/strict';
import {matches} from './pricing.mjs';
import {calibrate} from './calibration.mjs';
import {catalogRows,economy,train} from './training.mjs';
import {amount,cardGems,masterMeans,shopPrice,paidOffer,predict,referenceUnit} from './valuation.mjs';
import {currency} from './sources.mjs';

const fx={USD:1.2,JPY:180};
const jp={market:'OCG',region:'jp',name:'Trial',date:'2023-01-01',rows:[['Example','Rare',1,'TR-JP001',{id:1}]]};
const pack={idExpansion:13,idProduct:7,name:'Trial (Japanese) Booster',idCategory:6};
const box={...pack,idProduct:8,idCategory:42,name:'Trial (OCG) Booster Box'};
const single={idExpansion:13,idProduct:6,name:'Example'};
const guides=[{idProduct:6,avg:2.5},{idProduct:7,avg:3},{idProduct:8,avg:45},{idProduct:9,avg:525}];
const cards=[{id:1,name:'Example',misc_info:[{viewsweek:13,views:800}],card_sets:[
 {set_name:'Trial',set_code:'TR-EN001',set_rarity:'Rare',set_price:'200'}]}];
const key='1|TR-EN001|rare',ocg='ocg|1|TR-JP001|rare';
const csv=[{id:123,group:'Trial',label:'Example',code:'TR-EN001',rarity:'Rare',prices:[['1st Edition',7.50],['Unlimited',4.00]]}];
const source=(p=jp,s=[single],us=csv)=>matches(cards,s,[pack,box,{...box,idProduct:9,name:'Trial (OCG) Case (12 Booster Boxes)'}],guides,us,[p]);

test('OCG, TCG, box, pack and case remain distinct',()=>{
 const {prices,units,refs}=source();
 assert.deepEqual(prices[ocg],[null,2.5]);assert.deepEqual(prices[key],[4,null]);
 assert.equal(refs['q|'+key],'CSV:123');assert.equal(refs['q|'+ocg],'CM:6');
 assert.equal(units['ocg|trial|box'],45);assert.equal(units['ocg|trial|pack'],3);
 assert.equal(Object.keys(units).length,2);
 assert.equal(prices[key+'|edition:1st'][0],7.50);
 assert.equal(source({...jp,region:'kr'}).prices[ocg],undefined);
 assert.equal(source({...jp,rows:[...jp.rows,['Example','Ultra Rare',1,'TR-JP001',{id:1}]]}).prices[ocg],undefined);
 assert.equal(source(jp,[single,{...single,idProduct:33}]).prices[ocg],undefined);
});
test('a redundant rarity suffix must agree with the structured grade',()=>{
 const y=[{...cards[0],card_sets:[{...cards[0].card_sets[0],set_rarity:'Ultimate Rare'}]}];
 const offer={...csv[0],rarity:'Ultimate Rare',label:'Example (UTR)'};
 assert.equal(matches(y,[],[],[],[offer]).prices['1|TR-EN001|ultimate rare'][0],4);
 assert(!matches(y,[],[],[],[{...offer,label:'Example (UR)'}]).prices['1|TR-EN001|ultimate rare']);
});
test('a same-code art collision needs the title and full qualifier',()=>{
 const x=source(jp,[],[...csv,{...csv[0],label:'Example (Alternate Art) (Rare)',group:'Trial B'}]);
 assert(!x.prices[key]);assert.deepEqual(x.prices[key+'|trial b|example (alternate art)'],[4,null]);
 assert(x.hints[key]>0);
});
test('a direct observation replaces a provisional estimate in the next snapshot',()=>{
 const current=us=>economy(cards,[jp],calibrate(source(jp,[single],us),cards,[jp],[single],guides,fx),us,fx,2026);
 const before=current([]),after=current(csv);
 assert(before.valuation['e|'+key]>0);assert(!before.prices[key]);
 assert(!after.valuation['e|'+key]);assert.equal(after.prices[key][0],4);
 assert.equal(after.valuation['q|'+key],'CSV:123');
 assert(after.valuation['m|MD UR|Royal']>after.valuation['m|MD UR|Normal']);
 assert(after.valuation['@model'].training===2);
});
test('similar masks never become current direct prices; no calibration from asks alone',()=>{
 const peers=['A','B','C'].map((name,i)=>({name,id:20+i,card_sets:[{set_name:'Promos',set_code:'P-'+i,set_rarity:'Rare',set_price:0}]}));
 const singles=peers.map((x,i)=>({name:x.name,idExpansion:42,idProduct:6+i}));
 const x=calibrate({prices:{},refs:{},hints:{}},peers,[],singles,guides,fx);
 assert.equal(x.adjusted['20|P-0|rare'][3],'checklist');assert.equal(x.adjusted['20|P-0|rare'][0],3);
 assert(!x.prices['20|P-0|rare']);
 const dup=calibrate({prices:{},refs:{},hints:{}},peers,[],[...singles,{...singles[0]}],guides,fx);
 assert(!dup.adjusted['20|P-0|rare']);
});
test('comparable set prices are calibrated on matched price pairs',()=>{
 const sets=[1,2].map(n=>({set_name:'Trial',set_code:'T-'+n,set_rarity:'Common',set_price:3}));
 const prices={'1|T-1|common':[.50,null],'1|T-2|common':[3,null]};
 const refs={'q|1|T-1|common':'CSV:2','q|1|T-2|common':'YGO'};
 const r=calibrate({prices,refs,hints:{}},[{id:1,name:'A',card_sets:sets}],[],[],[],fx);
 assert(!r.prices['1|T-2|common']);
 assert.deepEqual(r.adjusted['1|T-2|common'],[.50,3,null,'paired',1]);
});
test('cohorts price novel inputs without training on the test record',()=>{
 const data=source(),catalog=catalogRows(cards,[jp],2026);
 const a=train(data,catalog,csv,fx,2026,k=>k===key);
 data.prices[key]=[50000,null];
 const b=train(data,catalog,csv,fx,2026,k=>k===key);
 assert.deepEqual(a.beta,b.beta);
 assert(predict(b,'OCG',1111,'super rare','unknown',2021)>0);
 assert(referenceUnit(b,'OCG','deck','',40,0).eur>0);
 assert(referenceUnit(b,'TCG','box',2024,0,0,3,24).eur>0);
 assert.equal(amount([1.2,null],1.2),1);
});
test('pack allocation conserves cost across rarities and finishes',()=>{
 let total=0;
 for(const [g,n] of Object.entries(masterMeans)){
  const high=g==='MD UR'||g==='MD SR';
  total+=n*(.9*cardGems(g,'Normal')+(high?.09:.10)*cardGems(g,'Glossy')+(high?.01:0)*cardGems(g,'Royal'));
 }
 assert(Math.abs(total-100)<1e-8);
 assert.equal(shopPrice('3rd Anniv.: 30 Packs (3 URs Guaranteed) & Accessories Bundle'),3600);
 assert.equal(paidOffer('Gem Pack 285 + 1 UR Card – Desire for Change'),4.89);
});
test('both conversion anchors are mandatory',()=>{
 const line="<Cube currency='USD' rate='1.2'/>";
 assert.throws(()=>currency(line));
 const jpy=line+"<Cube currency='JPY' rate='180'/>";
 assert.deepEqual(currency(jpy),fx);
 assert.deepEqual(currency(jpy+"<Cube currency='KRW' rate='1427.52'/>"),{...fx,KRW:1427.52});
 assert.deepEqual(currency(jpy+"<Cube currency='KRW' rate='0'/>"),fx);
});
