// GPL-3.0-only. Only join *identified* English TCG printings. Never fall
// back to the card-wide YGOPRODeck minimum, an asking price or a different art.
export const norm=s=>String(s||'').trim().normalize('NFKC').toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ');
const label=s=>norm(s).replace(/""/g,'"').replace(/\s*:\s*/g,': ').replace(/[–—]/g,'-');
const grade=s=>label(s).replace(/^starfoil$/,'starfoil rare').replace(/^cr$/,"collector's rare");
const valid=x=>Number.isFinite(+x)&&+x>0;
const unique=(m,k,v)=>m.set(k,m.has(k)?null:v);
function append(map,k,value){
 if(!map.has(k))map.set(k,[]);
 map.get(k).push(value);
}
function sealedKey(raw,kind){
 const name=label(raw).replace(/\s*-?\s*booster (?:pack|box)$/,'').replace(/ booster$| box set$/,'');
 return name+'|'+kind;
}
function sealedOffer(row){
 if(row.code||row.rarity)return;
 const title=row.label.replace(/\s*\[(1st Edition|Unlimited Edition)\]$/i,'');
 if(/display|case|blister|lot of|pack of|bundle of|sleeved|random|[0-9] packs/i.test(title))return;
 const kind=/booster pack$/i.test(title)?'pack':/booster box$/i.test(title)?'box':
 /(?:starter|structure) deck/i.test(title)?'deck':/special edition|tin$|legendary decks|collector.s box/i.test(title)?'bundle':null;
 if(kind)return sealedKey(title,kind)+(title===row.label?'':'|edition:'+edition(row.label.slice(title.length).trim().slice(1,-1)));
}
const edition=s=>norm(s).replace(/ edition$/,'');
const estimate=rows=>rows.find(([k])=>edition(k)==='unlimited')||rows.find(([k])=>k==='Normal')||rows[0];
function compatible(name,row){
 const full=label(row.label),base=label(name);
 return full===base||full===base+' ('+label(row.rarity)+')';
}
export function matches(cards,singles,sealed,guide,csv){
 const offers=new Map(guide.map(x=>[x.idProduct,[x.avg,x.avg30,x.avg7].find(valid)]));
 const exp=new Map(),cm=new Map(),cmProducts=new Map(),us=new Map(),usProducts=new Map();
 const prices={},units={};
 for(const x of sealed){
  const kind=({6:'pack',42:'box',28:'deck',36:'deck',31:'bundle',34:'bundle',37:'bundle'})[x.idCategory];
  if(!kind)continue;
  const key=sealedKey(x.name,kind);
  unique(cmProducts,key,offers.get(x.idProduct));
  const title=key.split('|')[0];
  if(!exp.has(title)||exp.get(title)===x.idExpansion)exp.set(title,x.idExpansion);
  else exp.set(title,null);
 }
 for(const x of singles)unique(cm,x.idExpansion+'|'+label(x.name),offers.get(x.idProduct));
 for(const x of csv){
  if(x.code&&x.rarity)append(us,norm(x.code)+'|'+grade(x.rarity),x);
  else{
   const key=sealedOffer(x);
   if(key)unique(usProducts,key,estimate(x.prices)?.[1]);
  }
 }
 for(const [k,n] of cmProducts)if(valid(n))units[k]=+n;
 for(const [k,n] of usProducts)if(valid(n)){
  units['usd|'+k]=+n;
  const [base,version]=k.split('|edition:');
  if(version&&!usProducts.has(base)&&(version==='unlimited'||!usProducts.has(base+'|edition:unlimited')))units['usd|'+base]=+n;
 }
 const out=new Map();
 let direct=0,ambiguous=0,exceptional=0;
 for(const c of cards){
  const sets=c.card_sets||[],perSet=new Map();
  for(const s of sets)unique(perSet,label(s.set_name),true);
  for(const s of sets){
   if(!s.set_code||!s.set_rarity||!/rare|print|common|starfoil|^cr$/i.test(s.set_rarity))continue;
   const name=label(s.set_name),key=[c.id,s.set_code,norm(s.set_rarity)].join('|');
   const possible=us.get(norm(s.set_code)+'|'+grade(s.set_rarity))||[];
   const candidates=possible.filter(x=>compatible(c.name,x));
   // A marketplace can list a version and an unqualified row on the same
   // collector number. A missing version cannot identify the unqualified row.
   if(possible.length>1||possible.length&&!candidates.length){
    ambiguous++;
    for(const x of possible){
     const full=label(x.label);
     if(!full.startsWith(label(c.name)+' (')&&!compatible(c.name,x))continue;
     const v=estimate(x.prices)?.[1];
     if(valid(v))unique(out,key+'|'+label(x.group)+'|'+full,[v,null]);
    }
    continue;
   }
   const eur=perSet.get(name)&&cm.get(exp.get(name)+'|'+label(c.name));
   const matched=candidates[0];
   let usd=valid(s.set_price)?+s.set_price:null;
   if(matched){
    for(const [k,v] of matched.prices)if(valid(v))unique(out,key+'|edition:'+edition(k),[v,null]);
    const v=estimate(matched.prices)?.[1];
    if(valid(v)){usd=v;direct++}
   }
   if(usd>=1000||eur>=1000)exceptional++;
   if(usd||valid(eur))unique(out,key,[usd,valid(eur)?+eur:null]);
  }
 }
 for(const [k,a] of out)if(a)prices[k]=a;
 console.log('Market audit',{direct,ambiguous,exceptional});
 return {prices,units};
}
