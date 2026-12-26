// GPL-3.0-only. Training uses the public snapshots only.
import assert from 'node:assert/strict';
import {refineFinishes} from './peers.mjs';
import {guides} from './comparables.mjs';
import {amount,collectible,sealedGuide,features,penalties,grade,label,title,printId,looseId,qualifiedId,displayPiece,positive,demand,supply,
 vintage,predict,shopPrice,trophy,paidOffer,cardGems,gemEUR,productType,referenceUnit,unitId} from './valuation.mjs';
const round=n=>Math.round(n*1e4)/1e4;
const median=a=>{
 const v=a.slice().sort((x,y)=>x-y),i=Math.floor(v.length/2);
 return v.length%2?v[i]:(v[i-1]+v[i])/2;
};
const push=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x)};
function fit(samples){
 // Iteratively fit one categorical effect at a time. Penalize small cells
 // and downweight spikes over a factor of five from the previous prediction.
 const slots=penalties.map(()=>new Map()),res=new Float64Array(samples.length);
 const weight=new Float64Array(samples.length).fill(1);
 samples.forEach(({x,eur},i)=>{
  res[i]=Math.log(eur);
  x.forEach((v,j)=>push(slots[j],v,i));
 });
 const beta={};
 for(let pass=0;pass<14;pass++){
  if(pass>=2)for(let i=0;i<res.length;i++)weight[i]=Math.min(1,Math.log(5)/Math.abs(res[i]));
  for(const [j,m] of slots.entries())for(const [key,idx] of m){
   const old=beta[key]||0;
   let y=0,n=penalties[j];
   for(const i of idx){y+=weight[i]*(res[i]+old);n+=weight[i]}
   const next=y/n;
   beta[key]=next;
   for(const i of idx)res[i]+=old-next;
  }
 }
 for(const k in beta)beta[k]=round(beta[k]);
 return beta;
}
export function catalogRows(cards,products,year){
 const levels={},years={},rows=[],inventory=new Map(),byCode=new Map(),codes=new Map();
 for(const p of products){
  const set=label(p.name),y=Number(String(p.date||'').slice(0,4));
  if(y>=1996&&y<=year+1)years[p.market+'|'+set]=y;
  for(const [name,rarity,,code,info] of p.rows){
   const id=info?.id||label(name),g=grade(rarity);
   const key=code&&printId(p.market,id,code,g);
   const row={region:p.market,id,name,code,g,set,year:y,key:key||looseId(p.market,g,set,name)};
   rows.push(row);
   if(p.market==='MD')continue;
   if(key)push(byCode,key,row);
   if(!inventory.has(id))inventory.set(id,new Set());
   inventory.get(id).add(key||set+'|'+g);
  }
 }
 for(const c of cards){
  for(const s of c.card_sets||[]){
   const key=printId('TCG',c.id,s.set_code,s.set_rarity),set=label(s.set_name);
   if(codes.has(key))continue;
   const source=byCode.get(key);
   const matched=source?.find(r=>r.set===set)||source?.[0];
   const row={region:'TCG',id:c.id,name:c.name,code:s.set_code,g:grade(s.set_rarity),set,year:years['TCG|'+set]||matched?.year,key};
   codes.set(key,row);
   if(!matched)rows.push(row);
   if(!inventory.has(c.id))inventory.set(c.id,new Set());
   inventory.get(c.id).add(key);
  }
  const m=c.misc_info?.[0]||{};
  levels[c.id]=[demand(m.viewsweek,m.views),supply(inventory.get(c.id)?.size),m.md_rarity||'',
   parseInt(m.tcg_date)||0,parseInt(m.ocg_date)||0,c.type||'?',supply(Number(m.viewsweek||0)+1)];
 }
 for(const [k,list] of byCode)if(!codes.has(k))codes.set(k,list[0]);
 const volume={};
 for(const r of codes.values()){
  const k=r.region+'|'+r.set;
  volume[k]=(volume[k]||0)+1;
 }
 return {codes,levels,years,rows,volume};
}
function editions(prices,csv,codes,year){
 const ratios=new Map(),art=[],base=new Map();
 for(const [key,row] of codes){
  const first=prices[key+'|edition:1st']?.[0],repeat=prices[key+'|edition:unlimited']?.[0];
  if(first>=.1&&repeat>=.1){
   const value=first/repeat;
   push(ratios,'all',value);push(ratios,vintage(row.year,year),value);
  }
 }
 const first={};
 for(const [k,list] of ratios)if(list.length>=12)first[k]=round(median(list));
 const artKey=r=>[r.group,r.code,grade(r.rarity),label(r.label).replace(/\s+\(alternate art(?:work)?\)/,'')].join('|');
 for(const r of csv)if(r.rarity&&r.code&&!/alternate art/i.test(r.label)){
  for(const [k,n] of r.prices)base.set(artKey(r)+'|'+k,n);
 }
 for(const r of csv)if(r.rarity&&r.code&&/alternate art/i.test(r.label)){
  for(const [k,n] of r.prices){
   const other=base.get(artKey(r)+'|'+k);
   if(n>=.1&&other>=.1)art.push(n/other);
  }
 }
 return {first,alternate:art.length>=8?round(median(art)):1,artPairs:art.length,editionPairs:ratios.get('all')?.length||0};
}
export function unitStats(units,years,fx,year,excluded=new Set()){
 const peers=new Map(),byRegion=new Map(),dates={},result={},display={},displayCount={};
 for(const [k,y] of Object.entries(years)){
  const [region,set]=k.split('|');
  dates[region+'|'+title(set)]=y;
 }
 const keys=new Set(Object.keys(units).map(k=>k.replace(/^usd\|/,'')));
 for(const k of keys){
  if(k.includes('|edition:')||excluded.has(k))continue;
  const [name,kind]=k.replace(/^ocg\|/,'').split('|'),reg=k.startsWith('ocg|')?'OCG':'TCG';
  const eur=amount([units['usd|'+k],units[k]],fx.USD);
  if(!positive(eur))continue;
  const y=dates[reg+'|'+name],t=reg+'|'+kind;
  push(peers,t,eur);
  if(y)push(peers,t+'|'+vintage(y,year),eur);
  if(kind==='box'&&y>=year-5){
   const pack=k.replace(/\|box$/,'|pack'),n=amount([units['usd|'+pack],units[pack]],fx.USD);
   const discount=eur/(n*(reg==='OCG'?30:24));
   // Restrict the comparison to plausibly standard displays.
   if(n&&discount>=.60&&discount<=1.30)push(byRegion,reg,discount);
  }
 }
 for(const [k,list] of peers)result[k]=[round(median(list)),list.length];
 for(const [k,list] of byRegion)if(list.length>=8){display[k]=round(median(list));displayCount[k]=list.length}
 return {units:result,display,displayCount};
}
export function train(data,catalog,csv,fx,year,exclude=()=>false){
 const samples=[],awards=new Map(),prizes={};
 for(const [key,r] of catalog.codes){
  const eur=amount(data.prices[key],fx.USD);
  if(exclude(key))continue;
  const {region,id,g,set,year:y}=r;
  const award=region==='TCG'&&trophy(key.split('|')[1]);
  const comparison=eur||data.adjusted?.[key]?.[0]/fx.USD;
  if(award&&positive(comparison)){push(awards,award,comparison);push(awards,award+'|'+g,comparison)}
  if(!positive(eur))continue;
  samples.push({eur,x:features(region,id,g,set,y,catalog.levels[id],year,catalog.volume,key.split('|')[region==='TCG'?1:2])});
 }
 assert(samples.length>0&&positive(fx.USD)&&positive(fx.JPY));
 for(const [k,list] of awards)if(list.length>=3)prizes[k]=[round(median(list)),list.length];
 return {schema:1,prizes,guides:guides(),year,volume:catalog.volume,usd:fx.USD,jpy:fx.JPY,gem:gemEUR,training:samples.length,beta:fit(samples),
  ...unitStats(data.units,catalog.years,fx,year),...editions(data.prices,csv,catalog.codes,year)};
}

// Publish the fitted index as well as print estimates. Local-only variants
// can be priced with the same model without disclosing any local inventory.
export function valueCatalog(data,catalog,model,products){
 const values={'@model':model,...data.refs};
 const count={},issueValues=new Map();
 const individual=(region,code,set)=>!code&&region==='TCG'&&displayPiece(set)?
  amount([data.units['usd|'+unitId(region,set,'bundle')],data.units[unitId(region,set,'bundle')]],model.usd):null;
 const comparable=r=>individual(r.region,r.code,r.set)||collectible(model,r.region,r.code,r.g,r.set,r.name,catalog.levels[r.id],positive(adjustments[r.key]?.[0]))?.eur;
 for(const [id,p] of Object.entries(catalog.levels))values['c|'+id]=p;
 for(const [key,y] of Object.entries(catalog.years))values['y|'+key]=y;
 const adjustments={...refineFinishes(data,catalog,model),...data.adjusted};
 for(const [key,v] of Object.entries(adjustments))values['b|'+key]=v;
 for(const [key,n] of Object.entries(data.hints))values['h|'+key]=round(n);
 for(const [key,r] of catalog.codes){
  if(data.prices[key])continue;
  const {region,id,g,set,year}=r;
  const prediction=comparable(r)||data.hints[key]/model.usd||adjustments[key]?.[0]/model.usd||predict(model,region,id,g,set,year,catalog.levels[id],key.split('|')[region==='TCG'?1:2]);
  assert(positive(prediction),'Invalid print estimate');
  values['e|'+key]=Math.max(.01,round(prediction));
 }
 for(const g of ['MD N','MD R','MD SR','MD UR'])for(const f of ['Normal','Glossy','Royal']){
  if(f==='Royal'&&['MD N','MD R'].includes(g))continue;
  values['m|'+g+'|'+f]=round(cardGems(g,f));
 }
 for(const r of catalog.rows){
  const digit=r.region==='MD',direct=!digit&&(data.prices[qualifiedId(r.key,r.set,r.name)]||data.prices[r.key]);
  const n=digit?cardGems(r.g)*model.gem:direct?amount(direct,model.usd):
    values['e|'+r.key]||comparable(r)||predict(model,r.region,r.id,r.g,r.set,r.year,catalog.levels[r.id]);
  assert(positive(n),'Unvalued print '+r.key);
  if(!digit&&r.id)push(issueValues,r.region+'|'+r.id,n);
  const k=r.region+(digit?' acquisition':direct?' observed':' estimated');
  count[k]=(count[k]||0)+1;
 }
 for(const id of Object.keys(catalog.levels)){
  for(const market of ['TCG','OCG']){
   const issues=issueValues.get(market+'|'+id);
   if(!issues&&market==='OCG')continue;
   const n=issues?median(issues):predict(model,market,id,'common','',0,catalog.levels[id]);
   assert(positive(n),'Missing card valuation '+id);
   values['i|'+market+'|'+id]=[Math.max(.01,round(n)),issues?.length||0];
  }
 }
 // Public sealed-product estimates are fallbacks. The desktop engine uses
 // the exact selected slots/components when a recipe is available.
 for(const p of products){
  const region=p.market,type=p.components?'bundle':productType(p.name);
  const key=unitId(region,p.name,type),offer=shopPrice(p.name);
  if(region==='MD'){
   values['d|'+label(p.name)]=(paidOffer(p.name)/model.gem)||offer||(type==='deck'||p.rows.length>=40&&p.distribution==='preconstructed'?500:100);
  }else if(!data.units[key]&&!data.units['usd|'+key]){
   const full=p.distribution==='preconstructed'||type==='deck'||type==='prize'||type==='promo'&&p.rows.length<=3;
   let contents=0,size=0;
   for(const [raw,g,n,code,info] of p.rows){
    const id=info?.id||label(raw),k=code?printId(region,id,code,g):looseId(region,g,p.name,raw);
    const eur=amount(data.prices[qualifiedId(k,p.name,raw)]||data.prices[k],model.usd)||values['e|'+k]||individual(region,code,p.name)||collectible(model,region,code,g,p.name,raw,catalog.levels[id])?.eur||predict(model,region,id,grade(g),label(p.name),p.date,catalog.levels[id]);
    contents+=eur*(n||1);size+=(n||1);
   }
   if(!full&&size)contents=contents/size*Math.min(size,region==='TCG'?9:5);
   const est=sealedGuide(model,region,p.name,type)||sealedGuide(model,region,p.name,'bundle')||referenceUnit(model,region,type,p.date,full?size:0,contents);
   assert(positive(est.eur),'Unvalued product '+p.ref);
   values['p|'+p.ref]=Math.max(.01,round(est.eur));
  }
 }
 console.log('Valued records',count,'public products',products.length,'trained on',model.training);
 return values;
}
// Deterministic out-of-sample diagnostics for each publication. No prices
// are written to the log, only group counts and aggregate errors.
const holdout=k=>{
 let n=2166136261;
 for(const c of k)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;
 return n%5===0;
};
function summarize(ratios){
 const factors=ratios.map(x=>Math.max(x,1/x)).sort((a,b)=>a-b);
 if(!factors.length)return {n:0};
 assert(factors.every(positive));
 return {n:factors.length,bias:round(median(ratios)),medianFactor:round(median(factors)),
  withinTwo:round(factors.filter(n=>n<=2).length/factors.length),p90:round(factors[Math.floor(.9*factors.length)])};
}
export function validation(data,catalog,csv,fx,year){
 const fit=train(data,catalog,csv,fx,year,holdout),errors={TCG:[],OCG:[],pack:[],box:[],deck:[],bundle:[]};
 for(const [key,r] of catalog.codes){
  if(!holdout(key))continue;
  const eur=amount(data.prices[key],fx.USD);
  if(!positive(eur))continue;
  const p=predict(fit,r.region,r.id,r.g,r.set,r.year,catalog.levels[r.id],key.split('|')[r.region==='TCG'?1:2]);
  errors[r.region].push(p/eur);
 }
 // Test the fallback for a sealed item even in the absence of its contents.
 const keys=new Set(Object.keys(data.units).map(k=>k.replace(/^usd\|/,'')).filter(k=>!k.includes('edition:')&&holdout(k)));
 const fallback={...fit,...unitStats(data.units,catalog.years,fx,year,keys)};
 for(const k of keys){
  const [name,kind]=k.replace(/^ocg\|/,'').split('|'),reg=k.startsWith('ocg|')?'OCG':'TCG';
  const date=catalog.years[reg+'|'+name];
  const eur=amount([data.units['usd|'+k],data.units[k]],fx.USD);
  if(!positive(eur)||!date||!errors[kind])continue;
  errors[kind].push(referenceUnit(fallback,reg,kind,date,0,0).eur/eur);
 }
 const results=Object.fromEntries(Object.entries(errors).map(([k,a])=>[k,summarize(a)]));
 console.log('Validation, withheld prices',results);
 for(const k of ['TCG','OCG'])if(results[k].n>=500){
  assert(results[k].medianFactor<3&&results[k].bias>.5&&results[k].bias<2,'Price validation '+k);
 }
 return results;
}
export function economy(cards,products,data,csv,fx,year=new Date().getUTCFullYear()){
 const catalog=catalogRows(cards,products,year);
 const model=train(data,catalog,csv,fx,year);
 if(model.training>1000)model.validation=validation(data,catalog,csv,fx,year);
 const valuation=valueCatalog(data,catalog,model,products);
 return {prices:data.prices,units:data.units,valuation};
}
