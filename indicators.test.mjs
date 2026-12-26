// GPL-3.0-only.
import test from 'node:test';
import {artworkTiers,finishGroups,refineFinishes} from './peers.mjs';
import assert from 'node:assert/strict';
import {estimateAsks,askIndex,structurePeers} from './indicators.mjs';

const r={region:'OCG',g:'common',id:111,code:'LAB-JP001',year:2013,set:'laboratory'};
const model={year:2026,usd:1.12,beta:{base:0}};
function sample(n=12){
 const data={prices:{},refs:{},sales:new Map(),missing:new Map([['x',100]]),adjusted:{},hints:{}};
 const catalog={codes:new Map([['x',r]]),levels:{}};
 data.sales.set(100,{idCategory:5,low:1.5});
 for(let i=0;i<n;i++){
  const k='p'+i;
  catalog.codes.set(k,{...r,id:501+i});
  data.prices[k]=[51,3];
  data.refs['q|'+k]='CSV:123+CM:'+(105+i);
  data.sales.set(105+i,{idCategory:5,low:1.5});
 }
 return {data,catalog};
}
test('an ask uses only same-territory EUR trades at comparable floors',()=>{
 const {data,catalog}=sample();
 const ask=askIndex(data,catalog,model.year);
 const {eur,peers}=ask(r,1.5,1);
 assert.equal(peers,12);
 assert.ok(eur>1&&eur<2);
 assert.equal(ask({...r,region:'TCG'},1.5,1),undefined);
 assert.equal(ask(r,.21,1),undefined);
 assert.equal(ask(r,0,1),undefined);
 assert.equal(ask(r,1.5,null),undefined);
 const a=estimateAsks(data,catalog,model);
 assert.deepEqual(a.x.slice(1),[null,1.5,'checklist',12]);
 assert.ok(Math.abs(a.x[0]-eur*model.usd)<.0001);
 assert.equal(data.prices.x,undefined);
});
test('thin cohorts, holdout rows, lots, duplicate IDs and USD-only prices cannot fit a floor',()=>{
 for(const change of [
  ({data})=>data.prices.p0=[55,null],
  ({data})=>data.sales.get(105).idCategory=6,
  ({data})=>data.refs['q|p0']='CM:106',
  ({data})=>data.sales.delete(105),
  ({data})=>data.refs['q|p0']='CSV:987'
 ]){
  const pair=sample();
  change(pair);
  assert.deepEqual(estimateAsks(pair.data,pair.catalog,model),{});
 }
 const {data,catalog}=sample();
 assert.equal(askIndex(data,catalog,2026,k=>k==='p3')(r,1.5,1),undefined);
});
test('a trade or a better comparison supersedes the ask on the next snapshot',()=>{
 for(const change of [
  data=>data.prices.x=[1,null],
  data=>data.prices.x=[null,2],
  data=>data.hints.x=2,
  data=>data.adjusted.x=[3,1,null,'historical',2],
  data=>data.sales.get(100).low=0,
  data=>data.missing.set('x',null)
 ]){
  const {data,catalog}=sample();
  change(data);
  assert.deepEqual(estimateAsks(data,catalog,model),{});
 }
});
test('one outlier cannot set the calibration or dominate the issue model',()=>{
 const {data,catalog}=sample(22);
 const old=askIndex(data,catalog,2026)(r,1.5,1);
 data.prices.p0=[400000,1e6];
 const ask=askIndex(data,catalog,2026);
 assert.deepEqual(ask(r,1.5,1),old);
 assert.ok(ask(r,1.5,.001).eur<.004);
 assert.ok(ask(r,1.5,10000).eur>2800);
});
test('a structure reprint requires matching unique rosters and is never a direct sale',()=>{
 const price={'ocg|111|SD2-JP018|common':[null,2.4]};
 const a={name:'Structure Deck: Test',region:'en',market:'TCG',rows:[['Example','Common',1,'SD2-EN018',{id:111}]]};
 const b={name:a.name,region:'jp',market:'OCG',rows:[['Example','Common',1,'SD2-JP018',{id:111}]]};
 const k='ocg|111|SD2-EN018|common';
 assert.deepEqual(structurePeers([a,b],price).get(k),[2.4,1]);
 assert.equal(price[k],undefined);
 assert.equal(structurePeers([a,b,b],price).size,0);
 assert.equal(structurePeers([a,b],{...price,[k]:[null,20]}).size,0);
 for(const row of [['Other','Common',1,'SD2-EN018',{id:111}],['Example','Ultra Rare',1,'SD2-EN018',{id:111}],['Example','Common',1,'SD2-EN018',{id:222}]]){
  assert.equal(structurePeers([{...a,rows:[row]},b],price).size,0);
 }
});
test('extra Japanese art treatments influence their tier, never an exact grade label',()=>{
 assert.deepEqual(artworkTiers([20,.2,9,1,1]),[.2,1,Math.sqrt(180)]);
 assert.equal(artworkTiers([3,5]),undefined);
 assert.equal(artworkTiers([1,1,null,9]),undefined);
 const id=6061,name='Quarter Century Art Collection',code='QCAC-JP001',
  types=['Ultra Rare','Secret Rare','Quarter Century Secret Rare'],exp=new Map([['OCG|quarter century art collection',id]]);
 const j=types.map(g=>['Card',g,1,code,{id:20}]);
 const rows=[...j,...Array.from({length:297},(_,i)=>['Other'+i,'Secret Rare',1,'QCAC-JP089',{id:24}])];
 const singles=[1,2,3,4,5].map(idProduct=>({idProduct,idExpansion:id,name:'Card',idMetacard:45}));
 const values=new Map([[1,7],[2,.2],[3,12],[4,2],[5,1]]);
 const get=(pool=rows,list=singles)=>finishGroups([{region:'jp',market:'OCG',name,rows:pool}],list,exp,values);
 const finishes=get(),catalog={codes:new Map(finishes[0].rows.map(r=>[r.key,{region:'OCG',year:2025,set:name}])),levels:{}};
 assert.equal(finishes.length,1);
 const refs={},estimated=refineFinishes({finishes,prices:{},hints:{}},catalog,model,refs);
 const prices=Object.values(estimated).map(a=>a[0]);
 assert.ok(prices[0]<prices[1]&&prices[1]<prices[2]);
 assert.match(Object.values(refs)[0],/^CM-ART:/);
 assert.deepEqual(get(rows.slice(0,-1)),[]);
 assert.deepEqual(get(rows,[...singles.slice(0,4),singles[0]]),[]);
 assert.deepEqual(get(rows,[...singles.slice(0,4),{...singles[4],idMetacard:47}]),[]);
 assert.deepEqual(get(rows.map(x=>[...x.slice(0,3),'QCAC-SC001',x[4]])),[]);
});
test('CF01 special illustrations require the right release and pair of collector numbers',()=>{
 const code='CF01-JPS01',name='Complete File: Story of White';
 const rows=[['Card','Ultra Rare',1,'CF01-JP011',{id:5}],['Card','Quarter Century Secret Rare',1,code,{id:5}]];
 const extra=Array.from({length:200},(_,i)=>['Other'+i,'Ultra Rare',1,'CF01-JP032',{id:20}]);
 const singles=[5,6].map(idProduct=>({idProduct,idExpansion:5907,name:'Card',idMetacard:21}));
 const get=a=>finishGroups([{region:'jp',market:'OCG',name,rows:a}],singles,new Map([['OCG|complete file: story of white',5907]]),new Map([[5,8],[6,42]]));
 assert.equal(get([...rows,...extra]).length,1);
 assert.equal(get(rows).length,0);
 assert.equal(get([rows[0],['Card','Quarter Century Secret Rare',1,'CF01-JPS02',{id:5}],...extra]).length,0);
 assert.equal(get([rows[0],['Card','Quarter Century Secret Rare',1,code,{id:99}],...extra]).length,0);
});
test('floors for an entire otherwise unsold group need trade calibration and carry provenance',()=>{
 const {data,catalog}=sample();
 const rows=['common','super rare'].map((g,i)=>({key:'f'+i,id:55,code:'J-JP001',g}));
 for(const row of rows)catalog.codes.set(row.key,{...r,...row});
 data.finishes=[{rows,amounts:[],lows:[1.1,1.9],ids:[12,13]}];
 const refs={},estimates=refineFinishes(data,catalog,model,refs);
 assert.equal(refs['q|b|f0'],'CM-ASK-GROUP:12+13');
 assert.ok(estimates.f1[0]>estimates.f0[0]);
 assert.deepEqual(refineFinishes({...data,sales:new Map()},catalog,model),{});
 data.prices.f0=[null,3.8];
 assert.deepEqual(refineFinishes(data,catalog,model),{});
});

test('ungraded guide groups store an adjusted floor without assuming a common or recording a sale',()=>{
 const {data,catalog}=sample();
 const key='ocg|cm|6666|new title|1|0';
 data.missing.set(key,100);
 const r=estimateAsks(data,catalog,model)[key];
 assert.deepEqual(r.slice(1),[null,1.5,'checklist',12]);
 assert.ok(r[0]>1.5*model.usd&&r[0]<3*model.usd);
 assert.equal(data.prices[key],undefined);
 data.prices[key]=[null,8];
 assert.equal(estimateAsks(data,catalog,model)[key],undefined);
});
