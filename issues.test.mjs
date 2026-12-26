import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalIssue} from './issues.mjs';
import {matches} from './pricing.mjs';
import {printId,qualifiedId,looseId,unitId} from './valuation.mjs';
import {catalogRows} from './training.mjs';
import {refineFinishes} from './peers.mjs';

const listing=(label,code,rarity,group='Set',usd=6)=>({label,code,rarity,group,id:91,prices:[['Unlimited',usd]]});
test('series-specific finish and insert aliases cannot leak to unrelated sets',()=>{
 for(const [code,suffix,g,expected] of [
  ['HAC1-EN001','Duel Terminal','Duel Terminal Technology Common','Duel Terminal Normal Parallel Rare'],
  ['HAC1-EN002','Duel Terminal','Duel Terminal Technology Ultra Rare','Duel Terminal Ultra Parallel Rare'],
  ['RA01-EN001','PUR','Prismatic Ultimate Rare','Ultimate Rare'],
  ['RA05-EN001','PCR',"Prismatic Collector's Rare","Collector's Rare"],
  ['DLCS-EN001','Purple','Ultra Rare','Ultra purple'],
  ['LDS3-EN001','Red','Ultra Rare','Ultra red'],
  ['BLC1-EN001','Silver','Ultra Rare','Ultra silver']]){
  const row=listing('Item ('+suffix+')',code,g);
  const c=canonicalIssue(row);
  assert.equal(c.label,'Item');assert.equal(c.rarity,expected);
  assert.equal(canonicalIssue({...row,code:'OTHER-EN001'}).label,row.label);
 }
 assert.equal(canonicalIssue(listing('Item (A-EN001)','A-EN001','Rare')).label,'Item');
 assert.equal(canonicalIssue(listing('Item (A-EN002)','A-EN001','Rare')).label,'Item (A-EN002)');
});
test('a new issue needs an exact set, number, name and rarity',()=>{
 const row=listing('New','NE-EN101','Rare');
 const query=(cards,rows)=>matches(cards,[],[],[],rows).prices;
 const c={name:'New',id:71};
 const k=printId('TCG',c.id,row.code,'Rare'),q=qualifiedId(k,'Set','New');
 const full=query([c],[row]);
 assert.deepEqual(full[q],[6,null]);assert(!full[k]);
 assert(!query([c,{...c,id:42}],[row])[q]);
 assert(!query([c],[row,{...row,id:92}])[q]);
 assert(!query([c],[{...row,label:'Different'}])[q]);
});
test('same-number reprints, year-specific bundles and pack sizes stay separate',()=>{
 for(const [code,set,y1,y2] of [['RP01-EN001','Retro Pack','2008','2024'],['RP02-EN002','Retro Pack 2','2009','2025']]){
  const late=set+' (2020 Date Reprint)';
  const c={id:1,name:'Card',card_sets:[{set_name:set,set_code:code,set_rarity:'Rare'}]};
  const k=printId('TCG',c.id,code,'Rare');
  const prices=[listing('Card',code,'Rare',set,40),listing('Card',code,'Rare',late,.55)];
  const seals=[listing(set+' Booster Pack','','',set,205),listing(late+' Booster Pack','','',late,4.50),
   listing(set+' Case Booster Pack','','',set,4000)];
  const res=matches([c],[],[],[],[...prices,...seals]);
  assert(!res.prices[k]);
  assert.deepEqual(res.prices[qualifiedId(k,set,'Card',y1)],[40,null]);
  assert.deepEqual(res.prices[qualifiedId(k,set,'Card',y2)],[.55,null]);
  const unit='usd|'+unitId('TCG',set,'pack')+'|edition:';
  assert.equal(res.units[unit+y1],205);
  assert.equal(res.units[unit+y2],4.50);
  assert(!Object.values(res.units).includes(4000));
 }
});
test('unnumbered jumbo, differently labelled promos and short prints use distinct paths',()=>{
 const game='Yu-Gi-Oh! The Duelists of the Roses promotional cards (EN/FR/DE/IT)';
 const sets=[{market:'TCG',name:'Duel Overload',rows:[['Item','Common',1,'',{id:4}]]},
  {market:'TCG',name:'Heroes',rows:[['Item','Short Print',1,'H-EN001',{id:4}]]}];
 const csv=[listing('Item (Oversized)','','Common','Duel Overload',8),listing('Item','H-EN001','Common','Heroes',.5),
  listing('Alpha The Magnet Warrior','DOR-001','Secret Rare','The Duelists of the Roses',16)];
 const {prices,hints}=matches([],[],[],[],csv,sets);
 const big=looseId('TCG','Common','Duel Overload','Item');
 assert.deepEqual(prices[big],[8,null]);
 for(const [k,n] of [[looseId('TCG','Prismatic Secret Rare',game,'Alpha The Magnet Warrior'),16],
  [printId('TCG',4,'H-EN001','Short Print'),.5]]){
  assert.equal(hints[k],n);assert(!prices[k]);
 }
 assert(!matches([],[],[],[],csv,[...sets,sets[0]]).prices[big]);
});

const jp={market:'OCG',region:'jp',date:'2022-01-01',name:'JP',
 rows:['Super Rare','Secret Rare','Prismatic Secret Rare'].map(g=>['Card',g,1,'SET-JP001',{id:99}])};
const singles=[1,2,3].map(idProduct=>({idProduct,idExpansion:51,name:'Card'}));
const guide=singles.map((r,i)=>({...r,avg:[15,.5,3][i]}));
const sealed=[{name:'JP (OCG) Booster',idCategory:6,idExpansion:51,idProduct:7}];
const find=(products=[jp],offers=guide,rows=singles)=>matches([],rows,sealed,offers,[],products);
const estimate=data=>refineFinishes(data,catalogRows([], [jp],2026),{beta:{base:0},year:2026,usd:1});
test('same-name Japanese groups never become observations, even with a complete set of prices',()=>{
 const data=find(),out=estimate(data);
 const keys=jp.rows.map(r=>printId('OCG',99,r[3],r[1]));
 assert.equal(Object.keys(data.prices).length,0);
 assert.equal(keys.length,Object.keys(out).length);
 assert(out[keys[0]][0]<out[keys[1]][0]&&out[keys[1]][0]<out[keys[2]][0]);
 for(const k of keys)assert.deepEqual(out[k].slice(1),[null,3,'checklist',3]);
 assert.deepEqual(estimate(find([{...jp,rows:jp.rows.slice().reverse()}],guide.slice().reverse(),singles.slice().reverse())),out);
 assert.deepEqual(estimate({...data,prices:{[keys[0]]:[null,2]}}),{});
 assert.deepEqual(estimate(find([jp],[])),{});
 const partial=estimate(find([jp],guide.slice(1)));
 assert.equal(partial[keys[0]][0],partial[keys[2]][0]);
});
test('wrong region, mixed artwork, missing listings or a combined partial checklist cannot form a group',()=>{
 const other={...jp,region:'kr'};
 const arts={...jp,rows:jp.rows.map((r,i)=>[...r.slice(0,4),{...r[4],artId:i}])};
 const mixed={...jp,rows:jp.rows.map((r,i)=>i===1?[r[0],'Unknown',...r.slice(2)]:r)};
 for(const s of [other,arts,mixed])assert.equal(find([s]).finishes.length,0);
 assert.equal(find([jp],guide,singles.slice(1)).finishes.length,0);
 assert.equal(find([{...jp,rows:jp.rows.slice(1)},{...jp,rows:jp.rows.slice(0,1)}]).finishes.length,0);
 assert.equal(find([jp,{...jp,rows:jp.rows.slice(1)}]).finishes.length,1);
});
