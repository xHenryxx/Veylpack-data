// GPL-3.0-only. Observations require an identified printing, not a card-wide low.
import {norm,label,grade,title,version,printId,unitId,displayPiece,retro,positive} from './valuation.mjs';
import {canonicalIssue,additionalIssues,separateIssues} from './issues.mjs';
import {finishGroups} from './peers.mjs';
export {norm};
const valid=x=>positive(+x);
const unique=(m,k,v)=>m.set(k,m.has(k)?null:v);
const append=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
const lot=/\b(case|blisters?|lot of|pack of|bundle of|sleeved|random|\d+ (?:packs|boosters|boxes|displays))\b/i;
const east=/\s*\((?:ocg|japanese)\)/gi;
const imported=/\b(?:korean|chinese|asian english|asian-english|japanese|ocg)\b/i;
function sealedOffer(row){
 if(row.code||row.rarity)return;
 if(row.label==='Retro Pack Box (4-Pack)'&&row.group==='Retro Pack (2020 Date Reprint)')
  return unitId('TCG','Retro Pack — Box (NA, 2024)','bundle');
 if(row.label==='Retro Pack 2 (2020 Date Reprint) 4-Pack Box'&&row.group==='Retro Pack 2 (2020 Date Reprint)')
  return unitId('TCG','Retro Pack 2 — Box (NA, 2025)','bundle');
 const name=row.label.replace(/\s*\[(1st Edition|Unlimited Edition)\]$/i,'');
 if(lot.test(name)||imported.test(name)||/display/i.test(name))return;
 const kind=displayPiece(name)?'bundle':/booster pack$/i.test(name)?'pack':/booster box$/i.test(name)?'box':
 /(?:starter|structure) deck/i.test(name)?'deck':/special edition|tin$|legendary decks|collector.s box/i.test(name)?'bundle':null;
 if(kind)return unitId('TCG',name,kind)+(name===row.label?'':'|edition:'+version(row.label.slice(name.length).trim().slice(1,-1)));
}
const preferred=rows=>rows.find(([k])=>version(k)==='unlimited')||rows.find(([k])=>k==='Normal')||rows[0];
function plain(x){
 const name=label(x.label),g=grade(x.rarity);
 const suffix=' ('+label(x.rarity)+')';
 const code={utr:'ultimate rare',ur:'ultra rare',cr:"collector's rare",sr:'super rare',
  shatterfoil:'shatterfoil rare',starfoil:'starfoil rare',secret:'secret rare',gmr:'grand master rare'};
 const short=name.match(/ \(([a-z]+)\)$/);
 if(short&&code[short[1]]===g)return name.slice(0,-short[0].length);
 return name.endsWith(suffix)?name.slice(0,-suffix.length):name;
}
export function matches(cards,singles,sealed,guide,csv,products=[]){
 const offers=new Map(guide.map(x=>[x.idProduct,[x.avg,x.avg30,x.avg7].find(valid)]));
 const korea=new Map(),exp=new Map(),cm=new Map(),cmProducts=new Map(),us=new Map(),usProducts=new Map();
 const prices={},units={},refs={},hints={};
 for(const x of sealed){
  const kind=({6:'pack',42:'box',28:'deck',36:'deck',31:'bundle',34:'bundle',37:'bundle'})[x.idCategory];
  if(!kind||lot.test(x.name))continue;
  if(x.idCategory===42&&x.name==='Retro Pack (2024 Reprint) Mini Box (4x Booster)'){
   unique(cmProducts,unitId('TCG','Retro Pack — Box (NA, 2024)','bundle'),[offers.get(x.idProduct),x.idProduct]);continue;
  }
  const korean=x.name.match(/^(.+) \(Korean\) Booster( Box)?$/i);
  if(korean&&kind===(korean[2]?'box':'pack')){
   const set=title(korean[1]),k=unitId('OCG',set,kind)+'|edition:kr';
   unique(cmProducts,k,[offers.get(x.idProduct),x.idProduct]);
   korea.set(set,!korea.has(set)||korea.get(set)===x.idExpansion?x.idExpansion:null);
   continue;
  }
  const name=x.name.replace(east,'');
  if(imported.test(name))continue;
  const region=name!==x.name?'OCG':'TCG';
  unique(cmProducts,unitId(region,name,kind),[offers.get(x.idProduct),x.idProduct]);
  const key=region+'|'+title(name);
  if(!exp.has(key)||exp.get(key)===x.idExpansion)exp.set(key,x.idExpansion);
  else exp.set(key,null);
 }
 // The public singles file does not identify a finish. Require uniqueness
 // on BOTH sides of the expansion/name join, including unpriced duplicates.
 for(const x of singles)unique(cm,x.idExpansion+'|'+label(x.name),[offers.get(x.idProduct),x.idProduct]);
 const canonical=csv.map(canonicalIssue);
 for(const x of canonical){
  if(x.code&&x.rarity)append(us,norm(x.code)+'|'+grade(x.rarity),x);
  else{
   const key=sealedOffer(x);
   if(key)unique(usProducts,key,[preferred(x.prices)?.[1],x.id]);
  }
 }
 const typed=k=>{
  const [name,kind]=k.split('|');
  const r=retro(name);
  if(r&&k===name+'|'+kind&&['pack','box'].includes(kind))return r.name+'|'+kind+'|edition:'+r.year;
  return k;
 };
 for(const [k,v] of cmProducts)if(valid(v?.[0])){
  for(const key of new Set([k,typed(k)])){units[key]=+v[0];refs['u|'+key]='CM:'+v[1]}
 }
 for(const [k,v] of usProducts)if(valid(v?.[0])){
  for(const key of new Set([k,typed(k)])){units['usd|'+key]=+v[0];refs['u|usd|'+key]='CSV:'+v[1]}
  const [base,edition]=k.split('|edition:');
  if(edition&&!usProducts.has(base)&&(edition==='unlimited'||!usProducts.has(base+'|edition:unlimited'))){
   units['usd|'+base]=+v[0];refs['u|usd|'+base]='CSV:'+v[1];
  }
 }
 const out=new Map(),seen=new Set(),counts=new Map(),names=new Map(),candidateKeys=new Map();
 const add=(k,p,s)=>{if(p.some(valid))unique(out,k,[p,s])};
 separateIssues(csv,products,add,hints);
 for(const p of products){
  if(!['TCG','OCG'].includes(p.market))continue;
  for(const [name,g,,code,info] of p.rows){
   const set=p.market+'|'+title(p.name)+'|'+label(name);
   counts.set(set,(counts.get(set)||0)+1);
   if(!info?.id||!code||!g)continue;
   const k=printId(p.market,info.id,code,g);
   if(!candidateKeys.has(k))candidateKeys.set(k,new Set());
   candidateKeys.get(k).add(set);
  }
 }
 for(const c of cards)for(const s of c.card_sets||[]){
  const set='TCG|'+title(s.set_name)+'|'+label(c.name);
  names.set(set,(names.get(set)||0)+1);
 }
 let direct=0,ambiguous=0,exceptional=0,ocg=0;
 // Korean products have their own CM expansion and actual Korean number.
 // Never infer that number, name or grade from the Asian-English checklist.
 const koreanIssues=new Map(),koreanSets=new Map();
 for(const p of products)if(p.market==='OCG'&&p.kr?.length&&korea.get(title(p.name)))
   unique(koreanSets,korea.get(title(p.name)),p.kr);
 for(const [expansion,rows] of koreanSets)for(const [id,g,code,,,name] of rows||[])
   unique(koreanIssues,expansion+'|'+label(name),id&&g&&name&&/-KR?\d+$/.test(code)?printId('OCG',id,code,g):null);
 for(const [item,key] of koreanIssues){
  const pair=cm.get(item);
  if(!key||!valid(pair?.[0]))continue;
  add(key,[null,+pair[0]],'CM:'+pair[1]);ocg++;
 }
 function lookup(region,id,raw,product,code,g,prior,extra=false,locale){
  if(!id||!raw||!product||!code||!g)return;
  const name=label(raw),base=region+'|'+title(product),set=base+'|'+name;
  const key=printId(region,id,code,g);
  if(extra&&seen.has(key))return;
  seen.add(key);
  const variants=(candidateKeys.get(key)?.size||0)>1;
  const possible=region==='TCG'?us.get(norm(code)+'|'+grade(g))||[]:[];
  if(!possible.length&&region==='TCG'&&/^(super )?short print$/.test(grade(g))){
   // The non-foil treatment is the same. Keep a generic market listing
   // as a comparison only. The source does not attest print frequency.
   const peers=us.get(norm(code)+'|common')||[];
   if(peers.length===1&&plain(peers[0])===name){
    const v=preferred(peers[0].prices)?.[1];
    if(valid(v))hints[key]=+v;
   }
  }
  // Every disambiguator must survive the join. Keep any unlabeled
  // comparable for the estimator only, including alternate artwork.
  if(variants||region==='TCG'&&/^(?:RP0[12]-|(?:LOB|MRD|SRL|PSV|IOC|DCR)-EN)/i.test(code)||possible.length>1||possible.length&&plain(possible[0])!==name){
   ambiguous++;
   const values=[];
   for(const x of possible){
    const full=plain(x);
    if(full!==name&&!full.startsWith(name+' ('))continue;
    const v=preferred(x.prices)?.[1];
    if(!valid(v))continue;
    const qualified=key+'|'+label(x.group)+'|'+full;
    add(qualified,[+v,null],'CSV:'+x.id);
    for(const [e,n] of x.prices)if(valid(n))add(qualified+'|edition:'+version(e),[+n,null],'CSV:'+x.id);
    values.push(+v);
   }
   if(values.length){
    values.sort((a,b)=>a-b);
    hints[key]=Math.sqrt(values[Math.floor((values.length-1)/2)]*values[Math.floor(values.length/2)]);
   }
   return;
  }
  const expansion=exp.get(base);
  const eu=expansion&&((names.get(set)||0)<=1&&(counts.get(set)||0)<=1)&&
    (region!=='OCG'||(!locale||locale==='jp')&&(!/-[A-Z]{2}\d/i.test(code)||/-JP/i.test(code)))&&cm.get(expansion+'|'+name);
  const eur=valid(eu?.[0])?+eu[0]:null,matched=possible[0];
  let usd=valid(prior)?+prior:null,sources=usd?'YGO':'';
  if(matched){
   for(const [k,v] of matched.prices)if(valid(v))add(key+'|edition:'+version(k),[+v,null],'CSV:'+matched.id);
   const v=preferred(matched.prices)?.[1];
   if(valid(v)){usd=+v;sources='CSV:'+matched.id;direct++}
  }
  if(eur)sources+=(sources?'+':'')+'CM:'+eu[1];
  if(usd>=1000||eur>=1000)exceptional++;
  if(region==='OCG'&&eur)ocg++;
  add(key,[usd,eur],sources);
 }
 for(const c of cards)for(const s of c.card_sets||[]){
  if(/rare|print|common|starfoil|^cr$/i.test(s.set_rarity))lookup('TCG',c.id,c.name,s.set_name,s.set_code,s.set_rarity,s.set_price);
 }
 for(const p of products)if(p.market!=='MD'){
  for(const [name,g,,code,info] of p.rows)lookup(p.market,info?.id,name,p.name,code,g,null,true,p.region);
 }
 additionalIssues(cards,canonical,add,us,hints,seen);
 for(const [k,a] of out)if(a){prices[k]=a[0];refs['q|'+k]=a[1]}
 console.log('Market audit',{direct,ambiguous,exceptional,ocg});
 return {prices,units,refs,hints,finishes:finishGroups(products,singles,exp,offers)};
}
