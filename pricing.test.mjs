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
test('Korean language expansion needs an actual independent checklist and unique offers',()=>{
 const p={market:'OCG',name:'Example',region:'ae',rows:[['Example card','Common',1,'SET-AE001',{id:7}]],
  kr:[[7,'Rare','SET-KR023','',12,'Example card'],[8,'Common','SET-K001','',8,'Second']]};
 const cm={idExpansion:612,idProduct:201,name:'Example (Korean) Booster',idCategory:6};
 const guide=[{idProduct:201,avg:2.5},{idProduct:202,avg7:0.47},{idProduct:204,avg30:3.60}];
 const singles=[{idExpansion:612,idProduct:202,name:'Example card'},{idExpansion:612,idProduct:204,name:'Second'}];
 const get=(a=[p],s=singles,l=[cm])=>matches([],s,l,guide,[],a);
 const k='ocg|7|SET-KR023|rare';
 const {prices,units,refs}=get();
 assert.deepEqual(prices[k],[null,.47]);
 assert.deepEqual(prices['ocg|8|SET-K001|common'],[null,3.6]);
 assert.equal(refs['q|'+k],'CM:202');
 assert(!prices['ocg|7|SET-AE001|common']);
 assert.equal(units['ocg|example|pack|edition:kr'],2.5);
 assert(!units['ocg|example|pack']&&!units['example|pack']);
 assert(!get([{...p,kr:undefined}]).prices[k]);
 assert(!get([p],[...singles,{...singles[0],idProduct:203}]).prices[k]);
 assert(!get([{...p,kr:[...p.kr,[7,'Common','SET-KR023','',12,'Example card']]}]).prices[k]);
 assert(!get([p],singles,[cm,{...cm,idExpansion:613}]).prices[k]);
});

test('unmarked Japanese sets require independent names, compatible contents and unique expansion',()=>{
 const rows=Array.from({length:10},(_,i)=>['Item '+i,'Ultra Rare',1,'JP1-JP00'+i,{id:20+i}]);
 const p={market:'OCG',region:'jp',name:'Collection',rows};
 const sealed=[{idProduct:200,idCategory:6,idExpansion:11,name:'Collection Booster'}];
 const cm=rows.map(([name],i)=>({idProduct:100+i,idExpansion:11,name}));
 const guide=[{idProduct:100,avg:1,avg7:6.4,avg30:6.7},{idProduct:200,avg:6}];
 const get=(products=[p],s=cm,l=sealed)=>matches([],s,l,guide,[],products);
 const k='ocg|20|JP1-JP000|ultra rare',u='ocg|collection|pack';
 const result=get();
 assert.equal(result.prices[k][1],6.7);assert.equal(result.units[u],6);
 assert(!result.units['collection|pack']);
 assert(!get([p,{...p,market:'TCG',region:'en'}]).prices[k]);
 assert(!get([{...p,region:'ae'}]).prices[k]);
 assert(!get([p],cm.slice(0,7)).prices[k]);
 assert(!get([p],[...cm,...[1,2,3].map(n=>({idExpansion:11,name:'Other '+n}))]).prices[k]);
 assert(!get([p],[...cm,{...cm[0],idProduct:201}]).prices[k]);
 assert(!get([p],cm,[...sealed,{...sealed[0],idExpansion:15}]).prices[k]);
});

test('isolated deck-common anomaly is removed, with automatic recovery on a supported observation',()=>{
 const name='Fixture Deck',product={market:'OCG',region:'jp',name,rows:[['Example card','Common',1,'TT02-JPA28',{id:7}]]};
 const singles=[{name:'Example card',idProduct:2,idExpansion:51}];
 const sealed=[{idProduct:1,idExpansion:51,idCategory:36,name:name+' (OCG)'}];
 const get=(avg30,low=null,p=product)=>matches([],singles,sealed,[{idProduct:1,avg30:18},{idProduct:2,avg30,low}],[],[p]).prices;
 const k='ocg|7|TT02-JPA28|common';
 assert.deepEqual(get(1.7)[k],[null,1.7]);
 assert.equal(get(155)[k],undefined);
 assert.equal(get(155,1)[k],undefined);
 assert.deepEqual(get(155,130)[k],[null,155]);
 const bonus={...product,rows:[['Example card','Secret Rare',1,'TT02-JPA28',{id:7}]]};
 assert.deepEqual(get(155,null,bonus)['ocg|7|TT02-JPA28|secret rare'],[null,155]);
});
