// GPL-3.0-only. Observations require an identified printing, not a card-wide low.
import {norm,label,grade,title,version,printId,unitId,displayPiece,retro,positive,tinName,printingName,japaneseTitle} from './valuation.mjs';
import {acceptsUnit} from './vintage-sealed.mjs';
import {magazine,limitedArt} from './magazines.mjs';
import {structurePeers} from './indicators.mjs';
import {promotional} from './promotional.mjs';
import {usSealed} from './us-sealed.mjs';
import {canonicalIssue,additionalIssues,separateIssues,printedNames,unindexedIssues} from './issues.mjs';
import {finishGroups,checklistName} from './peers.mjs';
import {completeReleases,linkInserts,annualGifts,unnumbered,printTreatments,foilComparison,serialPeers,demoAndTokens} from './regional.mjs';
import {regionalSeals,lateSubjects} from './japanese-releases.mjs';
export {norm};
const valid=x=>positive(+x);
const unique=(m,k,v)=>m.set(k,m.has(k)?null:v);
const append=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
const lot=/\b(case|blisters?|lot of|pack of|bundle of|sleeved|random|\d+ (?:packs|boosters|boxes|displays))\b/i;
const east=/\s*\((?:ocg|japanese)\)/gi;
const imported=/\b(?:korean|chinese|asian english|asian-english|japanese|ocg)\b/i;
function sealedOffer(row){
 if(row.code||row.rarity)return;
 const identified=usSealed(row);
 if(identified)return identified;
 if(row.label==='Retro Pack Box (4-Pack)'&&row.group==='Retro Pack (2020 Date Reprint)')
  return unitId('TCG','Retro Pack — Box (NA, 2024)','bundle');
 if(row.label==='Retro Pack 2 (2020 Date Reprint) 4-Pack Box'&&row.group==='Retro Pack 2 (2020 Date Reprint)')
  return unitId('TCG','Retro Pack 2 — Box (NA, 2025)','bundle');
 const name=row.label.replace(/\s*\[(1st(?: Edition)?|Unlimited(?: Edition)?)\]$/i,'');
 if(lot.test(name)||imported.test(name)||/\b(display|set of \d+|\d+x|\d+-pack)\b/i.test(name))return;
 if(tinName(name))return unitId('TCG',name,'bundle');
 if(/ booster (?:pack|box) \(25th anniversary edition\)$/i.test(name))
  return unitId('TCG',name,/ booster box /i.test(name)?'box':'pack');
 if(/^Limited Pack World Championship 202[56] (Pack|Box)$/.test(name))
  return unitId('TCG',name.replace(/ (?:Box|Pack)$/,''),name.endsWith('Box')?'box':'pack');
 if(/ mega pack$/i.test(name))return unitId('TCG',name,'pack');
 if(/^speed duel: tournament pack [12]$/i.test(name))return unitId('TCG',name,'pack');
 if(row.id===79677&&name==='Movie Exclusive Booster Pack'&&row.group==='Yu-Gi-Oh! Movie Exclusive Pack')return unitId('TCG','Exclusive Pack','promo');
 const boxed=/^Magnificent (Monsters|Mavens|Maestros) Box$/i.test(name)
  ||/^Ghosts From the Past(: The 2nd Haunting Mini)? Box$/i.test(name)
  ||/^Speed Duel(?: GX)?: (Battle City|Streets of Battle City|Battle City Finals|Duel Academy|(?:Midterm Paradox|Midterm Destruction|Duelists of Shadows) Mini) Box$/i.test(name)
  ||/^Duel (Power Box Set|Devastator Box|Overload Box)$/i.test(name)
  ||/^Legendary (Arc-V Decks|Modern Decks|5D's): Box Set$/i.test(name)
  ||/^Legendary Collection(: 25th Anniversary Edition Box| Kaiba Box Set| 5D's Collector Set| 3 - Yugi's World Box Set| 4 - Joey's World Collector's Set)$/i.test(name)
  ||/^Advent Calendar 201[89] Collector's Set$/.test(name)
  ||name==='The New Challengers: Super Edition Box'||name==='Premium Gold: Infinite Gold Mini-Box Set';
 const kind=boxed||displayPiece(name)?'bundle':/booster pack$/i.test(name)?'pack':/booster box$/i.test(name)?'box':
 /(?:starter|structure|egyptian god) deck/i.test(name)?'deck':/special edition|tin$|legendary decks|collector.s box/i.test(name)?'bundle':null;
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
// Some Japanese-only sets (e.g. LOCH) have no "(OCG)" in CM.
// Require a single expansion, a single Japanese catalogue and broad
// agreement on both checklists. Language or finish cannot follow from a
// product's name or from the position of a row in the price guide.
export function japaneseExpansions(cards,singles,sealed,csv,products){
 const ambiguous=new Set(),japanese=new Map(),cm=new Map(),ids=new Map();
 for(const p of products){
  const n=japaneseTitle(p.name);
  if(p.market==='TCG'||p.market==='OCG'&&p.region!=='jp')ambiguous.add(n);
  else if(p.market==='OCG')unique(japanese,n,p);
 }
 for(const c of cards)for(const s of c.card_sets||[])ambiguous.add(japaneseTitle(s.set_name));
 for(const x of csv)if(x.group)ambiguous.add(japaneseTitle(x.group));
 for(const x of sealed){
  if(lot.test(x.name))continue;
  const n=japaneseTitle(x.name.replace(east,''));
  if(!japanese.has(n)||ambiguous.has(n))continue;
  if(!ids.has(n))ids.set(n,new Set());
  ids.get(n).add(x.idExpansion);
 }
 for(const x of singles){
  const n=printingName(x.name);
  if(!checklistName(n))continue;
  if(!cm.has(x.idExpansion))cm.set(x.idExpansion,new Set());
  cm.get(x.idExpansion).add(n);
 }
 const result=new Map();
 for(const [name,list] of ids){
  const p=japanese.get(name),id=[...list][0];
  const targets=cm.get(id);
  if(!p||list.size!==1||!targets||targets.size<5)continue;
  const names=new Set(p.rows.map(r=>printingName(r[0])).filter(checklistName));
  let overlap=0;
  for(const n of names)if(n&&targets.has(n))overlap++;
  if(overlap>=5&&overlap>=.90*Math.max(names.size,targets.size))result.set(name,id);
 }
 return result;
}
// Calibrate secondary indications only on real, unambiguous sales. These
// are weak observations about an identical SKU, never direct sale prices.
function unitSignals(index,guide,units){
 const rates=new Map(),items=new Map(guide.map(x=>[x.idProduct,x]));
 const groups=k=>{
  const [name,kind]=k.replace(/^ocg\|/,'').split('|');
  const type=(k.startsWith('ocg|')?'ocg':'tcg')+'|'+kind;
  return [kind,type,...(/\btin\b/.test(name)?[type+'|tin']:[])];
 };
 for(const [key,pair] of index){
  if(!valid(pair?.[0]))continue;
  const x=items.get(pair[1]);
  for(const field of ['trend','low'])if(valid(x?.[field]))
   for(const g of groups(key))append(rates,g+'|'+field,pair[0]/x[field]);
 }
 const medians=new Map();
 for(const [k,list] of rates)if(list.length>=12){
  list.sort((a,b)=>a-b);
  medians.set(k,[list[Math.floor(list.length/2)],list.length]);
 }
 const result={};
 for(const [k,pair] of index){
  if(!pair||units[k]||units['usd|'+k])continue;
  const x=items.get(pair[1]);
  if(!x)continue;
  const field=x.trend>=.1?'trend':'low';
  if(!(x[field]>=.1))continue;
  const match=groups(k).reverse().map(g=>medians.get(g+'|'+field)).find(Boolean);
  if(!match)continue;
  const [ratio,n]=match;
  const point=x[field]*Math.min(2,Math.max(.5,ratio));
  const backed=field==='trend'&&x.low>=point*.5&&x.low<=point*2;
  result[k]=[Math.round(point*10000)/10000,field==='low'?'ask':backed?'supported':'trend',n,x.idProduct];
 }
 return result;
}
export function matches(cards,singles,sealed,guide,csv,products=[],fx={}){
 const jp=japaneseExpansions(cards,singles,sealed,csv,products);
 const groups=regionalSeals(jp,products,sealed,singles);
 // Prefer the broader matched market average. An isolated recent sale
 // can otherwise depress or inflate an illiquid printing by orders of magnitude.
 const offers=new Map(guide.map(x=>[x.idProduct,[x.avg30,x.avg7,x.avg].find(valid)]));
 const korea=new Map(),exp=new Map(),cm=new Map(),cmProducts=new Map(),us=new Map(),usProducts=new Map();
 const prices={},units={},refs={},hints={},missing=new Map(),sales=new Map();
 for(const row of guide)unique(sales,row.idProduct,row);
 for(const x of sealed){
  // Three catalogue boxes carry the single-pack category. Never
  // collapse an explicitly labelled box onto a matching loose pack.
  const kind=x.idCategory===6&&/ booster box$/i.test(x.name)?'box':
   x.idCategory===6&&/ box$/i.test(x.name)?'bundle':({6:'pack',42:'box',28:'deck',36:'deck',31:'bundle',34:'bundle',37:'bundle'})[x.idCategory];
  // This is the named three-booster SKU. Generic blisters, case lots
  // and assortments still fail the quantity and packaging filters.
  if(x.idProduct===659308&&x.idCategory===31&&x.name==='Forbidden Legacy Blister'){
   unique(cmProducts,unitId('TCG','Forbidden Legacy','bundle'),[offers.get(x.idProduct),x.idProduct]);continue;
  }
  if(!kind||lot.test(x.name)||kind!=='box'&&/\b(?:display|\d+x|set of \d+)\b/i.test(x.name))continue;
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
  const region=name!==x.name||(x.idExpansion&&jp.get(japaneseTitle(name))===x.idExpansion)?'OCG':'TCG';
  unique(cmProducts,unitId(region,name,kind),[offers.get(x.idProduct),x.idProduct]);
  const key=region+'|'+(region==='OCG'?japaneseTitle(name):title(name));
  if(!exp.has(key)||exp.get(key)===x.idExpansion)exp.set(key,x.idExpansion);
  else exp.set(key,null);
 }
 // The public singles file does not identify a finish. Require uniqueness
 // on BOTH sides of the expansion/name join, including unpriced duplicates.
 for(const x of singles)unique(cm,x.idExpansion+'|'+printingName(x.name),[offers.get(x.idProduct),x.idProduct]);
 linkInserts(products,singles,exp);
 const gifts=annualGifts(singles,offers,cm,cards);
 const same=printedNames(cards),canonical=csv.map(canonicalIssue);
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
  if(!acceptsUnit(k,+v[0],sales.get(v[1]),fx)){
   // Remove it from the comparables fit too. A separate US quote can
   // still be admitted, otherwise use the dated regional range.
   cmProducts.set(k,null);
   continue;
  }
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
 lateSubjects(groups,offers,add,cards,missing);
 separateIssues(csv,products,add,hints);
 unindexedIssues(products,us,plain,add);
 printTreatments(csv,cards,add);
 demoAndTokens(singles,offers,csv,add);
 unnumbered(products,exp,cm,add);
 for(const p of products){
  if(!['TCG','OCG'].includes(p.market))continue;
  for(const [name,g,,code,info] of p.rows){
   const set=p.market+'|'+(p.market==='OCG'?japaneseTitle(p.name):title(p.name))+'|'+printingName(name);
   counts.set(set,(counts.get(set)||0)+1);
   if(!info?.id||!code||!g)continue;
   const k=printId(p.market,info.id,code,g);
   if(!candidateKeys.has(k))candidateKeys.set(k,new Set());
   candidateKeys.get(k).add(set);
  }
 }
 for(const c of cards)for(const s of c.card_sets||[]){
  const set='TCG|'+title(s.set_name)+'|'+printingName(c.name);
  names.set(set,(names.get(set)||0)+1);
 }
 let direct=0,ambiguous=0,exceptional=0,ocg=0;
 // Korean products have their own CM expansion and actual Korean number.
 // Never infer that number, name or grade from the Asian-English checklist.
 const koreanIssues=new Map(),koreanSets=new Map();
 for(const p of products)if(p.market==='OCG'&&p.kr?.length&&korea.get(title(p.name)))
   unique(koreanSets,korea.get(title(p.name)),p.kr);
 for(const [expansion,rows] of koreanSets)for(const [id,g,code,,,name] of rows||[])
   unique(koreanIssues,expansion+'|'+printingName(name),id&&g&&name&&/-KR?\d+$/.test(code)?printId('OCG',id,code,g):null);
 for(const [item,key] of koreanIssues){
  const pair=cm.get(item);
  if(!key||!valid(pair?.[0]))continue;
  add(key,[null,+pair[0]],'CM:'+pair[1]);ocg++;
 }
 function lookup(region,id,raw,product,code,g,prior,extra=false,locale){
  if(!id||!raw||!product||!code||!g)return;
  const name=label(raw),base=region+'|'+(region==='OCG'?japaneseTitle(product):title(product)),set=base+'|'+printingName(name);
  const key=printId(region,id,code,g);
  if(extra&&seen.has(key))return;
  seen.add(key);
  const variants=(candidateKeys.get(key)?.size||0)>1;
  const possible=region==='TCG'?us.get(norm(code)+'|'+grade(g))||[]:[];
  if(!possible.length&&region==='TCG'){
   const foil=foilComparison(code,g,raw,us);
   if(positive(foil))hints[key]=foil;
  }
  if(!possible.length&&region==='TCG'&&/^(super )?short print$/.test(grade(g))){
   // The non-foil treatment is the same. Keep a generic market listing
   // as a comparison only. The source does not attest print frequency.
   const peers=us.get(norm(code)+'|common')||[];
   if(peers.length===1&&same(id,name,plain(peers[0]))){
    const v=preferred(peers[0].prices)?.[1];
    if(valid(v))hints[key]=+v;
   }
  }
  // Every disambiguator must survive the join. Keep any unlabeled
  // comparable for the estimator only, including alternate artwork.
  if(variants||region==='TCG'&&/^(?:RP0[12]-|(?:LOB|MRD|SRL|PSV|IOC|DCR)-EN)/i.test(code)||possible.length>1||possible.length&&!same(id,name,plain(possible[0]))){
   ambiguous++;
   const values=[];
   for(const x of possible){
    const full=plain(x);
    const compatible=same(id,name,full);
    if(!compatible&&!printingName(full).startsWith(printingName(name)+' ('))continue;
    const v=preferred(x.prices)?.[1];
    if(!valid(v))continue;
    const qualified=key+'|'+label(x.group)+'|'+(compatible?name:full);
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
  const eu=gifts.get([region,code,name,grade(g)].join('|'))||expansion&&((names.get(set)||0)<=1&&(counts.get(set)||0)<=1)&&
    (region!=='OCG'||checklistName(printingName(name))&&(!locale||locale==='jp')&&(!/-[A-Z]{2}\d/i.test(code)||/-JP/i.test(code)))&&cm.get(expansion+'|'+printingName(name));
  if(eu?.[1]&&!valid(eu[0]))unique(missing,key,eu[1]);
  // A guaranteed common priced several times higher than the entire
  // sealed deck, with no confirming offer, is unsafe as a unit sale.
  // Re-evaluate the evidence on every refresh. Keep random upgrades.
  const deck=region==='OCG'&&grade(g)==='common'&&units[unitId(region,product,'deck')];
  const sale=eu?.[1]&&sales.get(eu[1]);
  const outlier=deck&&valid(eu?.[0])&&eu[0]>2*deck&&!(sale?.low>=eu[0]/2);
  const eur=valid(eu?.[0])&&!outlier?+eu[0]:null,matched=possible[0];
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
 for(const c of cards){
  const starfoils=new Set();
  for(const s of c.card_sets||[]){
   if(!/rare|print|common|starfoil|^cr$/i.test(s.set_rarity))continue;
   // The checklist can repeat both 'Starfoil' and 'Starfoil Rare'
   // for one printing. Deduplicate catalogue aliases, never feed offers.
   if(grade(s.set_rarity)==='starfoil rare'){
    const k=label(s.set_name)+'|'+norm(s.set_code);
    if(starfoils.has(k))continue;
    starfoils.add(k);
   }
   lookup('TCG',c.id,c.name,s.set_name,s.set_code,s.set_rarity,s.set_price);
  }
 }
 for(const p of products)if(p.market!=='MD'){
  for(const [name,g,,code,info] of p.rows)lookup(p.market,info?.id,name,p.name,code,g,null,true,p.region);
 }
 // A recent attendance gift can be absent from the external print
 // checklist while already present in the local catalogue.
 for(const [ref,[v,src,id]] of gifts){
  const [region,code,,g]=ref.split('|'),k=printId(region,id,code,g);
  if(!seen.has(k))add(k,[null,v],'CM:'+src);
 }
 additionalIssues(cards,canonical,add,us,hints,seen);
 for(const [k,a] of out)if(a){prices[k]=a[0];refs['q|'+k]=a[1]}
 const {direct:issues,paired,demos}=completeReleases(cards,products,singles,guide);
 for(const [k,[eur,id]] of issues){
  if(prices[k]?.[1])continue;
  const us=refs['q|'+k]?.startsWith('CSV:')&&prices[k]?.[0];
  prices[k]=[us||null,eur];
  refs['q|'+k]=(us?refs['q|'+k]+'+':'')+'CM:'+id;
 }
 promotional(cards,products,singles,guide,csv,prices,refs);
 magazine(cards,products,singles,sales,prices,refs,missing);
 limitedArt(products,singles,offers,paired,missing,refs);
 for(const [k,v] of structurePeers(products,prices))if(!paired.has(k))paired.set(k,v);
 console.log('Market audit',{direct,ambiguous,exceptional,ocg,japanese:jp.size});
 return {prices,units,refs,hints,paired,demos,missing,sales,serials:serialPeers(cards,singles,guide),signals:unitSignals(cmProducts,guide,units),finishes:finishGroups(products,singles,exp,offers,sales)};
}
