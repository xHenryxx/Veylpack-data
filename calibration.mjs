// GPL-3.0-only. Separate same-SKU market observations from weaker evidence.
import {label,printId,positive,clamp} from './valuation.mjs';
const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
const median=a=>{
 const v=a.slice().sort((x,y)=>x-y),i=Math.floor(v.length/2);
 return v.length%2?v[i]:(v[i-1]+v[i])/2;
};
const blend=(a,b,w)=>a**(1-w)*b**w;
const round=n=>Math.max(.01,Math.round(n*1e4)/1e4);
function byChecklist(cards,products,singles,guide){
 // Some game/book promos have no sealed catalogue entry. Only use the
 // complete multiset, unique in BOTH databases. Never infer grade by order.
 const sets=new Map(),cm=new Map(),catalog=new Map(),matches=new Map(),byName=new Map();
 const fingerprint=rows=>rows.map(x=>label(x.name)).sort().join('\n');
 for(const x of singles)add(cm,x.idExpansion,x);
 const amount=new Map(guide.map(x=>[x.idProduct,[x.avg,x.avg7,x.avg30].filter(positive)]));
 for(const rows of cm.values())if(rows.length>=3)add(catalog,fingerprint(rows),rows);
 for(const c of cards)for(const r of c.card_sets||[]){
  const group=/^SJCS?-/.test(r.set_code)?'SJC':label(r.set_name);
  add(sets,'TCG|'+group,{name:c.name,key:printId('TCG',c.id,r.set_code,r.set_rarity)});
 }
 for(const p of products)if(p.market!=='MD'){
  const group=p.market+'|'+label(p.name);
  if(sets.has(group))continue;
  const rows=p.rows.map(([name,g,,code,info])=>({name,key:g&&code&&info?.id&&printId(p.market,info.id,code,g)}));
  sets.set(group,rows);
 }
 for(const rows of sets.values())if(rows.length>=3)add(byName,fingerprint(rows),rows);
 for(const [k,checklists] of byName){
  const found=catalog.get(k);
  if(found?.length!==1)continue;
  // A bilingual checklist can be published under both the game and promo
  // titles. Collapse these only if every card, issue number and grade agree.
  // Regional sibling prices are still comparables, never direct joins.
  const signature=rows=>rows.map(r=>r.key&&r.key.replace(/^ocg\|/,'').replace(/-(?:EN|JP)(?=\d)/,'-')).sort().join('\n');
  if(checklists.length!==1&&(!checklists.every(a=>a.every(r=>r.key))||new Set(checklists.map(signature)).size!==1))continue;
  const names=new Map();
  for(const x of found[0])add(names,label(x.name),x);
  for(const {key,name} of new Map(checklists.flat().map(x=>[x.key,x])).values()){
   const rows=names.get(label(name));
   if(!key||rows?.length!==1)continue;
   const observations=amount.get(rows[0].idProduct);
   if(observations?.length)add(matches,key,median(observations));
  }
 }
 return matches;
}
// Broad, rounded comparison intervals in USD, manually reviewed 2026-12-26.
// Historical sales and graded examples inform comparables, never a current
// raw-card quote. See SOURCES.md. An actual matching market quote always wins.
const saleBands={
 '61802346|YDB1-EN001|super rare':[7,16],
 '69015963|SJC-EN001|ultra rare':[4300,8000],
 '81059524|SJC-EN002|ultra rare':[6500,10000],
 '55713623|SJC-EN003|ultra rare':[7000,8000],
 '57728570|SJCS-EN004|ultra rare':[14000,19000],
 '75500286|SJCS-EN005|ultra rare':[7500,15000],
 '78700060|SJCS-EN006|ultra rare':[5000,7100],
 '88643579|SJCS-EN007|ultra rare':[2000,3500],
 '54343893|DDY1-EN001|ultra rare':[1200,1800],
 '75500286|PT03-EN001|ultra rare':[4000,5000],
 '63468625|WQ11-EN001|secret rare':[1100,1500],
 '26593852|DTP1-EN031|duel terminal rare parallel rare':[800,1300],
 '91932350|DTP1-EN027|duel terminal normal parallel rare':[125,240],
 '30757396|YCSW-EN004|super rare':[1700,3300],
 '33508719|TP2-001|ultra rare':[1200,2000]
};
const bucket=n=>n<=1?0:n<=5?1:n<=20?2:n<=100?3:n<=500?4:n<=1000?5:6;
export function calibrate(data,cards,products,singles,guide,fx){
 const linked=byChecklist(cards,products,singles,guide),pairs=new Map();
 const {prices,refs}=data;
 const prior={},adjusted={};
 for(const c of cards)for(const s of c.card_sets||[]){
  const k=printId('TCG',c.id,s.set_code,s.set_rarity),raw=+s.set_price;
  if(!positive(raw))continue;
  const observed=prices[k]?.[0];
  if(positive(observed)&&refs['q|'+k]?.startsWith('CSV:')){
   add(pairs,bucket(raw),observed/raw);
  }
  prior[k]=raw;
 }
 const scale=Array.from({length:7},(_,i)=>{
  const comparable=pairs.get(i)||[];
  const more=comparable.length<20?[...(pairs.get(i-1)||[]),...(pairs.get(i+1)||[])]:[];
  const ratios=comparable.concat(more);
  return [ratios.length?median(ratios):1,ratios.length];
 });
 for(const [key,ref] of Object.entries(refs)){
  if(!ref.startsWith('YGO'))continue;
  const k=key.slice(2);
  if(prices[k]?.[1]&&ref.includes('+CM:')){
   prices[k][0]=null;
   refs[key]=ref.slice(4);
  }else{
   delete prices[k];delete refs[key];
  }
 }
 const candidates=new Set([...Object.keys(prior),...Object.keys(saleBands),...linked.keys()]);
 for(const key of candidates){
  if(prices[key]||data.hints[key])continue;
  const ygo=prior[key]||null,list=linked.get(key),cm=list?.length===1?list[0]:null;
  const [ratio,n]=scale[bucket(ygo)];
  let usd=ygo&&n?ygo*ratio:null,method='paired',count=n;
  if(cm){
   const peer=cm*fx.USD;
   usd=usd?blend(clamp(usd,peer/4,peer*4),peer,.80):peer;
   method='checklist';count=1;
  }
  if(saleBands[key]){
   const [lo,hi]=saleBands[key],mid=Math.sqrt(lo*hi);
   usd=usd?blend(mid,clamp(usd,lo,hi),.35):mid;
   method='historical';count=0;
  }
  if(positive(usd))adjusted[key]=[round(usd),ygo,cm,method,count];
 }
 for(const [k,[eur,peers]] of data.paired||[])if(!prices[k]&&positive(eur))
  adjusted[k]=[round(eur*fx.USD),null,round(eur),'checklist',peers];
 console.log('Set reference pairs',scale.map(([r,n])=>[round(r),n]));
 return {...data,adjusted};
}
