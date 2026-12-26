// GPL-3.0-only. Additional market identities checked against public
// checklists. See SOURCES.md for the treatment and competition references.
import {printingName,label,title,grade,version,positive,limitedKey,magnificentKey,tokenKey,sheepKey,looseId,printId} from './valuation.mjs';

// Sets sold by vending machines and individual magazine inserts have no
// sealed booster to identify their Cardmarket expansion. Never use a
// nearest-name or nearest-checklist guess. Both the reviewed ID and an
// independent, current checklist have to agree.
const editionRefs=new Map();
const link=(market,name,id)=>editionRefs.set(market+'|'+title(name),id);
for(let i=1;i<=7;i++){
 link('OCG','Booster '+i,[0,5770,5771,5772,5773,5774,5775,5777][i]);
 link('TCG','Duel Terminal '+i,[0,1380,1381,1382,1383,1384,1385,1439][i]);
}
for(let i=1;i<=3;i++)link('OCG','Booster R'+i,5604+i);
link('OCG','V Jump promotional cards',6051);
link('OCG','Weekly Shōnen Jump',6052);
link('TCG','Shonen Jump promotional cards',1066);
link('TCG','The Lost Art Promotion',2074);
link('TCG','Demo Deck 2016',1762);
link('TCG','Duel Terminal - Preview Wave 2',1379);
export function linkInserts(products,singles,exp){
 const listings=new Map(),sets=new Map();
 for(const x of singles){
  if(!listings.has(x.idExpansion))listings.set(x.idExpansion,new Set());
  listings.get(x.idExpansion).add(printingName(x.name));
 }
 for(const p of products){
  const k=p.market+'|'+title(p.name);
  if(!editionRefs.has(k))continue;
  sets.set(k,sets.has(k)?null:p);
 }
 for(const [k,p] of sets){
  if(!p||exp.has(k)||p.market==='OCG'&&p.region!=='jp')continue;
  const id=editionRefs.get(k),a=listings.get(id);
  if(!a||a.size<8)continue;
  const b=new Set(p.rows.map(r=>printingName(r[0])));
  let n=0;
  for(const name of b)if(name&&a.has(name))n++;
  if(n>=8&&n>=.9*Math.max(a.size,b.size))exp.set(k,id);
 }
}

// The grade is absent from the source export. Only these catalogue
// entries have a single known printing in the corresponding release.
const annual=new Map([
 [786415,['TCG','2024-ENP01','Doomcaliber Knight','Quarter Century Secret Rare']],
 [786416,['TCG','2024-ENP02','Swords of Revealing Light','Quarter Century Secret Rare']],
 [845896,['TCG','2025-FRP01','Breaker the Magical Warrior','Secret Rare']],
 [845897,['TCG','2025-FRP02','Mirror Force','Secret Rare']],
 [904028,['OCG','2026-JPP01','Blue-Eyes Ultimate Dragon','Secret Rare']],
 [904031,['OCG','2026-JPP02','Polymerization','Secret Rare']]
]);
export function annualGifts(singles,offers,cm,cards){
 const result=new Map();
 for(const x of singles){
  const issue=annual.get(x.idProduct);
  if(!issue||x.idExpansion!==2622)continue;
  const [region,code,name,g]=issue;
  if(label(name)!==label(x.name)||!positive(offers.get(x.idProduct))||cm.get('2622|'+printingName(name))?.[1]!==x.idProduct)continue;
  const ids=cards.filter(c=>c.name===name);
  if(ids.length===1)result.set([region,code,label(name),grade(g)].join('|'),[offers.get(x.idProduct),x.idProduct,ids[0].id]);
 }
 return result;
}
export function unnumbered(products,exp,cm,add){
 for(const p of products){
  if(p.market!=='OCG'||p.region!=='jp'||!/^(Vol\.[1-7]|Booster [1-7])$/.test(p.name))continue;
  const id=exp.get('OCG|'+title(p.name));
  if(!id)continue;
  const rows=Map.groupBy(p.rows,r=>printingName(r[0]));
  for(const [n,list] of rows){
   if(list.length!==1)continue;
   const [[name,g,,code]]=list,x=cm.get(id+'|'+n);
   if(!name||!g||code||!positive(x?.[0]))continue;
   add(looseId('OCG',g,p.name,name),[null,x[0]],'CM:'+x[1]);
  }
 }
}

// Token art is listed by the summoning card in one source and by the
// resulting token in the other. The 2026 demos use one expansion for
// modules A through L. A repeated title in that expansion is ambiguous.
export function demoAndTokens(singles,offers,csv,add){
 const demos=singles.filter(x=>x.idExpansion===6990);
 if(demos.length===115){
  for(const [name,group] of Map.groupBy(demos,x=>printingName(x.name))){
   const id=group[0].idProduct;
   if(name&&group.length===1&&positive(offers.get(id)))add('26DE|common|'+name,[null,offers.get(id)],'CM:'+id);
  }
 }
 const tokens=singles.filter(x=>x.idExpansion===1257);
 const labels=['','Grinder Golem','Phantom Skyblaster','Arcana Force XVIII Moon','Regenerating Rose','Sinister Seeds',
  'Destiny Hero - Double Dude','Raviel, Lord of Phantasms','Stray Lambs',"Fiend's Sanctuary"];
 for(let i=1;i<=9;i++){
  const code='TKN3-EN00'+i;
  const listings=csv.filter(x=>x.code===code&&x.group==='Yu-Gi-Oh! Tokens'&&x.rarity==='Common'&&x.label==='Token: '+labels[i]);
  const eu=tokens.filter(x=>tokenKey(code,'Common',x.name));
  const price=eu.length===1&&offers.get(eu[0].idProduct);
  const x=listings.length===1&&listings[0],usd=x?.prices?.length===1&&x.prices[0][1];
  if(!positive(usd)&&!positive(price))continue;
  const key='token|'+code+'|common';
  const src=[positive(usd)&&'CSV:'+x.id,positive(price)&&'CM:'+eu[0].idProduct].filter(Boolean).join('+');
  add(key,[usd||null,price||null],src);
  if(positive(usd))add(key+'|edition:'+version(x.prices[0][0]),[usd,null],'CSV:'+x.id);
 }
}

export function printTreatments(csv,cards,add){
 const base=new Map();
 for(const card of cards)for(const r of card.card_sets||[]){
  if(!/^2[56]LP-EN\d{3}$/.test(r.set_code)&&!magnificentKey(r.set_code,r.set_rarity,card.name))continue;
  const k=r.set_code+'|'+grade(r.set_rarity);
  base.set(k,base.has(k)?null:card);
 }
 for(const x of csv){
  if(!x.code||!x.rarity)continue;
  let key;
  if(/^MAM[SO]-EN/.test(x.code)&&x.group===(x.code[3]==='O'?'Magnificent Monsters':'Magnificent Maestros')){
   const g=grade(x.rarity);
   const c=base.get(x.code+'|'+g);
   if(!c)continue;
   const n=printingName(x.label),plain=printingName(c.name);
   const endings={
    'starlight rare':[' (starlight rare)',' (starlight rare) (extended art)'],
    'ultra rare':Number(x.code.slice(-3))>18?[' (extended art)']:['',' (extended art)'],
    'grand master rare':[' (gmr)',' (grand master rare)',' (grand master rare) (extended art)']
   };
   if(!endings[g]?.some(t=>plain+t===n))continue;
   key=magnificentKey(x.code,g,g==='ultra rare'?n:c.name);
  }
  if(/^TKN1-EN00[1-4]$/.test(x.code)&&x.group==='Yu-Gi-Oh! Tokens'){
   const names=['','Token: Sheep (Blue)','Token: Scapegoat (Yellow)','Token: Scapegoat (Orange)','Token: Scapegoat (Red)'];
   if(names[Number(x.code.at(-1))]===x.label)key=sheepKey(x.code,x.rarity,'Token');
  }
  if(/^2[56]LP-EN\d{3}$/.test(x.code)&&x.group==='Limited Pack World Championship 20'+x.code.slice(0,2)){
   const g=grade(x.rarity).replace(/^emblazoned /,'');
   const c=base.get(x.code+'|'+g);
   const name=printingName(x.label),suffix=name.match(/ \(([^()]+)\)$/)?.[1];
   const clean=suffix?name.slice(0,-suffix.length-3):name;
   if(!c||clean!==printingName(c.name))continue;
   const alt=suffix==='emblazoned alternate art';
   const stamped=alt||['emblazoned','emblazoned secret rare','eur','esr'].includes(suffix);
   const required=x.code==='25LP-EN000'||x.code==='26LP-EN001';
   if((required&&!stamped)||(!stamped&&suffix&&suffix!==g))continue;
   if((alt&&g!=='secret rare')||(suffix==='esr'&&g!=='secret rare')||(suffix==='eur'&&g!=='ultra rare'))continue;
   key=limitedKey(x.code,g,c.name,stamped,alt);
   // Stamp-only high-value issues are also the base collector number.
   // Their normal publisher path has no generic offer to attach.
   if(required&&x.code==='25LP-EN000'&&x.prices.length===1&&positive(x.prices[0][1]))
    add(printId('TCG',c.id,x.code,g),[x.prices[0][1],null],'CSV:'+x.id);
  }
  if(!key)continue;
  const offer=x.prices.find(([k])=>version(k)==='unlimited')||x.prices[0];
  if(positive(offer?.[1]))add(key,[offer[1],null],'CSV:'+x.id);
  for(const [e,v] of x.prices)if(positive(v))add(key+'|edition:'+version(e),[v,null],'CSV:'+x.id);
 }
}

// The US guide separates the North American and European name foils.
// An unqualified local issue is a comparison even when both are quoted.
// Nike's catalogue grade is Secret, the US guide calls it Prismatic.
export function foilComparison(code,g,name,us){
 const pharaoh=/^(?:KICO|MAMA)-EN\d{3}$/.test(code)&&["pharaoh's rare","ultra rare (pharaoh's rare)"].includes(grade(g));
 const nike=/^NKC1-EN00[12]$/.test(code)&&grade(g)==='secret rare';
 if(!pharaoh&&!nike)return;
 const group=pharaoh?(code.startsWith('MAMA')?'Magnificent Mavens':"King's Court"):'Miscellaneous Promotional Cards';
 const grades=pharaoh?["secret pharaoh's rare","ultra pharaoh's rare"]:['prismatic secret rare'];
 const values=[];
 for(const rarity of grades){
  const matches=us.get(code.toLowerCase()+'|'+rarity);
  if(matches?.length!==1)continue;
  const [x]=matches;
  if(x.group!==group||![printingName(name),printingName(name)+' ('+rarity+')'].includes(printingName(x.label)))continue;
  const v=(x.prices.find(([k])=>version(k)==='unlimited')||x.prices[0])?.[1];
  if(positive(v))values.push(v);
 }
 if(values.length)return Math.sqrt(values[0]*values.at(-1));
}

// The expansion feed supplies four products per reimagined card with
// identical names but *no* grades. Product ID order is not evidence.
// A separated top tier is useful for comparisons only. Shrink the tier
// towards the serial / Starlight ratio on other four-treatment releases.
export function serialPeers(cards,singles,guide){
 const issues=new Map(),lots=new Map(),prices=new Map(),pairs=[];
 for(const c of cards)for(const r of c.card_sets||[]){
  if(grade(r.set_rarity)!=='grand master rare'||!magnificentKey(r.set_code,r.set_rarity,c.name))continue;
  const k=(r.set_code[3]==='O'?6590:6680)+'|'+printingName(c.name);
  issues.set(k,issues.has(k)?null:r.set_code);
 }
 if(!issues.size)return {};
 for(const x of singles)if([6590,6680].includes(x.idExpansion)){
  const key=x.idExpansion+'|'+printingName(x.name);
  if(!issues.get(key))continue;
  if(!lots.has(key))lots.set(key,new Set());
  lots.get(key).add(x.idProduct);
  prices.set(x.idProduct,null);
 }
 for(const x of guide)if(prices.has(x.idProduct)){
  const sold=[x.avg30,x.avg7,x.avg].find(positive);
  if(sold||positive(x.low))prices.set(x.idProduct,[sold||x.low,!!sold]);
 }
 for(const [key,ids] of lots){
  if(ids.size!==4)continue;
  const q=[...ids].map(id=>prices.get(id));
  if(!q.every(Boolean))continue;
  const [[top,sold],[second,sale],[third]]=q.sort((a,b)=>b[0]-a[0]);
  if(!sale||top<second*3||second<third*1.5)continue;
  pairs.push({code:issues.get(key),top,sold,second});
 }
 const result={};
 for(const {code,top,sold,second} of pairs){
  const ratios=pairs.filter(r=>r.code!==code&&r.sold).map(r=>r.top/r.second).sort((a,b)=>a-b);
  if(ratios.length<4)continue;
  const middle=Math.sqrt(ratios[Math.floor((ratios.length-1)/2)]*ratios[Math.floor(ratios.length/2)]);
  const peer=second*middle;
  // A low asking price is much weaker evidence than an average of sales.
  const aim=Math.min(peer*3,Math.max(peer/3,top));
  const centre=aim**(sold?.8:.45)*peer**(sold?.2:.55);
  const spread=Math.max(1.2,Math.sqrt(Math.max(aim/peer,peer/aim)));
  result['TCG|'+code+'|grand master rare']=[Math.round(centre/spread*100)/100,Math.round(centre*spread*100)/100,'EUR',sold?'gmrSales':'gmrOffers'];
 }
 return result;
}
