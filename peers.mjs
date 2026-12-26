// GPL-3.0-only. The public singles file has no rarity field. A set of
// prices is evidence about the group, never proof about a specific finish.
import {printId,grade,label,printingName,japaneseTitle,clamp,positive,predict,vintage} from './valuation.mjs';

const order=['common','short print','normal parallel rare','millennium rare','rare','rare parallel rare',
 'gold rare','super rare','super parallel rare','ultra rare','millennium ultra rare','ultra parallel rare',
 'secret rare','secret parallel rare','gold secret rare','premium gold rare',"collector's rare",
 'ultimate rare','extra secret rare','secret red','secret blue','ghost rare','prismatic secret rare',
 'quarter century secret rare','20th secret rare'];
// Generic tokens do not have a one-to-one name in either catalogue.
export const checklistName=n=>n&&!/^token(?:$| \()/.test(n);
const add=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x)};

export function finishGroups(products,singles,exp,offers){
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
   const list=lookup.get(expansion+'|'+n);
   // A +1 Bonus Pack can repeat a subset of the very same issues.
   // Require the complete checklist on at least one product. Never join
   // partial checklists to manufacture a complete one.
   const rows=[...new Map(all.map(r=>[r.key,r])).values()];
   if(rows.length<2||rows.length>7||rows.length!==list?.length||!checklistName(n))continue;
   const sources=new Map();
   for(const r of all)add(sources,r.p,r.key);
   const sets=[...sources.values()];
   if(!sets.some(a=>a.length===rows.length)||sets.some(a=>new Set(a).size!==a.length))continue;
   const a=rows[0];
   if(!a.id||!a.code||(/-[A-Z]{2}\d/i.test(a.code)&&!/-JP/i.test(a.code)))continue;
   if(all.some(r=>r.id!==a.id||r.code!==a.code||r.artId!==a.artId||
         !order.includes(r.g)))continue;
   if(new Set(rows.map(r=>r.g)).size!==rows.length||new Set(list.map(x=>x.idProduct)).size!==rows.length)continue;
   if(new Set(list.map(x=>x.idMetacard).filter(Boolean)).size>1)continue;
   const amounts=list.map(x=>+offers.get(x.idProduct)).filter(positive).sort((a,b)=>a-b);
   if(!amounts.length)continue;
   rows.sort((a,b)=>order.indexOf(a.g)-order.indexOf(b.g));
   groups.push({rows:rows.map(({p,...r})=>r),amounts});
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

export function refineFinishes(data,catalog,model){
 const out={},ratios=new Map(),groups=[];
 for(const {rows,amounts} of data.finishes||[]){
  if(rows.some(r=>!catalog.codes.has(r.key)||data.prices[r.key]||data.adjusted?.[r.key]||data.hints[r.key]))continue;
  const full=rows.length===amounts.length,observed=amounts.map(n=>Math.log(n));
  const stats=rows.map(({key,g,id,code},i)=>{
   const {set,year}=catalog.codes.get(key);
   const prior=Math.log(predict(model,'OCG',id,g,set,year,catalog.levels[id],code));
   const bins=[g,vintage(year,model.year)+'|'+g,set+'|'+g];
   // Similar high finishes can trade in either order. Pull each towards
   // the geometric centre of the adjacent finishes in that family.
   const peers=full&&observed.filter((_,j)=>pair(rows[j].g)===pair(g));
   const anchor=full?blend(observed[i],middle(peers),.48):null;
   if(full)for(const k of bins)add(ratios,k,anchor-prior);
   return {key,prior,bins,anchor};
  });
  groups.push({stats,observed,full});
 }
 let complete=0,partial=0;
 for(const {stats,observed,full} of groups){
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
   const estimate=full?anchor+clamp(adjusted-anchor,-Math.log(4),Math.log(4))*.16:
    adjusted+clamp(shift,-Math.log(3),Math.log(3))*(observed.length===1?.26:.48);
   out[key]=[round(Math.exp(estimate)*model.usd),null,round(Math.exp(middle(observed))),'checklist',stats.length];
  }
 }
 if(groups.length)console.log('Japanese groups, estimates only',{complete,partial});
 return out;
}
