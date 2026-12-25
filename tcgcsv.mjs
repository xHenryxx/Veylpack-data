// TCGCSV provides a daily market snapshot. Only the data publisher contacts it.
import {setTimeout as delay} from 'node:timers/promises';
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import assert from 'node:assert/strict';
const root='https://tcgcsv.com/';
const request=async path=>{
 for(let i=0;i<4;i++){
  await delay(i?3000*2**i:125);
  try{
   const r=await fetch(root+path,{headers:{'User-Agent':'Veylpack-data/1.0 (github.com/xHenryxx/Veylpack-data)'},signal:AbortSignal.timeout(30000)});
   if(!r.ok)throw Error(path+' HTTP '+r.status);
   const v=await r.text();
   if(path.endsWith('.txt'))return v.trim();
   const {results}=JSON.parse(v);assert(Array.isArray(results));return results;
  }catch(e){if(i===3)throw e}
 }
};
async function cached(dir,key,version,load){
 const file=dir+'/'+key+'.json';
 const old=await readFile(file,'utf8').then(JSON.parse).catch(()=>null);
 if(old?.version===version)return old.value;
 const value=await load();
 await writeFile(file+'.tmp',JSON.stringify({version,value}));await rename(file+'.tmp',file);
 return value;
}
export async function collect(dir='cache'){
 await mkdir(dir,{recursive:true});
 const stamp=await request('last-updated.txt');
 assert(stamp&&stamp.length<80&&Number.isFinite(Date.parse(stamp)),stamp);
 const path='tcgplayer/2/';
 const groups=await cached(dir,'groups',stamp,()=>request(path+'groups'));
 assert(groups.length>400&&groups.length<2000);console.log('TCGCSV',stamp,groups.length);
 const rows=[];
 for(const {groupId,name,modifiedOn} of groups){
  assert(Number.isSafeInteger(groupId));
  const products=await cached(dir,groupId+'-products',modifiedOn||stamp,async()=>{
   const all=await request(path+groupId+'/products');
   return all.map(x=>[x.productId,x.name,...['Number','Rarity'].map(k=>x.extendedData?.find(v=>v.name===k)?.value)]);
  });
  const prices=new Map();
  const quotes=await cached(dir,groupId+'-prices',stamp,async()=>{
   const all=await request(path+groupId+'/prices');
   return all.filter(x=>x.marketPrice>0).map(x=>[x.productId,x.subTypeName,x.marketPrice]);
  });
  for(const [id,edition,n] of quotes){
   if(!prices.has(id))prices.set(id,[]);
   prices.get(id).push([edition,n]);
  }
  for(const [id,label,code,rarity] of products)if(prices.has(id))rows.push({id,label,code,rarity,group:name,prices:prices.get(id)});
 }
 assert(rows.length>30000);console.log('TCGCSV offers',rows.length);
 return rows;
}
