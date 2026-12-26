// GPL-3.0-only. Estimate one acquisition, not the sum of an entire checklist.
import assert from 'node:assert/strict';
import {amount,displayPiece,label,printId,listedId,qualifiedId,looseId,unitId,localUnit,regionalPack,grade,productType,shopPrice,paidOffer,
        sealedGuide,sealedSignal,collectible,predict,positive,referenceUnit} from './valuation.mjs';

export function slotBasket(distribution,items){
 if(!distribution?.slots?.length)return;
 const pools=new Map();
 for(const {g,eur} of items){
  const name=grade(g);
  if(!name||!positive(eur))continue;
  const pool=pools.get(name)||{sum:0,count:0};
  pool.sum+=eur;pool.count++;
  pools.set(name,pool);
 }
 let contents=0,size=0;
 for(const slot of distribution.slots){
  const n=slot.qty??1;
  if(slot.type!=='pool'||slot.set||slot.card||!slot.rarity?.length||!(n>0))return;
  let remainder=1;
  for(const [i,t] of slot.rarity.entries()){
   const chance=t.chance?1/t.chance:remainder;
   if(!(chance>0)||chance>remainder+1e-10||(!t.chance&&i!==slot.rarity.length-1))return;
   const groups=t.rarities?t.rarities.map(g=>pools.get(grade(g))):[...pools.values()];
   if(!groups.length||groups.some(p=>!p))return;
   const weighted=slot.proportionate||!t.rarities;
   const sum=groups.reduce((a,p)=>a+p.sum/(weighted?1:p.count),0);
   const count=groups.reduce((a,p)=>a+(weighted?p.count:1),0);
   contents+=n*chance*sum/count;
   remainder-=chance;
  }
  if(Math.abs(remainder)>1e-9)return;
  size+=n;
 }
 return {contents,size};
}

export function printBasket(p,type,items){
 const recipe=slotBasket(p.distribution,items);
 if(recipe)return recipe;
 const total=items.reduce((a,r)=>a+r.eur*r.n,0),n=items.reduce((a,r)=>a+r.n,0);
 if(!n)return {contents:0,size:0};
 // An undivided tournament archive lists several awards, years or
 // alternate finishes. These cannot be won together in one opening.
 if(type==='prize'||/^duelist league\b/i.test(p.name)&&!/\bdemo\b/i.test(p.name))
  return {contents:total/n,size:1};
 if(p.distribution==='preconstructed'||type==='deck'||type==='promo'&&n<=3)
  return {contents:total,size:n};
 const size=Math.min(n,type==='promo'?1:p.market==='TCG'?9:5);
 return {contents:total/n*size,size};
}

export function valueProducts(data,products,model,levels,values){
 const byRef=new Map(products.map(p=>[p.ref,p])),visited=new Set(),memo=new Map();
 const round=n=>Math.max(.01,Math.round(n*1e4)/1e4);
 const direct=k=>amount([data.units['usd|'+k],data.units[k]],model.usd);
 function price(p){
  if(memo.has(p.ref))return memo.get(p.ref);
  assert(!visited.has(p.ref),'Cyclic components');
  visited.add(p.ref);
  const region=p.market,type=p.components?'bundle':productType(p.name);
  const market=region==='OCG'?regionalPack(p.name,p.rows,p.region):'';
  const key=localUnit(region,p.name,type,market),offer=shopPrice(p.name);
  if(region==='MD'){
   const gems=(paidOffer(p.name)/model.gem)||offer||(type==='deck'||p.rows.length>=40&&p.distribution==='preconstructed'?500:100);
   values['d|'+label(p.name)]=gems;
   memo.set(p.ref,gems*model.gem);
  }else if(direct(key)){
   memo.set(p.ref,direct(key));
  }else{
   const guide=sealedGuide(model,region,p.name,type,'',market)||sealedGuide(model,region,p.name,'bundle','',market);
   const items=p.rows.map(([raw,g,n,code,info])=>{
    const id=info?.id||label(raw);
    const k=!code?looseId(region,g,p.name,raw):region==='TCG'&&!info?.id?listedId(code,g,p.name,raw):printId(region,id,code,g);
    const display=!code&&region==='TCG'&&displayPiece(p.name)&&(direct(unitId(region,p.name,'bundle'))||guide?.eur);
    const eur=amount(data.prices[qualifiedId(k,p.name,raw)]||data.prices[k],model.usd)||display||values['e|'+k]||
     collectible(model,region,code,g,p.name,raw,levels[id])?.eur||predict(model,region,id,grade(g),label(p.name),p.date,levels[id],code);
    return {eur,n:n||1,g};
   });
   let {contents,size}=printBasket(p,type,items);
   if(p.components?.length){
    // Use the child's own unit, not the combined pool of every booster.
    for(const {ref,count} of p.components){
     const child=byRef.get(ref);
     assert(child?.market===region&&Number.isInteger(count)&&count>0,'Missing component '+ref);
     contents+=price(child)*count;
     size+=count;
    }
   }
   const est=guide||sealedSignal(model,key,referenceUnit(model,region,type,p.date,size,contents,0,0,p.name));
   assert(positive(est.eur),'Unvalued product '+p.ref);
   values['p|'+p.ref]=round(est.eur);
   memo.set(p.ref,est.eur);
  }
  visited.delete(p.ref);
  return memo.get(p.ref);
 }
 for(const p of products)price(p);
}
