// GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {magazine,limitedArt} from './magazines.mjs';
import {printId} from './valuation.mjs';

function vJump(edit=()=>{}){
 const rows=[],singles=[],sales=new Map();
 function add(code,name,item,id=1000+item,g='Ultra Rare',listing=name){
  rows.push([name,g,1,code,{id}]);
  singles.push({name:listing,idProduct:item,idCategory:5,idExpansion:6051});
  sales.set(item,{idCategory:5,avg30:1,avg7:2,avg:3,low:.8});
 }
 add('VJ-01','Garnecia Elefantis',812093);
 add('VJMP-JP017','Elemental HERO Stratos',812109);
 add('VJMP-JP101','Infernity Patriarch',812193);
 add('VJMP-JP220','Green Ninja',812316);
 add('VJMP-JP064','Slifer the Sky Dragon',812156,10000020);
 add('VJMP-JP116','Slifer the Sky Dragon',812208,10000020,'Kaiba Corporation Rare');
 add('VJMP-JP272','Sandwich Day',300,50,'Ultra Rare','Drawbread');
 add('VJMP-JP281','Ambiguous',301);
 add('VJMP-JP282','Ambiguous',302);
 add('VJMP-JP283','Ask only',303);
 add('VJMP-JP284','Book',304);
 add('VJMP-JP285','Covered',305);
 sales.get(812156).avg30=7;
 sales.set(303,{idCategory:5,low:3});
 sales.get(304).idCategory=10;
 for(let i=0;i<248;i++)add('VJC-'+String(i).padStart(3,'0'),'Title '+i,i+1);
 singles.push({idProduct:309,idCategory:5,idExpansion:6051,name:'Stage of Destiny'});
 sales.set(309,{idCategory:5,avg7:8});
 const prices={'ocg|1305|VJMP-JP285|ultra rare':[null,20]},refs={},missing=new Map();
 const cards=[{name:'Stage of Destiny',id:42232157}];
 const sets=[{region:'jp',market:'OCG',name:'V Jump promotional cards',rows}];
 edit({rows,singles,sets,cards});
 magazine(cards,sets,singles,sales,prices,refs,missing);
 return {prices,refs,missing};
}
test('V Jump revalidates the Japanese roster, handles reprints and never treats asks as sales',()=>{
 const {prices,missing,refs}=vJump();
 assert.deepEqual(prices['ocg|50|VJMP-JP272|ultra rare'],[null,1]);
 assert.equal(refs['q|ocg|10000020|VJMP-JP064|ultra rare'],'CM:812156');
 assert.equal(refs['q|ocg|10000020|VJMP-JP116|kaiba corporation rare'],'CM:812208');
 assert.deepEqual(prices['ocg|10000020|VJMP-JP064|ultra rare'],[null,7]);
 assert.deepEqual(prices['ocg|42232157|VJMP-JP290|ultra rare'],[null,8]);
 assert.deepEqual([...missing],[['ocg|1303|VJMP-JP283|ultra rare',303]]);
 assert.equal(Object.keys(prices).some(k=>/VJMP-JP28[1234]/.test(k)),false);
 assert.deepEqual(prices['ocg|1305|VJMP-JP285|ultra rare'],[null,20]);
 assert.equal(vJump(x=>x.cards[0].name='Different').prices['ocg|42232157|VJMP-JP290|ultra rare'],undefined);
});
test('V Jump rejects changed anchors, mixed rosters, duplicate codes and reused market IDs',()=>{
 for(const edit of [x=>x.singles[0].name='Changed',x=>x.sets.push(x.sets[0]),
  x=>x.singles.push(x.singles[5]),x=>x.rows.push(x.rows[5]),x=>x.singles[2].idExpansion=5]){
  const {refs,missing}=vJump(edit);
  assert.deepEqual(refs,{});
  assert.equal(missing.size,0);
 }
});
function limited(edit=()=>{}){
 const qc=new Map([[1,803842],[2,803843],[5,803844],[6,803845],[7,803846],[10,803847],
  [12,805485],[14,803848],[17,803849],[18,803850],[23,803851],[25,805486]]);
 const rows=[],singles=[],offers=new Map();
 for(let i=1;i<=25;i++){
  const name='Subject '+i,code='QCLP-JP'+String(i).padStart(3,'0');
  for(const [item,g,v] of [[803766+i,null,30],[803791+i,'Ultra Rare',3],[803816+i,'Secret Rare',5],
    [qc.get(i),'Quarter Century Secret Rare',12]]){
   if(!item)continue;
   if(g)rows.push([name,g,1,code,{id:i}]);
   singles.push({name,idProduct:item,idCategory:5,idExpansion:5981});
   if(item!==803767)offers.set(item,v);
  }
 }
 const paired=new Map(),missing=new Map(),refs={};
 edit({rows,singles});
 limitedArt([{market:'OCG',region:'jp',name:'Quarter Century Limited Pack',rows}],singles,offers,paired,missing,refs);
 return {paired,missing,refs};
}
test('QCLP keeps original-layout and current-layout Japanese Ultras as separate comparisons',()=>{
 const {paired,missing,refs}=limited();
 const key=printId('OCG',2,'QCLP-JP002','Ultra Rare');
 assert.equal(paired.size,86);
 assert.deepEqual(paired.get(key),[3,1]);
 assert.deepEqual(paired.get(key+'|classic'),[30,1]);
 assert.equal(refs['q|b|'+key+'|classic'],'CM-LAYOUT:803768');
 assert.deepEqual([...missing],[['ocg|1|QCLP-JP001|ultra rare|classic',803767]]);
});
test('QCLP invalidates the whole block after a change to any subject, expansion, grade or code',()=>{
 for(const edit of [x=>x.singles[86].name='Changed',x=>x.singles[80].idExpansion=9,
  x=>x.rows[61][1]='Rare',x=>x.rows[59][3]='QCLP-KR025',x=>x.singles[8].idProduct=x.singles[0].idProduct]){
  const {paired,missing,refs}=limited(edit);
  assert.equal(paired.size+missing.size+Object.keys(refs).length,0);
 }
});
