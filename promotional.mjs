// GPL-3.0-only. Audited retail aliases for series where the distributor
// lists a different finish name, or several series share one expansion.
// Only identities are stored here. Read the actual prices from each run.
import {label,grade,version,printId,listedId,positive} from './valuation.mjs';

const parallel='Normal Parallel Rare',ps='Prismatic Secret Rare',sc='Secret Rare',ur='Ultra Rare';
const promotions='Miscellaneous Promotional Cards',football='eFootball Collaboration Promos';
const mattel=n=>'Mattel Action Figure Promos: Series '+n;
const schedule=[
 // collector number, passcode, checklist title, checklist finish, CM set,
 // CM product, US product, US group, US finish, specific US listing title.
 ['SBPR-EN001',56747793,'United We Stand',ps,1365,567443,226648,promotions,sc,'United We Stand (Blue)'],
 ['SBPR-EN002',68007326,'Guardian Angel Joan',sc,1365,567444,244965,promotions,sc,'Guardian Angel Joan (Blue)'],
 ['SBPR-EN003',38517737,'Blue-Eyes Alternative White Dragon',sc,1365,580609],
 ['SBPR-EN004',71703785,'Palladium Oracle Mahad',ps,1365,607662,242776,promotions,sc,'Palladium Oracle Mahad (Blue)'],
 ['ADC1-EN001',46986420,'Dark Magician',ps,1365,690827,478804,promotions,ps,'Dark Magician (Adidas Exclusive)'],
 ['NKC1-EN001',37301660,'WINDS OF VICTORY',sc,1365,848906,673404,promotions,ps],
 ['NKC1-EN002',74677427,'Red-Eyes Black Dragon',sc,1365,845882,682794,promotions,ps],
 ['21CC-EN001',2139640,'Amabie','Common',1365,571178,239854,promotions,'Promo'],
 ['EFC1-EN001',85138716,'Rescue Rabbit',parallel,1365,851658,656252,football,'Parallel Rare'],
 ['EFC1-ENTKN',null,'NEYMAR JR',parallel,1365,851659,656253,football,'Parallel Rare','Token: NEYMAR JR'],
 ['CRC1-EN001',77699839,'Crocodile',parallel,1365,909790,717402,promotions,'Parallel Rare','Crocodile (Crocs Exclusive)'],
 ['JMP-EN001',89631139,'Blue-Eyes White Dragon',ur,1066,651767],
 ['JMP-EN002',74677427,'Red-Eyes Black Dragon',ur,1066,651768],
 ['YMM-FR001',87997872,'Theinen the Great Sphinx',sc,1846,301879],
 ['MF01-EN001',61204971,'Elemental HERO Thunder Giant',parallel,null,null,80059,mattel(1),'Parallel Rare'],
 ['MF02-EN001',83121692,'Elemental HERO Tempest',parallel,null,null,100446,mattel(2),'Rare'],
 ['MF02-EN002',10526791,'Elemental HERO Wildedge',parallel,null,null,79694,mattel(2),'Rare'],
 ['MF02-EN003',1546123,'Cyber End Dragon',parallel,null,null,94706,mattel(2),'Parallel Rare'],
 ['MF02-EN004',85066822,'Water Dragon',parallel,null,null,170809,mattel(2),'Rare'],
 ['MF03-EN002',58932615,'Elemental HERO Burstinatrix',parallel,1102,103173],
 ['MF03-EN004',20721928,'Elemental HERO Sparkman',parallel,1102,103214],
 ['MF03-EN005',59793705,'Elemental HERO Bladedge',parallel,1102,103166],
 ['MF03-EN006',35809262,'Elemental HERO Flame Wingman',parallel,1102,103186,158244,mattel(3),'Parallel Rare'],
 ['MF03-EN007',79979666,'Elemental HERO Bubbleman',parallel,1102,103170],
 ['MF03-EN009',70095154,'Cyber Dragon',parallel,1102,606016],
 ['MF03-EN011',50916353,'Chthonian Soldier',parallel,1102,102468]
];
function uniqueRows(rows,ids,field){
 const items=new Map();
 for(const x of rows)if(ids.has(x[field]))items.set(x[field],items.has(x[field])?null:x);
 return items;
}
export function promotional(cards,products,singles,guide,csv,prices,refs){
 const numbers=new Set(schedule.map(r=>r[0]));
 const euIds=new Set(schedule.map(r=>r[5]).filter(Boolean));
 const singlesById=uniqueRows(singles,euIds,'idProduct'),sales=uniqueRows(guide,euIds,'idProduct');
 const usById=uniqueRows(csv,new Set(schedule.map(r=>r[6]).filter(Boolean)),'id');
 const index=uniqueRows(cards,new Set(schedule.map(r=>r[1]).filter(Boolean)),'id');
 const rows=new Map();
 for(const p of products)if(p.market==='TCG')for(const [name,g,,code,info] of p.rows){
  if(!numbers.has(code))continue;
  const a=rows.get(code)||[];
  a.push([p.name,name,g,info?.id]);rows.set(code,a);
 }
 for(const [code,id,name,g,exp,eu,us,group,usGrade,caption=name] of schedule){
  const card=index.get(id),check=rows.get(code)||[];
  if(id&&label(card?.name)!==label(name))continue;
  const issue='eFootball collaboration cards';
  if(!id&&!check.some(([set])=>label(set)===label(issue)))continue;
  const matches=check.filter(([,n,r,k])=>label(n)===label(name)&&grade(r)===grade(g)&&(k||null)===id);
  if(matches.length!==check.length)continue;
  if(!matches.length&&!card?.card_sets?.some(s=>s.set_code===code&&grade(s.set_rarity)===grade(g)))continue;
  const key=id?printId('TCG',id,code,g):listedId(code,g,issue,name);
  const x=singlesById.get(eu),q=sales.get(eu),a=usById.get(us);
  let euro,dollar;
  if(x&&q&&x.idExpansion===exp&&x.idCategory===5&&q.idCategory===5&&label(x.name)===label(name)){
   euro=[q.avg30,q.avg7,q.avg].find(positive);
   // An isolated cent-level guide surrounded by three-figure listings
   // cannot validate a scarce third-series insert. Retry on every refresh.
   if(exp===1102&&positive(q.low)&&euro<q.low*.01)euro=undefined;
  }
  if(a&&a.code===code&&label(a.group)===label(group)&&label(a.label)===label(caption)&&grade(a.rarity)===grade(usGrade)
     &&a.prices?.length===1&&version(a.prices[0][0])==='limited'&&positive(a.prices[0][1]))dollar=a.prices[0][1];
  if(!dollar&&!euro)continue;
  const previous=refs['q|'+key]?.split('+')||[];
  // A provisional set_price must never block a validated market pair.
  // Keep the distributor's real quote if it was already linked above.
  const [provisional,v]=prices[key]||[];
  const u=previous.includes('YGO')?null:provisional;
  const source=[u?previous.find(s=>s.startsWith('CSV:')):dollar&&'CSV:'+us,v?previous.find(s=>s.startsWith('CM:')):euro&&'CM:'+eu];
  if((u||dollar)&&!source[0]||(v||euro)&&!source[1])continue;
  prices[key]=[u||dollar||null,v||euro||null];
  refs['q|'+key]=source.filter(Boolean).join('+');
  const limited=key+'|edition:limited';
  if(dollar&&!prices[limited]){prices[limited]=[dollar,null];refs['q|'+limited]='CSV:'+us}
 }
}
