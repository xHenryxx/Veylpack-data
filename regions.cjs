'use strict';
// A suffix is evidence only inside that locale's own checklist for the same card and rarity.
module.exports=function localizations(buffer,withNames=false){
 const files=require('fflate').unzipSync(buffer,{filter:f=>/^(cards|sets)\.json$/.test(f.name)&&f.originalSize<260000000});
 const read=k=>JSON.parse(Buffer.from(files[k+'.json']));
 const codes={},ids=new Map(),langs=['it','fr','de','pt'];
 for(const c of read('cards')){
  const id=c.externalIDs?.ygoprodeck?.id||Number(c.passwords?.[0]);
  if(!Number.isSafeInteger(id)||id<=0)continue;
  ids.set(c.id,id);
  if(!withNames)continue;
  const labels={};
  for(const l of langs){
   const t=c.text?.[l];
   if(t?.name&&t.official!==false)labels[l]={name:t.name,...(t.effect?{desc:t.effect}:{})};
  }
  if(Object.keys(labels).length)codes['text:'+id]=labels;
 }
 for(const s of read('sets')){
  const links=new Map();
  for(const list of s.contents){
   if(!list.formats?.includes('tcg'))continue;
   for(const locale of list.locales||[]){
    const loc=s.locales?.[locale],l=loc?.language;
    if(!loc?.prefix||!['en',...langs].includes(l))continue;
    for(const c of list.cards){
     const id=ids.get(c.card);
     if(!id||!c.suffix||!c.rarity)continue;
     const ref=[c.card,c.rarity,c.suffix,c.image||''].join('|');
     if(!links.has(ref))links.set(ref,{id,en:new Set(),local:{}});
     const m=links.get(ref),code=loc.prefix+c.suffix;
     if(!/^[A-Z0-9]+-[A-Z0-9]+$/i.test(code))continue;
     if(l==='en')m.en.add(code);
     else m.local[l]=l in m.local&&m.local[l]!==code?null:code;
    }
   }
  }
  for(const {id,en,local} of links.values())for(const code of en){
   if(!Object.keys(local).length)continue;
   const key='code:'+id+'|'+code,d=codes[key]??={};
   for(const [lang,v] of Object.entries(local))d[lang]=lang in d&&d[lang]!==v?null:v;
  }
 }
 return codes;
};
