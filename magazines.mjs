// GPL-3.0-only. The publisher groups V Jump promos under a single
// Japanese expansion. The same issue can also occur in a monthly subset.
import {label,grade,printingName,printId,positive} from './valuation.mjs';

const names=new Map([
 [263,['horned brute carnovorus','burial bicorn carnovorus']],
 [264,['endymion, the crescent magistus','endymion, the crescent of magistus']],
 [272,['sandwich day','drawbread']],
 [278,['dogmatika lawbringer','dogmatika chaplain']],
 [280,['magnet warrior omega plus','magnet warrior ω+']],
 [295,['evil dark lord - zorc','evil lord - zorc']]
]);
const late=[
 [289,19438484,'Ilios the Black Sun Dragon'],[290,42232157,'Stage of Destiny'],
 [291,24056179,'Capsule Monster Chess'],[295,73320394,'Evil Dark Lord - Zorc'],
 [298,88421252,'Counter Spell "Negate Attack"'],[299,65276253,'B.L.A.C.K. Parfait']
];
const dragon=new Map([
 ['VJMP-JP064',['ultra rare',812156]],
 ['VJMP-JP116',['kaiba corporation rare',812208]]
]);
const anchors=[
 ['VJ-01','Garnecia Elefantis',812093],
 ['VJMP-JP017','Elemental HERO Stratos',812109],
 ['VJMP-JP101','Infernity Patriarch',812193],
 ['VJMP-JP220','Green Ninja',812316]
];
export function magazine(cards,products,singles,sales,prices,refs,missing){
 const sets=products.filter(p=>p.region==='jp'&&p.market==='OCG'&&label(p.name)==='v jump promotional cards');
 if(sets.length!==1)return;
 const records=singles.filter(x=>x.idExpansion===6051&&x.idCategory===5);
 const byId=Map.groupBy(records,x=>x.idProduct);
 const catalogue=sets[0].rows,byCode=Map.groupBy(catalogue,r=>r[3]);
 if(catalogue.length<250||records.length<250||byId.size!==records.length||byCode.size!==catalogue.length)return;
 if(!anchors.every(([code,n,id])=>byCode.get(code)?.[0][0]===n&&byId.get(id)?.[0].name===n))return;
 const rows=catalogue.slice();
 const current=new Map(cards.map(c=>[c.id,printingName(c.name)]));
 for(const [suffix,id,n] of late){
  const code='VJMP-JP'+suffix;
  if(current.get(id)!==printingName(n))continue;
  const previous=byCode.get(code)?.[0];
  if(!previous)rows.push([n,'Ultra Rare',1,code,{id}]);
  else if(!previous[4]?.id&&previous[0]===n)rows[rows.indexOf(previous)]=[...previous.slice(0,4),{id}];
 }
 const printed=Map.groupBy(rows,row=>printingName(row[0]));
 const guides=Map.groupBy(records,x=>printingName(x.name));
 for(const [n,list] of printed){
  for(const [,g,,code,info] of list){
   if(!info?.id||!g||!/^(?:VJ-0[1-4]|VJC-(?:JP)?\d{3}|VJMP-JP\d{3})$/.test(code))continue;
   const alias=names.get(Number(code.slice(-3)));
   const variants=[n];
   if(alias?.[0]===n)variants.push(alias[1]);
   const possible=variants.flatMap(k=>guides.get(k)||[]);
   const separate=dragon.get(code);
   let issue;
   if(separate&&n==='slifer the sky dragon'&&info.id===10000020&&separate[0]===grade(g)){
    if(list.length!==2||possible.length!==2)continue;
    issue=possible.find(x=>x.idProduct===separate[1]);
   }else if(list.length===1&&possible.length===1)issue=possible[0];
   if(!issue)continue;
   const offer=sales.get(issue.idProduct);
   if(offer?.idCategory!==5)continue;
   const key=printId('OCG',info.id,code,g);
   if(prices[key])continue;
   const eur=[offer.avg30,offer.avg7,offer.avg].find(positive);
   if(eur){
    prices[key]=[null,eur];
    refs['q|'+key]='CM:'+issue.idProduct;
   }else if(positive(offer.low)&&!missing.has(key))missing.set(key,issue.idProduct);
  }
 }
}

// QCLP has one extra original-layout Ultra on each of the 25 subjects.
// These blocks have a reviewed mapping but no machine-readable finish
// field. Revalidate every ID, title and treatment before using a block,
// then keep these references as estimates until a labelled trade arrives.
const anniversary=new Map([[1,803842],[2,803843],[5,803844],[6,803845],[7,803846],[10,803847],
 [12,805485],[14,803848],[17,803849],[18,803850],[23,803851],[25,805486]]);
export function limitedArt(products,singles,offers,paired,missing,refs){
 const exact=products.filter(p=>p.market==='OCG'&&p.region==='jp'&&label(p.name)==='quarter century limited pack');
 if(exact.length!==1||exact[0].rows.length!==62)return;
 const cm=singles.filter(row=>row.idExpansion===5981&&row.idCategory===5);
 const byId=new Map(cm.map(x=>[x.idProduct,x])),series=Map.groupBy(exact[0].rows,r=>r[3]);
 if(cm.length!==87||byId.size!==87||series.size!==25)return;
 const verified=[];
 for(let i=1;i<=25;i++){
  const code='QCLP-JP'+String(i).padStart(3,'0'),rows=series.get(code);
  if(!rows||rows.length!==(anniversary.has(i)?3:2))return;
  const [name,,,,info]=rows[0],id=info?.id;
  if(!id||rows.some(r=>r[0]!==name||r[4]?.id!==id))return;
  const grades=new Set(rows.map(r=>grade(r[1])));
  const links=[['ultra rare',803791+i],['secret rare',803816+i],['ultra rare',803766+i,'|classic']];
  if(anniversary.has(i))links.push(['quarter century secret rare',anniversary.get(i)]);
  for(const [g,item,suffix=''] of links){
   const record=byId.get(item);
   if(!grades.has(g)||!record||printingName(record.name)!==printingName(name))return;
   verified.push([printId('OCG',id,code,g)+suffix,item]);
  }
 }
 for(const [key,item] of verified){
  const eur=offers.get(item);
  if(positive(eur)){
   paired.set(key,[eur,1]);
   refs['q|b|'+key]='CM-LAYOUT:'+item;
  }else if(!missing.has(key))missing.set(key,item);
 }
}
