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
import {matches} from './pricing.mjs';
import {calibrate} from './calibration.mjs';
import {economy} from './training.mjs';
import {asianRates} from './regional-bands.mjs';
export function market(cards,singles,sealed,guide,csv,aggregate,rates){
 assert(guide.length>40000&&sealed.length>900&&singles.length>40000&&csv.length>30000);
 const products=providerRows(aggregate,true);
 assert(products.length>2300);
 const result=matches(cards,singles,sealed,guide,csv,products,rates);
 assert(Object.keys(result.prices).filter(k=>k.split('|').length===3).length>26000&&Object.keys(result.units).length>1500);
 assert(Object.keys(result.prices).filter(k=>k.startsWith('ocg|')).length>3000);
 const current=calibrate(result,cards,products,singles,guide,rates);
 const all=economy(cards,products,current,csv,rates);
 assert(all.valuation['@model'].training>35000);
 return all;
}
export function currency(text){
 const usd=Number(text.match(/currency=['"]USD['"] rate=['"]([\d.]+)['"]/)?.[1]);
 const jpy=Number(text.match(/currency=['"]JPY['"] rate=['"]([\d.]+)['"]/)?.[1]);
 assert(usd>0.3&&usd<4&&jpy>40&&jpy<500);
 const table={USD:usd,JPY:jpy};
 for(const [,key,value] of text.matchAll(/currency=['"]([A-Z]+)['"] rate=['"]([\d.]+)['"]/g)){
  if(!Object.hasOwn(asianRates,key))continue;
  const [,low,high]=asianRates[key],v=Number(value);
  if(v>low&&v<high)table[key]=v;
 }
 return table;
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
