import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import localizations from './regions.cjs';
import providerRows from './products.cjs';
import assert from 'node:assert/strict';
export const cm='https://downloads.s3.cardmarket.com/productCatalog/';
export const ygo='https://db.ygoprodeck.com/api/v7/cardinfo.php?misc=yes';
export const fx='https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
export const archive='https://github.com/iconmaster5326/YGOJSON/releases/download/v1/aggregate.zip';
export const norm=s=>String(s||'').trim().normalize('NFKC').toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ');
const uniq=(m,key,val)=>m.set(key,m.has(key)?null:val);
const positive=n=>+n>0&&+n<1e7&&Number.isFinite(+n);
export function market(cards,singles,sealed,guide){
 const exp=new Map(),prices={},units={},cmIds=new Map();
 const offers=new Map(guide.map(x=>[x.idProduct,x.avg]));
 assert(offers.size>40000&&sealed.length>900&&singles.length>40000);
 for(const x of sealed){
  if(![6,42,28,37].includes(x.idCategory)&&!/Structure Deck|Special Edition|Collector Tins/.test(x.categoryName))continue;
  const unit=x.idCategory===6?'pack':x.idCategory===42?'box':/Structure Deck|Starter Deck/.test(x.categoryName)?'deck':'bundle';
  const name=norm(x.name).replace(unit==='pack'?/ booster$/:unit==='box'?/ booster box$/:/ box set$/,'');
  if(unit==='pack')uniq(exp,name,x.idExpansion);
  const a=offers.get(x.idProduct);
  const key=name+'|'+unit;
  units[key]=Object.hasOwn(units,key)||!positive(a)?null:+a;
 }
 for(const x of singles)uniq(cmIds,x.idExpansion+'|'+norm(x.name),offers.get(x.idProduct));
 for(const c of cards){
  const sets=c.card_sets||[],perSet=new Map();
  for(const s of sets)uniq(perSet,norm(s.set_name),true);
  for(const s of sets){
   if(!s.set_code||!s.set_rarity)continue;
   const name=norm(s.set_name),key=[c.id,s.set_code,norm(s.set_rarity)].join('|');
   const eur=perSet.get(name)&&cmIds.get(exp.get(name)+'|'+norm(c.name));
   const a=[positive(s.set_price)?+s.set_price:null,positive(eur)?+eur:null];
   prices[key]=Object.hasOwn(prices,key)?null:a.some(Boolean)?a:null;
  }
 }
 for(const list of [prices,units])for(const k in list)if(!list[k])delete list[k];
 assert(Object.keys(prices).length>6000&&Object.keys(units).length>500);
 return {prices,units};
}
export function currency(text){
 const usd=Number(text.match(/currency=['"]USD['"] rate=['"]([\d.]+)['"]/)?.[1]);
 assert(usd>0.3&&usd<4);
 return {USD:usd};
}
export function catalog(a,buffer){
 const cards={},ban={},images={},products={},locales=localizations(buffer,true);
 // Fingerprints at the shipped dictionary's cut-off avoid re-shipping existing translations.
 const base=JSON.parse(readFileSync(new URL('./translation-base.json',import.meta.url)));
 for(const [key,v] of Object.entries(locales)){
  if(!key.startsWith('text:'))continue;
  for(const [l,t] of Object.entries(v))if(base[key]?.[l]===createHash('sha256').update(JSON.stringify(t)).digest('hex'))delete v[l];
  if(!Object.keys(v).length)delete locales[key];
 }
 for(const c of a){
  if(!Number.isSafeInteger(c.id)||!c.name)continue;
  const {card_images,card_prices,card_sets,banlist_info,misc_info,ygoprodeck_url,...body}=c;
  if(!card_images?.length)continue;
  cards[c.id]={...body,card_images:card_images.map(i=>({id:i.id})),misc_info:[{konami_id:misc_info?.[0]?.konami_id,tcg_date:misc_info?.[0]?.tcg_date,ocg_date:misc_info?.[0]?.ocg_date}]};
  for(const img of card_images)images[img.id]=img.image_url;
  if(banlist_info)ban[c.id]=banlist_info;
 }
 for(const x of providerRows(buffer)){
  if(x.names)locales[x.ref]=Object.fromEntries(['it','fr','de','pt'].filter(l=>x.names[l]).map(l=>[l,x.names[l]]));
  delete x.names;
  if(x.cover)images[x.ref]=x.cover;
  delete x.cover;products[x.ref]=x;
 }
 assert(Object.keys(products).length>2300&&Object.keys(cards).length>12000&&Object.keys(ban).length>100);
 return {cards,ban,images,products,locales};
}
