import fs from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash,verify} from 'node:crypto';
import assert from 'node:assert/strict';
import {cm,ygo,fx,archive,market,currency,catalog} from './sources.mjs';
import {collect} from './tcgcsv.mjs';
import {history,mergePrevious,checked} from './history.mjs';
const repo='xHenryxx/Veylpack-data',base='https://github.com/'+repo+'/releases/download/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const now=Date.now(),tag='vdata-'+now;
const pub=await fs.readFile('data.pub','utf8');
const read=async(url,headers={})=>{
 let err;
 for(let i=0;i<4;i++){
  try{
   const r=await fetch(url,{headers,signal:AbortSignal.timeout(90000)});
   if(!r.ok)throw Error(new URL(url).hostname+' HTTP '+r.status);
   const b=Buffer.from(await r.arrayBuffer());assert(b.length<140e6);return b;
  }catch(e){err=e;await new Promise(r=>setTimeout(r,1500*2**i))}
 }
 throw err;
};
const json=async url=>JSON.parse(await read(url));
const list=JSON.parse(await read('https://api.github.com/repos/'+repo+'/releases?per_page=12',{Authorization:'Bearer '+process.env.GH_TOKEN}));
const latest=list.find(x=>!x.draft&&!x.prerelease);
let state={schema:1,streams:{},due:{}};
if(latest){
 const {body,signature}=await json(base+latest.tag_name+'/head.json');
 assert(verify(null,Buffer.from(body),pub,Buffer.from(signature,'base64')));
 state=JSON.parse(body);assert(state.schema===1&&state.tag===latest.tag_name);
}
const dir='out/';
const write=(k,b)=>fs.writeFile(dir+k,b);
await fs.mkdir(dir,{recursive:true});
async function publish(k,data,confirmed=false){
 const steps=state.streams[k]||[],values={},gone={};
 for(const prev of steps){
  const b=await read(base+prev.tag+'/'+prev.sha+'.gz');assert(sha(b)===prev.sha);
  const x=JSON.parse(gunzipSync(b));Object.assign(values,x.up);
  for(const id of x.drop)delete values[id];
  if(prev===steps.at(-1))Object.assign(gone,x.missing);
 }
 if(k==='history')data=checked(mergePrevious(values,data));
 const n=Object.keys(data).length;
 assert(n>=Object.keys(values).length*.92,'Unexpected decrease '+k);
 // Limit replay cost for the learned index. Compaction is a new signed
 // snapshot, never an in-place replacement of a published asset.
 const compact=(k==='valuation'||k==='history')&&steps.length>=14;
 const up={},drop=[],missing={};
 for(const [id,value] of Object.entries(data))if(compact||JSON.stringify(values[id])!==JSON.stringify(value))up[id]=value;
 for(const id in values)if(!compact&&!Object.hasOwn(data,id)){
  if(gone[id]||confirmed)drop.push(id);else missing[id]=1;
 }
 if(!Object.keys(up).length&&!drop.length&&!Object.keys(missing).length&&!Object.keys(gone).length)return;
 const b=gzipSync(JSON.stringify({k,up,drop,missing}),{level:9});
 assert(b.length<64e6&&JSON.parse(gunzipSync(b,{maxOutputLength:128e6})).k===k);
 const hash=sha(b);await write(hash+'.gz',b);
 state.streams[k]=[...(compact?[]:steps),{tag,sha:hash,size:b.length}];
 console.log(k,n,'changed',Object.keys(up).length,'removed',drop.length);
}
const errors=[];const previousDue=JSON.stringify(state.due);
async function attempt(key,hours,fn){
 const interval=hours*3600000;
 if(state.due[key]&&now<state.due[key]-600000&&process.env.FORCE!=='true')return;
 const save=structuredClone(state);
 try{
  const result=await fn();for(const [k,v] of Object.entries(result))await publish(k,v,key==='prices');
  if(key==='prices')state.pricingV3=true;
  state.due[key]=state.due[key]?Math.max(now+interval-1800000,Math.min(now+interval,state.due[key]+interval)):now+interval;
 }catch(e){state=save;console.error(key,e.message);errors.push(key)}
}
let db,raw,rates;
const aggregate=async()=>raw??=await read(archive);
const exchange=async()=>rates??=currency(String(await read(fx)));
const cards=async()=>{const c=db??=(await json(ygo)).data;assert(c.length>13000);return c};
await attempt('currency',12,async()=>({fx:await exchange()}));
await attempt('prices',12,async()=>market(await cards(),(await json(cm+'productList/products_singles_3.json')).products,
 (await json(cm+'productList/products_nonsingles_3.json')).products,(await json(cm+'priceGuide/price_guide_3.json')).priceGuides,await collect(),await aggregate(),await exchange()));
await attempt('history',12,async()=>({history:await history(await cards(),await aggregate(),await json('https://db.ygoprodeck.com/api/v7/cardsets.php'),json,now)}));
await attempt('catalog',168,async()=>catalog(await cards(),await aggregate()));
if(errors.length)await fs.writeFile('failed',errors.join(', '));
if(!Object.keys(state.streams).length||(!latest&&errors.length))throw Error('Incomplete initial data');
if(latest&&JSON.stringify(state.due)===previousDue)process.exit(0);
const keep=new Set(Object.values(state.streams).flat().filter(s=>s.tag===tag).map(s=>s.sha+'.gz'));
for(const f of await fs.readdir(dir))if(!keep.has(f))await fs.unlink(dir+f);
await fs.writeFile('payload.json',JSON.stringify({...state,created:now,tag}));
await fs.writeFile('tag',tag);
