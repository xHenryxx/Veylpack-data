// GPL-3.0-only. Finite, reviewed mappings for sets with unnumbered inserts
// or a region-specific checklist. Never infer a number from the row index.
import {label,grade,printingName,printId,looseId,listedId,version,positive} from './valuation.mjs';

// An old catalogue name can be linked only through the same card id,
// number and rarity. Do not silently drop qualifiers or "close" words.
const glyphs=s=>label(s).normalize('NFD').replace(/\p{M}/gu,'')
 .replace(/^(live|evil)[☆★]twin/,'$1 twin').replace(/^ace★spades /,'ace spades ')
 .replace(/^k9-øø /,'k9-00 ').replace(/ ptolemy ω7$/,' ptolemy omega 7');
export function printedNames(cards){
 const known=new Map(),origins=new Map();
 for(const c of cards){
  for(const name of [c.name,c.misc_info?.[0]?.beta_name]){
   if(!name)continue;
   const n=glyphs(name);
   origins.set(n,origins.has(n)&&origins.get(n)!==c.id?null:c.id);
  }
  known.set(c.id,c);
 }
 return (id,original,published)=>{
  if(printingName(original)===printingName(published))return true;
  const c=known.get(id),n=glyphs(published);
  return !!c&&origins.get(n)===id&&label(original)===label(c.name)&&
   (glyphs(original)===n||glyphs(c.misc_info?.[0]?.beta_name)===n);
 };
}

// Editions with no passcode (skill cards, tokens and printed alternates).
// A unique match is required in both catalogues. Callers must supply the
// printed label, including the treatment if one is shown on the checklist.
export function unindexedIssues(products,us,plain,add){
 const eligible=new Map();
 for(const p of products)if(p.market==='TCG'){
  for(const [name,g,,code,info] of p.rows){
   if(!name||!code||!g||!p.name)continue;
   const k=listedId(code,g,p.name,name);
   eligible.set(k,eligible.has(k)||info?.id?null:[code,grade(g),label(p.name),label(name)]);
  }
 }
 for(const [k,v] of eligible){
  if(!v)continue;
  const [code,g,set,name]=v;
  const found=(us.get(label(code)+'|'+g)||[]).filter(x=>label(x.group)===set&&plain(x)===name);
  if(found.length!==1)continue;
  const x=found[0],value=(x.prices.find(([k])=>version(k)==='unlimited')||x.prices[0])?.[1];
  if(!positive(value))continue;
  add(k,[value,null],'CSV:'+x.id);
  for(const [e,p] of x.prices)if(positive(p))add(k+'|edition:'+version(e),[p,null],'CSV:'+x.id);
 }
}

// Narrow, series-specific catalogue aliases. PUR or PCR anywhere else
// cannot be used to price an ordinary Ultimate or Collector's Rare.
export function canonicalIssue(x){
 if(!x.code||!x.rarity)return x;
 let g=grade(x.rarity),n=x.label;
 const before=n.trim(),tail=' ('+x.code.toLowerCase()+')';
 if(before.toLowerCase().endsWith(tail))n=before.slice(0,-tail.length);
 if(x.id===654634&&x.code==='DOOD-ENSP1'&&label(x.group)==='doom of dimensions'&&
    g==='secret rare'&&n==='Jupiter the Power Patron of Destruction (SR)')return {...x,label:n.slice(0,-5)};
 if(/^TBC1-EN0(?:0[1-9]|1[0-4])$/.test(x.code)&&label(x.group)==='the pot collection'&&g==='ultra rare')
  return {...x,label:n,rarity:'Ultra Parallel Rare'};
 if(/^DOD-00[1-3]$/.test(x.code)&&label(x.group)==='dawn of destiny xbox'&&g==='prismatic secret rare'){
  if(x.code==='DOD-001'&&label(n)==='the winged dragon of ra')n+=' (original)';
  return {...x,group:'Yu-Gi-Oh! The Dawn of Destiny promotional cards',label:n};
 }
 if(/^LC01-EN00[1-6]$/.test(x.code)&&['legendary collection 1','legendary collection: 25th anniversary edition'].includes(label(x.group))){
  const first=label(x.group)==='legendary collection 1';
  if(!first)n=n.replace(/ \(25th anniversary edition\)$/i,'');
  if(/^LC01-EN00[123]$/.test(x.code)&&/^(?:obelisk the tormentor|slifer the sky dragon|the winged dragon of ra)(?: \(quarter century secret rare\))?$/i.test(n))
   n=n.replace(/^(.*?)( \(Quarter Century Secret Rare\))?$/i,'$1 (original)$2');
  return {...x,group:first?'Legendary Collection':x.group,label:n};
 }
 if(/^RA0[1-5]-EN\d+$/.test(x.code)){
  if(g==='prismatic ultimate rare'&&/ \(PUR\)$/i.test(n))
   return {...x,label:n.slice(0,-6),rarity:'Ultimate Rare'};
  if(g==="prismatic collector's rare"&&/ \(PCR\)$/i.test(n))
   return {...x,label:n.slice(0,-6),rarity:"Collector's Rare"};
 }
 if(/^HAC1-EN\d+$/.test(x.code)&&/ \(Duel Terminal\)$/.test(n)){
  const rarity={'duel terminal technology common':'Duel Terminal Normal Parallel Rare',
   'duel terminal technology ultra rare':'Duel Terminal Ultra Parallel Rare'}[g];
  if(rarity)return {...x,label:n.replace(/ \(Duel Terminal\)$/,''),rarity};
 }
 if(/^(?:DLCS|LDS[123]|BLC1)-EN\d+$/.test(x.code)&&g==='ultra rare'){
  const color=n.match(/ \((Blue|Purple|Green|Red|Silver)\)$/i);
  if(color)return {...x,label:n.slice(0,-color[0].length),rarity:'Ultra '+color[1].toLowerCase()};
 }
 return n===x.label?x:{...x,label:n};
}

// If a newly listed issue has an exact set number, name and finish but
// has not reached either checklist yet, publish a fully qualified price.
// A name, collector number or artwork by itself is insufficient.
export function additionalIssues(cards,csv,add,us,hints,seen){
 const ids=new Map();
 for(const x of cards){
  const n=label(x.name);
  ids.set(n,ids.has(n)?null:x.id);
 }
 for(const x of csv){
  if(!x.code||!x.rarity||!x.group||!/^[-A-Z0-9]+-EN(?:[A-Z]?\d+|SP1)$/i.test(x.code))continue;
  const g=grade(x.rarity),code=label(x.code);
  const title=label(x.label),suffix=' ('+g+')';
  const n=title.endsWith(suffix)?title.slice(0,-suffix.length):title;
  const fresh=x.code==='RA04-EN001'&&n==='dark magician (new art)'&&g==='quarter century secret rare'&&label(x.group)==='quarter century stampede';
  const id=ids.get(fresh?'dark magician':n);
  if(!id)continue;
  const k=printId('TCG',id,x.code,g);
  if(seen.has(k)||us.get(code+'|'+g)?.length!==1)continue;
  const qualified=k+'|'+label(x.group)+'|'+(fresh?'dark magician (new artwork)':n);
  const v=(x.prices.find(([k])=>version(k)==='unlimited')||x.prices[0])?.[1];
  if(!positive(v))continue;
  add(qualified,[v,null],'CSV:'+x.id);
  for(const [e,p] of x.prices)if(positive(p))add(qualified+'|edition:'+version(e),[p,null],'CSV:'+x.id);
  hints[k]=v;
 }
}

const kaiba='25th Anniversary Ultimate Kaiba Set';
const oversized='Duel Overload';
const legendary="Yugi's Legendary Decks";
const promo=(game,region)=>'Yu-Gi-Oh! '+game+' promotional cards ('+region+')';
const roses=promo('The Duelists of the Roses','EN/FR/DE/IT');
const sacred=region=>promo('The Sacred Cards',region);
const stair=region=>promo('Worldwide Edition: Stairway to the Destined Duel',region);
const prismatic='Prismatic Secret Rare';

// These game pack-ins have separate NA and European issues. On a
// rarity discrepancy the market row can only provide a comparison.
// The Spanish releases have different contents, see comparables.mjs.
const codes=[
 [roses,'DOR-001','Alpha The Magnet Warrior'],[roses,'DOR-002','Beta The Magnet Warrior'],[roses,'DOR-003','Gamma The Magnet Warrior'],
 [sacred('NA'),'TSC-001','Perfectly Ultimate Great Moth'],[sacred('NA'),'TSC-002','Riryoku'],[sacred('NA'),'TSC-003','Negate Attack'],
 [sacred('EU EN/FR/DE/IT'),'TSC-E001','Exchange'],[sacred('EU EN/FR/DE/IT'),'TSC-E002','Graceful Dice'],
 [sacred('EU EN/FR/DE/IT'),'TSC-E003','Skull Dice'],
 [stair('NA'),'SDD-001','Valkyrion the Magna Warrior'],[stair('NA'),'SDD-002','Sinister Serpent'],[stair('NA'),'SDD-003',"Harpie's Feather Duster"],
 [stair('EU EN'),'SDD-E001','Seiyaryu'],[stair('EU EN'),'SDD-E002','Acid Trap Hole'],[stair('EU EN'),'SDD-E003','Salamandra']
];
const atNumber=new Map(codes.map(([set,code,name])=>[code,{set,name}]));
const tickets=new Set(["Glory of the King's Hand",'Set Sail for The Kingdom','Duelist Kingdom'].map(label));

export function separateIssues(csv,products,add,hints){
 const key=(set,name,g)=>looseId('TCG',g,set,name);
 const checked=new Map();
 for(const p of products)if(p.market==='TCG'&&[label(oversized),label(kaiba)].includes(label(p.name))){
  for(const [name,g,,code] of p.rows)if(!code){
   const k=key(p.name,name,g);
   checked.set(k,(checked.get(k)||0)+1);
  }
 }
 for(const x of csv){
  const g=grade(x.rarity),name=label(x.label),set=label(x.group);
  let k,estimate=false;
  if(!x.code&&set===label(oversized)&&g==='common'&&name.endsWith(' (oversized)')){
   k=key(oversized,name.slice(0,-12),g);
   if(checked.get(k)!==1)continue;
  }else if(!x.code&&set===label(kaiba)&&g==='secret rare'&&name==='blue-eyes white dragon (secret rare)'){
   k=key(kaiba,'Blue-Eyes White Dragon',g);
   if(checked.get(k)!==1)continue;
  }else if((!x.code||x.code==='N/A')&&set===label('King of Games: '+legendary)&&tickets.has(name)&&g==='ultra rare'){
   k=key(legendary,name,g);
  }else{
   const rule=atNumber.get(x.code);
   if(!rule||![label(rule.name),label(rule.name)+' (the sacred cards)'].includes(name))continue;
   if(g!=='secret rare'&&g!==grade(prismatic))continue;
   k=key(rule.set,rule.name,prismatic);
   estimate=g!==grade(prismatic)||rule.set===roses;
  }
  const v=(x.prices.find(([k])=>version(k)==='unlimited')||x.prices[0])?.[1];
  if(!positive(v))continue;
  if(estimate){hints[k]=v;continue}
  add(k,[v,null],'CSV:'+x.id);
  for(const [e,n] of x.prices)if(positive(n))add(k+'|edition:'+version(e),[n,null],'CSV:'+x.id);
 }
}
