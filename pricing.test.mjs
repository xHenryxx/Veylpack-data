import test from 'node:test';
import assert from 'node:assert/strict';
import {matches} from './pricing.mjs';
test('exact editions, ambiguity, unit isolation, missing values and prize cards',()=>{
 const set=(set_code,set_price)=>({set_code,set_price,set_rarity:'Rare',set_name:'Fixture'});
 const cards=[{id:1,name:'Card',card_sets:[set('S-1',4),set('S-2',12000),set('S-3',4),set('S-4',0)]}];
 const row={label:'Card',group:'Fixture',rarity:'Rare',code:'S-1',prices:[['1st Edition',6],['Unlimited',2]]};
 const {prices,units}=matches(cards,[],[],[],[row,{...row,code:'S-3'},{...row,code:'S-3',label:'Card (Alternate Art)'},{label:'Fixture Booster Pack',prices:[['Normal',4]]}]);
 assert.deepEqual(prices['1|S-1|rare'],[2,null]);
 assert.deepEqual(prices['1|S-1|rare|edition:1st'],[6,null]);
 assert.deepEqual(prices['1|S-2|rare'],[12000,null]);
 assert(!prices['1|S-3|rare']&&!prices['1|S-4|rare']);
 assert.equal(units['usd|fixture|pack'],4);assert(!units['usd|fixture|box']);
});
