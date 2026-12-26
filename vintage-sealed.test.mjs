// GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptsUnit,reviewedSeals} from './vintage-sealed.mjs';
import {matches} from './pricing.mjs';
import {guides} from './comparables.mjs';
import {unitId,sealedGuide} from './valuation.mjs';

const fx={JPY:175,USD:1.05};
const model={guides:guides(fx),usd:fx.USD,jpy:fx.JPY};

test('a Japanese sealed reference cannot be used for a loose pack, TCG, or a box of another language',()=>{
 const box=unitId('OCG','Cybernetic Revolution','box');
 assert(!acceptsUnit(box,40,{},fx));
 assert(acceptsUnit(box+'|edition:kr',40,{},fx));
 assert(acceptsUnit(unitId('OCG','Cybernetic Revolution','pack'),40,{},fx));
 assert(acceptsUnit(unitId('TCG','Cybernetic Revolution','box'),40,{},fx));
 assert(acceptsUnit(box,40,{avg30:40},fx));
 assert(acceptsUnit(box,40,{avg7:40},fx));
 assert(acceptsUnit(box,1000,{},fx));
 assert(acceptsUnit(box,40,{},{}));
 assert(!acceptsUnit(box,550,{},fx));
 assert(acceptsUnit(box,550,{},{JPY:195}));
});
test('original tins, tie-in packs and the later reissues keep distinct keys and quantities',()=>{
 const get=(market,name,kind)=>sealedGuide(model,market,name,kind);
 const tin=get('TCG',"Collector's Tins 2002: Summoned Skull",'bundle');
 assert.equal(tin.kind,'estimate');
 assert(tin.eur>400&&tin.eur<800);
 assert.equal(get('TCG','Booster Pack Collectors Tins 2002 — Summoned Skull','bundle').eur,tin.eur);
 assert(!get('TCG','Booster Pack Collectors Tins 2002 — Summoned Skull','pack'));
 assert(!get('TCG','Collector’s Tins 2003: Summoned Skull','bundle'));
 const single=get('OCG','Light of Destruction','pack');
 const duo=get('OCG','Light of Destruction 2-Pack Set','bundle');
 const full=get('OCG','Light of Destruction','box');
 assert(duo.eur>single.eur&&full.eur>duo.eur);
 assert(!get('TCG','Light of Destruction','pack'));
 assert(!get('OCG','Light of Destruction (2024 Reprint)','pack'));
});
test('withheld unwindowed averages do not train sealed prices and are automatically reinstated',()=>{
 const sealed=[{idProduct:254350,idCategory:34,name:"Collector's Tins 2002: Summoned Skull"}];
 const key=unitId('TCG',sealed[0].name,'bundle');
 const feed=r=>matches([],[],sealed,[{idProduct:254350,avg:30,...r}],[],[],fx);
 const old=feed({});
 assert.equal(old.units[key],undefined);
 assert.equal(old.refs['u|'+key],undefined);
 assert.equal(old.signals[key],undefined);
 const renewed=feed({avg30:505});
 assert.equal(renewed.units[key],505);
 assert.equal(renewed.refs['u|'+key],'CM:254350');
 assert.equal(feed({avg:536}).units[key],536);
 assert.equal(feed({avg7:90}).units[key],90);
 assert.equal(feed({avg30:0,low:501}).units[key],undefined);
});
test('every reviewed sealed issue keeps its currency and independent evidence interval',()=>{
 assert(reviewedSeals.size>=100);
 for(const [key,[a,b,c]] of reviewedSeals){
  assert.deepEqual(model.guides.unit[key],[a,b,c,'sealed-archive']);
  assert(acceptsUnit(key,a/fx[c],{},fx));
  assert(!acceptsUnit(key,a/fx[c]*.5,{},fx));
 }
});
