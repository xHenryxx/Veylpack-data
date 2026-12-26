// GPL-3.0-only. A current asking price is not proof of a trade.
// Learn the median log premium on unambiguous EUR sales with a known
// listing floor, then combine the adjusted floor with the independent
// prediction for the same issue. No imputed prices enter either fit.
import {family,vintage,positive,clamp,predict,label,grade,printId,printingName} from './valuation.mjs';

const limits=[.04,.10,.25,.5,1,2,5,10,25,50,100,Infinity];
function groups(r,low,year){
 const range=r.region+'|'+limits.findIndex(n=>low<n);
 // A guide-only subject has neither a verified grade nor an age yet.
 if(!r.g)return [range];
 return [range,range+'|family:'+family(r.g),range+'|age:'+vintage(r.year,year)];
}
const round=n=>Math.max(.0001,Math.round(n*1e4)/1e4);
export function askIndex(data,catalog,year,excluded=()=>false){
 const ratios=new Map(),sales=data.sales;
 const seen=new Set(),dupes=new Set();
 if(sales)for(const [key] of catalog.codes){
  const id=data.refs['q|'+key]?.match(/(?:^|\+)CM:(\d+)$/)?.[1];
  if(!id)continue;
  if(seen.has(id))dupes.add(id);
  seen.add(id);
 }
 if(sales)for(const [key,r] of catalog.codes){
  if(excluded(key))continue;
  const price=data.prices[key]?.[1],id=data.refs['q|'+key]?.match(/(?:^|\+)CM:(\d+)$/)?.[1];
  if(!id||dupes.has(id)||!positive(price))continue;
  const row=sales.get(+id);
  if(row?.idCategory!==5||!positive(row.low))continue;
  for(const k of groups(r,row.low,year)){
   if(!ratios.has(k))ratios.set(k,[]);
   ratios.get(k).push(Math.log(price/row.low));
  }
 }
 const scales=new Map();
 for(const [k,a] of ratios)if(a.length>=12){
  a.sort((x,y)=>x-y);
  const mid=(a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2;
  scales.set(k,[mid,a.length]);
 }
 return (r,low,prior)=>{
  if(!positive(low)||!positive(prior))return;
  let shift=0,count=0;
  for(const group of groups(r,low,year)){
   const bin=scales.get(group);
   if(!bin)continue;
   const [premium,n]=bin;
   // Partial pooling: a small family or vintage needs support from
   // nearby listings. A tiny sample cannot set the scale by itself.
   shift+=(premium-shift)*n/(n+30);
   count=Math.max(count,n);
  }
  if(!count)return;
  const weight=low<.25 ? .35 : .55;
  const ratio=clamp(low*Math.exp(shift)/prior,.1,10);
  return {eur:prior*ratio**weight,peers:count,adjustedFloor:low*Math.exp(shift)};
 };
}

export function estimateAsks(data,catalog,model){
 const out={};
 if(!data.sales||!data.missing?.size)return out;
 const estimate=askIndex(data,catalog,model.year);
 for(const [key,id] of data.missing){
  const sale=data.sales.get(id),r=catalog.codes.get(key);
  if(!id||data.prices[key]||data.hints[key]||data.adjusted[key]||
     sale?.idCategory!==5||!positive(sale.low))continue;
  // The client must still validate roster, grade, cardinality and local
  // prior. This stores only the calibrated offer, never a sale.
  if(!r&&key.startsWith('ocg|cm|')){
   const result=estimate({region:'OCG'},sale.low,sale.low);
   if(result)out[key]=[round(result.adjustedFloor*model.usd),null,sale.low,'checklist',result.peers];
   continue;
  }
  if(!r)continue;
  const prior=predict(model,r.region,r.id,r.g,r.set,r.year,catalog.levels[r.id],r.code);
  const result=estimate(r,sale.low,prior);
  if(result)out[key]=[round(result.eur*model.usd),null,sale.low,'checklist',result.peers];
 }
 return out;
}

// Older OCG catalogues stored English numbers for a subset of structure
// decks. Only use the Japanese price as a comparable where both verified
// rosters have the same passcode, name, release title, and treatment.
// This never creates an observed JP price for an English serial.
export function structurePeers(products,prices){
 const byTitle=Map.groupBy(products,p=>label(p.name)),result=new Map();
 for(const [name,sets] of byTitle){
  if(!name.startsWith('structure deck: '))continue;
  const target=sets.filter(p=>p.market==='OCG'&&p.region==='jp');
  const source=sets.filter(p=>p.market==='TCG'&&p.region==='en');
  if(source.length!==1||target.length!==1)continue;
  const same=([n,g,,,meta])=>[meta?.id,printingName(n),grade(g)].join('|');
  const english=Map.groupBy(source[0].rows,same),japanese=Map.groupBy(target[0].rows,same);
  for(const [k,a] of english){
   const b=japanese.get(k);
   if(a.length!==1||b?.length!==1)continue;
   const [,g,,code,info]=a[0],local=b[0][3];
   if(!info?.id||!/^SD[A-Z0-9]{1,2}-EN\d{3}$/.test(code)||!/^SD[A-Z0-9]{1,2}-JP\d{3}$/.test(local))continue;
   const jp=printId('OCG',info.id,local,g),mapped=printId('OCG',info.id,code,g);
   if(prices[mapped]||!positive(prices[jp]?.[1]))continue;
   result.set(mapped,[prices[jp][1],1]);
  }
 }
 return result;
}
