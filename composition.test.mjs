import test from 'node:test';
import assert from 'node:assert/strict';
import {printBasket,slotBasket,valueProducts} from './composition.mjs';
import {matches} from './pricing.mjs';
import {unitStats} from './training.mjs';
import {unitId,sealedSignal,referenceUnit,sealedPrior} from './valuation.mjs';

const model={usd:1.2,jpy:170,year:2026};
test('tins, wave identifiers, original boosters and reissues remain distinct acquisition units',()=>{
 const tin=name=>unitId('TCG',name,'bundle'),pack=name=>unitId('TCG',name,'pack');
 assert.equal(tin('2011 Collectors Tin: Wave 1 - Wind-Up Zenmaister'),tin("Collector's Tins 2011: Wind-Up Zenmaister Tin"));
 assert.equal(tin('Collectible Tins 2003 — Dark Magician'),tin("Collector's Tins 2003: Dark Magician Tin"));
 assert.notEqual(tin('Collectible Tins 2003 — Dark Magician'),tin("Collector's Tins 2002: Dark Magician Tin"));
 assert.notEqual(tin('Collectible Tins 2003'),tin("Collector's Tins 2003: Dark Magician Tin"));
 assert.equal(tin('2018 Mega-Tin [Yusei Fudo]'),tin('2018 Mega-Tins: Yusei Tin'));
 assert.equal(tin('Collectible Tins 2012 Wave 2.5'),tin("Collector's Tins 2012: Prophecy Destroyer Tin"));
 assert.notEqual(tin('2018 Mega-Tin [Set of 2]'),tin('2018 Mega-Tins: Yusei Tin'));
 assert.equal(pack('Legend of Blue-Eyes White Dragon 25th Anniversary Edition Booster'),pack('Legend of Blue Eyes White Dragon (25th Anniversary Edition)'));
 assert.notEqual(pack('Legend of Blue Eyes White Dragon'),pack('Legend of Blue Eyes White Dragon (25th Anniversary Edition)'));
 assert.notEqual(pack('Legend of Blue Eyes White Dragon (Legendary Collection: 25th Anniversary Edition)'),pack('Legend of Blue Eyes White Dragon (25th Anniversary Edition)'));
 assert.equal(pack("Legendary Collection 4: Joey's World Mega Pack"),pack('Legendary Collection 4: Mega Pack Booster'));
 const {units}=matches([],[],[{idProduct:1,idCategory:34,name:'12x 2020 Tin of Lost Memories'}],[{idProduct:1,avg:12}],
  ['Metal Raiders Booster Pack (25th Anniversary Edition)','2018 Mega-Tin [Yusei Fudo]','2018 Mega-Tin [Set of 2]','2018 Mega-Tin Case'].map((label,i)=>({label,prices:[['Normal',10+i]]})));
 assert.equal(units['usd|'+pack('Metal Raiders (25th Anniversary Edition)')],10);
 assert.equal(units['usd|'+tin('2018 Mega-Tin — Yusei Fudo')],11);
 assert.equal(Object.keys(units).length,2);
});
test('sealed trends and asking prices remain estimates and give way to matched observations',()=>{
 const sealed=Array.from({length:15},(_,id)=>({name:'Trial '+id+' Booster',idExpansion:id+1,idProduct:id+1,idCategory:6}));
 const guide=sealed.map(({idProduct})=>({idProduct,avg:idProduct<=12?8:null,trend:idProduct===14?null:7,low:idProduct===15?44:6}));
 const prices=matches([],[],sealed,guide,[]);
 for(const [id,level] of [[12,'supported'],[13,'ask'],[14,'trend']]){
  const key='trial '+id+'|pack';assert.equal(prices.signals[key][1],level);
  assert(!prices.units[key]);
  const v=sealedSignal(prices,key,{eur:3});
  assert(v.eur>3&&v.eur<9);assert.equal(v.peers,12);assert.equal(v.source,'CM:'+(id+1));
 }
 assert(sealedSignal({signals:{k:[100000,'ask',30,100]}},'k',{eur:10}).eur<30);
 const quoted=matches([],[],sealed,guide.map(x=>({...x,avg:4})),[]);
 assert(!quoted.signals['trial 12|pack']);assert.equal(quoted.units['trial 12|pack'],4);
});
test('retail baskets use actual slots or fixed copies and separate collectible awards',()=>{
 const items=[{g:'Common',eur:1,n:3},{g:'Rare',eur:9,n:2}];
 const d={slots:[{type:'pool',qty:3,rarity:[{rarities:['Common']}]},
  {type:'pool',rarity:[{rarities:['Rare'],chance:4},{rarities:['Common']}]}]};
 assert.deepEqual(slotBasket(d,items),{contents:6,size:4});
 assert(!slotBasket(d,items.slice(1)));
 assert.deepEqual(printBasket({distribution:'preconstructed'},'deck',items),{contents:21,size:5});
 assert.deepEqual(printBasket({name:'World Championship prize cards'},'prize',items),{contents:4.2,size:1});
});
test('composite products use quantities of priced child units independent of input order',()=>{
 const parent={ref:'a',market:'TCG',name:'Box X',rows:[],components:[{ref:'b',count:3},{ref:'c',count:2}]};
 const child=name=>({market:'TCG',ref:name,name,rows:[]});
 const apply=units=>{
  const result={};valueProducts({prices:{},units},[parent,child('b'),child('c')],model,{},result);
  return result['p|a'];
 };
 const units={'b|pack':12,'c|pack':4};
 assert(Math.abs(apply(units)-referenceUnit(model,'TCG','bundle',null,5,44).eur)<.001);
 assert.equal(apply({...units,'box x|bundle':50}),undefined);
 assert.throws(()=>valueProducts({prices:{},units:{}},[parent],model,{},{}),/Missing component/);
});

test('an explicitly labelled booster box cannot mask its loose pack even in the same category',()=>{
 const name='Gold Series 4: Pyramids Edition';
 const sealed=[' Booster',' Booster Box'].map((suffix,i)=>({name:name+suffix,idCategory:6,idProduct:i+10,idExpansion:1277}));
 const {units}=matches([],[],sealed,[{idProduct:10,avg:41,avg30:45},{idProduct:11,avg:399,avg7:407}],[]);
 assert.equal(units[unitId('TCG',name,'pack')],45);
 assert.equal(units[unitId('TCG',name,'box')],407);
});
test('withheld sealed prices in either currency cannot enter the fitted price or its cohorts',()=>{
 const units={},years={};
 for(let i=0;i<401;i++){
  const name='trial '+i;
  years['TCG|'+name]=2010+i%15;
  units[name+'|pack']=5+i%13;
  units['usd|'+name+'|pack']=6+i%13;
 }
 const ignore=new Set(['trial 400|pack']),fit=()=>unitStats(units,years,{USD:1.2},2026,ignore);
 const first=fit();
 assert.equal(first.packTraining,400);
 assert(sealedPrior({...model,...first},'TCG','pack','trial 400',2020)>0);
 units['trial 400|pack']=9000;units['usd|trial 400|pack']=12000;
 assert.deepEqual(fit(),first);
 assert.equal(unitStats(units,years,{USD:1.2},2026,new Set([...ignore,'trial 399|pack'])).packBeta,null);
});
