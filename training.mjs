// GPL-3.0-only. Training uses the public snapshots only.
import assert from 'node:assert/strict';
import {estimateAsks,askIndex} from './indicators.mjs';
import {refineFinishes} from './peers.mjs';
import {guides} from './comparables.mjs';
import {valueProducts} from './composition.mjs';
import {amount,collectible,features,penalties,unitFeatures,unitPenalty,packageTitle,grade,label,title,printId,looseId,listedId,qualifiedId,displayPiece,positive,demand,supply,
 vintage,predict,koreanClassic,archiveBase,trophy,cardGems,gemEUR,referenceUnit,sealedGuide,unitId} from './valuation.mjs';
const round=n=>Math.round(n*1e4)/1e4;
const median=a=>{
 const v=a.slice().sort((x,y)=>x-y),i=Math.floor(v.length/2);
 return v.length%2?v[i]:(v[i-1]+v[i])/2;
};
const push=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x)};
function fit(samples,penalty=penalties){
 // Iteratively fit one categorical effect at a time. Penalize small cells
 // and downweight spikes over a factor of five from the previous prediction.
 const slots=penalty.map(()=>new Map()),res=new Float64Array(samples.length);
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
   let y=0,n=penalty[j];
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
   const key=code&&(p.market==='TCG'&&!info?.id?listedId(code,g,set,name):printId(p.market,id,code,g));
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
function unitDates(years){
 const dates={};
 for(const [k,y] of Object.entries(years)){
  const [region,set]=k.split('|');
  dates[region+'|'+title(set)]=y;
  for(const kind of ['pack','box','deck','bundle'])dates[region+'|'+packageTitle(region,set,kind)]=y;
 }
 return (reg,name)=>dates[reg+'|'+name]||+name.match(/\b(?:19[89]\d|20\d\d)\b/)?.[0]||undefined;
}
export function unitStats(units,years,fx,year,excluded=new Set()){
 const peers=new Map(),byRegion=new Map(),date=unitDates(years),result={},display={},displayCount={},training=[];
 const keys=new Set(Object.keys(units).map(k=>k.replace(/^usd\|/,'')));
 for(const k of keys){
  if(k.includes('|edition:')||excluded.has(k))continue;
  const [name,kind]=k.replace(/^ocg\|/,'').split('|'),reg=k.startsWith('ocg|')?'OCG':'TCG';
  const eur=amount([units['usd|'+k],units[k]],fx.USD);
  if(!positive(eur))continue;
  if(!['pack','box','deck','bundle'].includes(kind))continue;
  const y=date(reg,name),t=reg+'|'+kind;
  training.push({eur,x:unitFeatures(reg,kind,name,y,year)});
  push(peers,t,eur);
  if(y)push(peers,t+'|'+vintage(y,year),eur);
  if(kind==='box'&&y>=year-5){
   const pack=k.replace(/\|box$/,'|pack'),n=amount([units['usd|'+pack],units[pack]],fx.USD);
   const discount=eur/(n*(reg==='OCG'?30:24));
   // Restrict the comparison to plausibly standard displays.
   if(!excluded.has(pack)&&n&&discount>=.60&&discount<=1.30)push(byRegion,reg,discount);
  }
 }
 for(const [k,list] of peers)result[k]=[round(median(list)),list.length];
 for(const [k,list] of byRegion)if(list.length>=8){display[k]=round(median(list));displayCount[k]=list.length}
 const packBeta=training.length>=400?fit(training,unitPenalty.map(v=>.8*v)):null;
 return {units:result,display,displayCount,packBeta,packTraining:training.length};
}
// Content from the Korean publisher is not guaranteed to be present in
// the set archive. Rebuild the comparison table from identified sales.
export function classicIndex(model,prices,levels,exclude=()=>false){
 const groups=new Map(),table={};
 for(const [key,pair] of Object.entries(prices)){
  const fields=key.split('|'),[region,id,code,g]=fields;
  if(region!=='ocg'||fields.length!==4||!koreanClassic(code)||!/^\d+$/.test(id)||
     !positive(pair[1])||!levels[id]||exclude(key))continue;
  const base=archiveBase(model,id,g,levels[id],code);
  push(groups,g,{code,base:Math.log(base),d:levels[id][0],eur:Math.log(pair[1])});
 }
 for(const [g,rows] of groups){
  if(rows.length<12||new Set(rows.map(r=>r.code.split('-')[0])).size<2)continue;
  const mid=median(rows.map(r=>r.eur)),base=median(rows.map(r=>r.base));
  const bands=Array.from({length:8},(_,d)=>{
   const peers=rows.filter(x=>Number.isInteger(x.d)&&(x.d>>1)===d);
   return peers.length?mid+(median(peers.map(x=>x.eur))-mid)*peers.length/(peers.length+8):mid;
  });
  const price=n=>Math.max(.0001,round(Math.exp(n)));
  table[g]=[price(mid),price(base),rows.length,...bands.map(price)];
 }
 return table;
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
 const fitted={schema:1,prizes,guides:guides(fx),year,volume:catalog.volume,usd:fx.USD,jpy:fx.JPY,gem:gemEUR,training:samples.length,beta:fit(samples),
  ...unitStats(data.units,catalog.years,fx,year),...editions(data.prices,csv,catalog.codes,year)};
 fitted.classicKR=classicIndex(fitted,data.prices,catalog.levels,exclude);
 return fitted;
}

// Publish the fitted index as well as print estimates. Local-only variants
// can be priced with the same model without disclosing any local inventory.
export function valueCatalog(data,catalog,model,products){
 const values={'@model':model,...data.refs};
 const count={},issueValues=new Map();
 const individual=(region,code,set)=>!code&&region==='TCG'&&displayPiece(set)?
  amount([data.units['usd|'+unitId(region,set,'bundle')],data.units[unitId(region,set,'bundle')]],model.usd)||sealedGuide(model,region,set,'bundle')?.eur:null;
 const comparable=r=>individual(r.region,r.code,r.set)||collectible(model,r.region,r.code,r.g,r.set,r.name,catalog.levels[r.id],positive(adjustments[r.key]?.[0]))?.eur;
 for(const [id,p] of Object.entries(catalog.levels))values['c|'+id]=p;
 for(const [key,y] of Object.entries(catalog.years))values['y|'+key]=y;
 const offers=estimateAsks(data,catalog,model);
 const adjustments={...offers,...refineFinishes(data,catalog,model,values),...data.adjusted};
 for(const [k,v] of Object.entries(offers))if(adjustments[k]===v)values['q|b|'+k]='CM-ASK:'+data.missing.get(k);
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
 // The desktop engine uses any more precise local recipe and selections.
 valueProducts(data,products,model,catalog.levels,values);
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
 const ask=askIndex(data,catalog,year,holdout);
 const trades={TCG:{base:[],adjusted:[]},OCG:{base:[],adjusted:[]}};
 for(const [key,r] of catalog.codes){
  if(!holdout(key))continue;
  const eur=amount(data.prices[key],fx.USD);
  if(!positive(eur))continue;
  const p=predict(fit,r.region,r.id,r.g,r.set,r.year,catalog.levels[r.id],key.split('|')[r.region==='TCG'?1:2]);
  errors[r.region].push(p/eur);
  const id=data.refs?.['q|'+key]?.match(/(?:^|\+)CM:(\d+)$/)?.[1],euro=data.prices[key][1];
  const row=id&&data.sales?.get(+id);
  const comparison=row?.idCategory===5&&positive(euro)&&ask(r,row.low,p);
  if(comparison){
   trades[r.region].base.push(p/euro);
   trades[r.region].adjusted.push(comparison.eur/euro);
  }
 }
 const classic={base:[],regional:[]};
 for(const [key,pair] of Object.entries(data.prices)){
  const fields=key.split('|'),[region,id,code,g]=fields,profile=catalog.levels[id];
  if(region!=='ocg'||fields.length!==4||!koreanClassic(code)||!profile||
    !positive(pair[1])||!holdout(key)||!fit.classicKR[g])continue;
  classic.base.push(archiveBase(fit,id,g,profile,code)/pair[1]);
  classic.regional.push(predict(fit,'OCG',id,g,'',2004,profile,code)/pair[1]);
 }
 if(classic.base.length){
  errors.krClassicBase=classic.base;
  errors.krClassicRegional=classic.regional;
 }
 // Test the fallback for a sealed item even in the absence of its contents.
 const keys=new Set(Object.keys(data.units).map(k=>k.replace(/^usd\|/,'')).filter(k=>!k.includes('edition:')&&holdout(k)));
 const fallback={...fit,...unitStats(data.units,catalog.years,fx,year,keys)};
 const dates=unitDates(catalog.years);
 for(const k of keys){
  const [name,kind]=k.replace(/^ocg\|/,'').split('|'),reg=k.startsWith('ocg|')?'OCG':'TCG';
  const date=dates(reg,name);
  const eur=amount([data.units['usd|'+k],data.units[k]],fx.USD);
  if(!positive(eur)||!date||!errors[kind])continue;
  errors[kind].push(referenceUnit(fallback,reg,kind,date,0,0,0,0,name).eur/eur);
 }
 const results=Object.fromEntries(Object.entries(errors).map(([k,a])=>[k,summarize(a)]));
 for(const [region,series] of Object.entries(trades))if(series.base.length){
  for(const [method,list] of Object.entries(series))results[region+'Ask'+method[0].toUpperCase()+method.slice(1)]=summarize(list);
 }
 console.log('Validation, withheld prices',results);
 for(const k of ['TCG','OCG'])if(results[k].n>=500){
  assert(results[k].medianFactor<3&&results[k].bias>.5&&results[k].bias<2,'Price validation '+k);
 }
 return results;
}
export function economy(cards,products,data,csv,fx,year=new Date().getUTCFullYear()){
 const catalog=catalogRows(cards,products,year);
 const model=train(data,catalog,csv,fx,year);
 model.signals=data.signals||{};
 Object.assign(model.guides.items,data.serials);
 for(const [key,[eur,id]] of Object.entries(data.demos||{}))
  model.guides.items['TCG|'+key]=[eur,eur,'EUR','CM-low:'+id];
 if(model.training>1000)model.validation=validation(data,catalog,csv,fx,year);
 const valuation=valueCatalog(data,catalog,model,products);
 return {prices:data.prices,units:data.units,valuation};
}
