// GPL-3.0-only. The public singles file has no rarity field. A set of
// prices is evidence about the group, never proof about a specific finish.
import {printId,grade,label,printingName,japaneseTitle,clamp,positive,predict,vintage} from './valuation.mjs';

import {askIndex} from './indicators.mjs';

const order=['common','short print','normal parallel rare','millennium rare','rare','rare parallel rare',
 'gold rare','super rare','super parallel rare','ultra rare','millennium ultra rare','ultra parallel rare',
 'secret rare','secret parallel rare','gold secret rare','premium gold rare',"collector's rare",
 'ultimate rare','extra secret rare','secret red','secret blue','ghost rare','prismatic secret rare',
 'quarter century secret rare','20th secret rare'];
// Generic tokens do not have a one-to-one name in either catalogue.
export const checklistName=n=>n&&!/^token(?:$| \()/.test(n);
const add=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x)};

// CF01 includes four extra cards in a second illustration. They have
// their own number, in addition to the unnumbered change of treatment.
const albumNames=new Map([
 ['CF01-JP005',['dogmatika maximus','maximus the dogmatist']],
 ['CF01-JP014',['tri-brigade shuraig the ominous omen','tri-brigade shurai the ominous omen']],
 ['CF01-JP020',['dogmatika ashiyan','dogmatika ashiya']],
 ['CF01-JP157',['tri-brigade (card)','tri-brigade']],
 ['CF01-JP160',['tri-brigade arms bucephalus ii','tri-brigade arms "bucephalus ii"']]
]);
const albumBonus=new Map([[11,1],[66,2],[48,3],[138,4]]);
function albumPair(rows){
 if(rows.length!==2)return false;
 const ultra=rows.find(r=>r.g==='ultra rare'),foil=rows.find(r=>r.g==='quarter century secret rare');
 const n=albumBonus.get(Number(ultra?.code?.slice(7)));
 return n&&/^CF01-JP\d{3}$/.test(ultra.code)&&foil?.code==='CF01-JPS0'+n;
}
const quarterly='quarter century secret rare';
function artworkList(expansion,rows,list){
 if(!list||list.length<4||list.length>14)return false;
 const grades=rows.map(r=>r.g),all=arr=>arr.every(g=>grades.includes(g));
 const set=(size,pattern)=>rows.every(r=>pattern.test(r.code)&&r.p.rows.length===size);
 if(expansion===5200)return rows.length===5&&list.length===7&&set(320,/^SLF1-JP\d{3}$/)&&
   all(['normal parallel rare','ultra rare','ultimate rare','secret rare','prismatic secret rare']);
 if(rows.length!==3||!grades.includes('secret rare'))return false;
 const basic=grades.some(g=>g==='ultra rare'||g==='super rare');
 if(expansion===4539)return list.length===5&&set(144,/^PAC1-JP\d{3}$/)&&
   grades.includes('prismatic secret rare')&&(basic||grades.includes('normal parallel rare'));
 return expansion===6061&&set(300,/^QCAC-JP\d{3}$/)&&grades.includes(quarterly)&&basic;
}
// The basic finish is the only one with a single artwork. Compare the
// remaining art treatments by the centre of each tier. Never bind a price
// to an individual illustration or treat these as training labels.
export function artworkTiers(values,count=3){
 const v=values.slice().sort((a,b)=>a-b);
 if(v.length<3||v.length>14||v.some(x=>!positive(x)))return;
 const mid=1+Math.floor((v.length-1)/2);
 const center=a=>Math.exp(middle(a.map(Math.log)));
 if(count===5){
  // Selection 5 has two Normal Parallel and two Ultra treatments in
  // addition to Secret, Ultimate and Prismatic. Some names have very
  // thin trading. Use broader tiers for incomplete evidence.
  if(v.length<4||v.length>7)return;
  const offset=v.length===7?2:1;
  return [center(v.slice(0,offset)),center(v.slice(offset,mid+1)),v[mid],v.at(-2),v.at(-1)];
 }
 return [v[0],center(v.slice(1,mid)),center(v.slice(mid))];
}

export function finishGroups(products,singles,exp,offers,sales){
 const groups=[],lookup=new Map(),sets=new Map();
 for(const x of singles)add(lookup,x.idExpansion+'|'+printingName(x.name),x);
 for(const p of products)if(p.region==='jp'&&p.market==='OCG'){
  const id=exp.get('OCG|'+japaneseTitle(p.name));
  if(id)add(sets,id,p);
 }
 for(const [expansion,arr] of sets){
  const names=new Map();
  for(const p of arr)for(const [name,g,,code,info] of p.rows){
   const id=info?.id||label(name),artId=info?.artId;
   add(names,printingName(name),{p,id,artId,code,g:grade(g),key:printId('OCG',id,code,g)});
  }
  for(const [n,all] of names){
   const album=expansion===5907&&all.every(r=>r.p.rows.length===202&&r.code?.startsWith('CF01-JP'));
   const alias=album&&albumNames.get(all[0].code);
   const name=alias?.[0]===n?alias[1]:n;
   const list=lookup.get(expansion+'|'+name);
   // A +1 Bonus Pack can repeat a subset of the very same issues.
   // Require the complete checklist on at least one product. Never join
   // partial checklists to manufacture a complete one.
   const rows=[...new Map(all.map(r=>[r.key,r])).values()];
   const variants=artworkList(expansion,rows,list);
   if(!list||rows.length<(album?1:2)||rows.length>7||!variants&&rows.length!==list.length||!checklistName(n))continue;
   const sources=new Map();
   for(const r of all)add(sources,r.p,r.key);
   const sets=[...sources.values()];
   if(!sets.some(a=>a.length===rows.length)||sets.some(a=>new Set(a).size!==a.length))continue;
   const a=rows[0];
   if(!a.id||!a.code||(/-[A-Z]{2}\d/i.test(a.code)&&!/-JP/i.test(a.code)))continue;
   const mixed=album&&albumPair(rows);
   if(all.some(r=>r.id!==a.id||!mixed&&(r.code!==a.code||r.artId!==a.artId)||
         !order.includes(r.g)))continue;
   if(new Set(rows.map(r=>r.g)).size!==rows.length||new Set(list.map(x=>x.idProduct)).size!==list.length)continue;
   if(new Set(list.map(x=>x.idMetacard).filter(Boolean)).size>1)continue;
   const amounts=list.map(x=>+offers.get(x.idProduct)).filter(positive).sort((a,b)=>a-b);
   const missing=list.filter(x=>!positive(+offers.get(x.idProduct))).map(x=>sales?.get(x.idProduct));
   const lows=missing.every(row=>row?.idCategory===5&&positive(row.low))?missing.map(row=>row.low):[];
   if(!amounts.length&&!lows.length||variants&&amounts.length<3)continue;
   if(rows.length===1&&!alias&&Number.isInteger(a.id))continue;
   rows.sort((a,b)=>order.indexOf(a.g)-order.indexOf(b.g));
   groups.push({rows:rows.map(({p,...r})=>r),amounts,lows,variants,ids:list.map(x=>x.idProduct)});
  }
 }
 const seen=new Map();
 for(const x of groups)for(const r of x.rows)add(seen,r.key,x);
 return groups.filter(x=>x.rows.every(r=>seen.get(r.key).length===1));
}
const middle=a=>{
 const s=a.slice().sort((x,y)=>x-y);
 return (s[Math.floor(s.length/2)]+s[Math.floor((s.length-1)/2)])/2;
};
const blend=(a,b,f)=>a+(b-a)*f;
const pair=g=>['ultimate rare','secret rare',"collector's rare"].includes(g)?'foil':
 ['ghost rare','prismatic secret rare','quarter century secret rare','20th secret rare'].includes(g)?'premium':g;
const round=n=>Math.max(.01,Math.round(n*1e4)/1e4);

export function refineFinishes(data,catalog,model,refs={}){
 const out={},ratios=new Map(),groups=[];
 const ask=askIndex(data,catalog,model.year);
 for(const {rows,amounts,lows=[],variants,ids=[]} of data.finishes||[]){
  if(rows.some(r=>!catalog.codes.has(r.key)||data.prices[r.key]||data.adjusted?.[r.key]||data.hints[r.key]))continue;
  // A complete set of calibrated floors can inform missing grades.
  // Never use them to train the bias term, and discount them more than
  // completed sales. Prefer actual prices in groups with extra artwork.
  let comparable=amounts,kind=variants?'CM-ART':'CM-GROUP',weight=variants?.36:.16;
  if(variants){
   comparable=artworkTiers(amounts,rows.length);
   if(!comparable)continue;
   if(amounts.length<ids.length)weight=rows.length===5?.58:.48;
  }else if(lows.length&&lows.length+amounts.length===rows.length){
   // The floor is not labelled with a grade either. The median across
   // the candidate grades avoids circular assignment.
   const predicted=lows.map(low=>rows.map(r=>ask(catalog.codes.get(r.key),low,1)?.adjustedFloor));
   if(predicted.every(a=>a.every(positive))){
    comparable=amounts.concat(predicted.map(middle)).sort((a,b)=>a-b);
    kind='CM-ASK-GROUP';
    weight=amounts.length?.43:.56;
   }
  }
  if(!comparable.length)continue;
  const full=rows.length===comparable.length,observed=comparable.map(n=>Math.log(n));
  const stats=rows.map(({key,g,id,code},i)=>{
   const {set,year}=catalog.codes.get(key);
   const prior=Math.log(predict(model,'OCG',id,g,set,year,catalog.levels[id],code));
   const bins=[g,vintage(year,model.year)+'|'+g,set+'|'+g];
   // Similar high finishes can trade in either order. Pull each towards
   // the geometric centre of the adjacent finishes in that family.
   const peers=full&&observed.filter((_,j)=>pair(rows[j].g)===pair(g));
   const anchor=full?blend(observed[i],middle(peers),.48):null;
   if(full&&comparable===amounts&&rows.length>1)for(const k of bins)add(ratios,k,anchor-prior);
   return {key,prior,bins,anchor};
  });
  groups.push({stats,observed,full,weight});
  if(ids.length)for(const {key} of stats)refs['q|b|'+key]=kind+':'+ids.join('+');
 }
 let complete=0,partial=0;
 for(const {stats,observed,full,weight} of groups){
  for(const r of stats){
   // Estimate bias using only complete groups. Never use these estimates
   // as observations when fitting the main model or refreshing a feed.
   let bias=0;
   for(const k of r.bins){
    const peers=ratios.get(k);
    if(peers?.length>=6)bias=blend(bias,middle(peers),peers.length/(peers.length+8));
   }
   r.adjusted=r.prior+clamp(bias,-Math.log(20),Math.log(20));
  }
  if(full)complete++;
  else partial++;
  // With missing listings we cannot align ranks. Use a small, bounded
  // group adjustment based on the nearest plausible predicted amounts.
  const shift=full?0:middle(observed.map(x=>stats.map(r=>x-r.adjusted)
    .sort((a,b)=>Math.abs(a)-Math.abs(b))[0]));
  for(const {key,adjusted,anchor} of stats){
   const estimate=full?anchor+clamp(adjusted-anchor,-Math.log(4),Math.log(4))*weight:
    adjusted+clamp(shift,-Math.log(3),Math.log(3))*(observed.length===1?.26:.48);
   out[key]=[round(Math.exp(estimate)*model.usd),null,round(Math.exp(middle(observed))),'checklist',stats.length];
  }
 }
 if(groups.length)console.log('Japanese groups, estimates only',{complete,partial});
 return out;
}
