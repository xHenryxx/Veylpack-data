// GPL-3.0-only. Sealed Japanese releases with no territory in the
// listing. A tiny insert or a multi-deck product can fail the general
// expansion matcher even with an otherwise exact contents list.
import {japaneseIssues,guideKey,japaneseTitle,printingName,positive} from './valuation.mjs';

// Expansion, sealed product IDs, collector prefix, extra guide subjects.
// Reconcile the union for decks sharing one expansion, not each deck
// against the full release. No ordering assumptions about the catalogues.
const releases=[
 [4556,[606980],'WP01-JP'],[4576,[607072],'VP19-JP'],
 [4708,[607501,607502],'ST14-JP'],[4781,[607719],'VE01-JP',['thoroughbred elf']],
 [4778,[607720],'VE02-JP'],[4801,[608149],'CT09-JP'],[4813,[608155],'LE12-JP'],
 [4806,[608157],'LE14-JP'],[4833,[608372],'BPCT-JP'],[4849,[608423],'BPT-JP'],
 [4866,[608468],'BPT-JP'],[4888,[608566],'SDX-'],[4900,[608582],'BPT-J'],
 [5398,[718960],'VP23-JP'],[5787,[773993,773994,773995],'TT01-JP'],
 [5935,[795734,795735],'25DS-JP'],[5936,[795738],'VP24-JP'],
 [6156,[827065,827066],'TT02-JP'],[6238,[840095],'VP25-JP']
];
const eastern=s=>japaneseTitle(s.replace(/\s*\((?:ocg|japanese)\)/gi,''));
export function regionalSeals(jp,products,sealed,singles){
 const byId=Map.groupBy(sealed,x=>x.idProduct);
 const byName=Map.groupBy(products,p=>japaneseTitle(p.name));
 const cards=Map.groupBy(singles,x=>x.idExpansion);
 const groups=new Map();
 for(const [expansion,ids,prefix,extra=[]] of releases){
  const found=ids.map(id=>byId.get(id));
  if(!found.every(r=>r?.length===1&&r[0].idExpansion===expansion))continue;
  const titles=found.map(x=>eastern(x[0].name));
  const sources=titles.map(n=>byName.get(n));
  if(!sources.every(a=>a?.length===1&&a[0].market==='OCG'&&a[0].region==='jp'))continue;
  const rows=sources.flatMap(a=>a[0].rows);
  if(!rows.length||!rows.every(r=>r[3]?.startsWith(prefix)&&/^[A-Z]?\d+$/.test(r[3].slice(prefix.length))))continue;
  const available=new Set(cards.get(expansion)?.map(x=>printingName(x.name)));
  const subjects=new Set([...rows.map(r=>printingName(r[0])),...extra]);
  if(available.size!==subjects.size||[...subjects].some(n=>!available.has(n)))continue;
  if(titles.some(n=>jp.has(n)&&jp.get(n)!==expansion))continue;
  for(const name of titles)jp.set(name,expansion);
 }
 // Very recent releases can precede the external collector number file.
 // Keep guide observations in a separate namespace until a client proves
 // expansion, print series, subject multiplicity and grade against its pool.
 for(const [name,[id,refs,count]] of japaneseIssues){
  const subjects=cards.get(id);
  if(subjects?.length!==count||new Set(subjects.map(x=>x.idProduct)).size!==count)continue;
  if(!refs.some(k=>{
   const a=byId.get(k);
   return a?.length===1&&a[0].idExpansion===id&&eastern(a[0].name)===name;
  }))continue;
  if(jp.has(name)&&jp.get(name)!==id)continue;
  jp.set(name,id);
  groups.set(id,subjects);
 }
 return groups;
}
// Some Japanese lists were compiled while only a provisional English
// name was available. Only reuse it if both names identify one passcode.
function betbAliases(cards){
 const ids=new Map(),map=new Map();
 for(const card of cards){
  if(!card.id||!card.name)continue;
  const n=printingName(card.name),old=printingName(card.misc_info?.[0]?.beta_name);
  for(const s of [n,old])if(s)ids.set(s,ids.has(s)&&ids.get(s)!==card.id?null:card.id);
  if(old&&old!==n)map.set(old,n);
 }
 return n=>ids.get(n)&&ids.get(n)===ids.get(map.get(n))?map.get(n):n;
}
export function lateSubjects(groups,offers,add,cards=[],missing=new Map()){
 for(const [id,subjects] of groups){
  const records=Map.groupBy(subjects,x=>printingName(x.name));
  const canonical=id===6666?betbAliases(cards):n=>n;
  const destinations=Map.groupBy([...records.keys()],canonical);
  for(const [original,list] of records){
   const n=canonical(original);
   if(destinations.get(n).length!==1)continue;
   if(!n||/^token(?:$| \()/.test(n)||list.length>8)continue;
   if(new Set(list.map(x=>x.idMetacard).filter(Boolean)).size>1)continue;
   list.sort((a,b)=>a.idProduct-b.idProduct);
   list.forEach((x,i)=>{
    const eur=+offers.get(x.idProduct);
    const key=guideKey(id,n,list.length,i);
    if(positive(eur))add(key,[null,eur],'CM:'+x.idProduct);
    else missing.set(key,x.idProduct);
   });
  }
 }
}
