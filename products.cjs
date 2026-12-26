// Derived from Veylpack's YGOJSON reader. GPL-3.0-only
const labels={common:'Common',shortprint:'Short Print',rare:'Rare',super:'Super',ultra:'Ultra',secret:'Secret',ultimate:'Ultimate',ghost:'Ghost',collectors:'Collector’s',gold:'Gold',premiumgold:'Premium Gold',goldghost:'Ghost/Gold',goldsecret:'Gold Secret',platinum:'Platinum',platinumsecret:'Platinum Secret',starlight:'Starlight',prismaticsecret:'Prismatic Secret','25thsecret':'Quarter Century Secret','10000secret':'10000 Secret','20thsecret':'20th Secret',ultrasecret:'Ultra Secret',extrasecret:'Extra Secret',pharaohs:'Pharaoh’s',millenium:'Millennium',milleniumgold:'Millennium Gold',milleniumultra:'Millennium Ultra',milleniumsecret:'Millennium Secret',starfoil:'Starfoil',shatterfoil:'Shatterfoil',mosaic:'Mosaic',commonparallel:'Normal Parallel',superparallel:'Super Parallel',ultraparallel:'Ultra Parallel',secretparallel:'Secret Parallel',rareparallel:'Rare Parallel',ghostparallel:'Ghost Parallel',extrasecretparallel:'Extra Secret Parallel',dtpc:'Duel Terminal Normal Parallel',dtrpr:'Duel Terminal Rare Parallel',dtupr:'Duel Terminal Ultra Parallel',dtspr:'Duel Terminal Super Parallel',dtscpr:'Duel Terminal Secret Parallel',dtpsp:'Duel Terminal Parallel Short Print',kccommon:'Kaiba Corporation Common',kcultra:'Kaiba Corporation Ultra',kcrare:'Kaiba Corporation'};
function compile(data,live=false,pricing=false){
 const files=require('fflate').unzipSync(data,{filter:f=>(/^(cards|sets)\.json$/.test(f.name)||live&&/^(distributions|sealedProducts)\.json$/.test(f.name))&&f.originalSize<260000000});
 const read=k=>JSON.parse(Buffer.from(files[k+'.json']).toString());
 const cards=new Map(read('cards').map(c=>[c.id,[c.externalIDs?.ygoprodeck?.id||Number(c.passwords?.[0]),c.masterDuel?.rarity,c.externalIDs?.dbID,c.text?.en?.name,
    new Map((c.images||[]).map(i=>[i.id,Number(i.card?.match(/\/(\d+)\.jpg$/)?.[1])||null]))]]));
 const result=[];
 for(const x of read('sets')){
  for(const [format,locales] of [['TCG',['en','na','eu','oc','it','fr','de','sp','pt','fc']],['OCG',['jp','ae','kr','sc','tc']],['MD',['md']]]){
   const parts=x.contents.filter(c=>c.formats.includes(format==='MD'?'masterduel':format.toLowerCase()));
   const region=locales.find(l=>parts.some(c=>c.cards.length&&(l==='md'||c.locales?.includes(l))));
   if(!region||!x.name.en)continue;
   function printList(locale){
    const loc=x.locales?.[locale]||{},prints=[];
    for(const c of parts.filter(c=>locale==='md'||c.locales?.includes(locale))){
     for(const p of c.cards){
      const [id,md,dbID,english,art]= cards.get(p.card)||[];
      let r=labels[p.rarity];
      if(r&&!['Common','Short Print','Rare'].includes(r))r+=' Rare';
      if(!r&&/^(rare|ultra|secret)-[a-z]+$/.test(p.rarity))r=labels[p.rarity.split('-')[0]]+' '+p.rarity.split('-')[1]+' Rare';
      if(format==='MD')r=md?'MD '+md.toUpperCase():null;
      prints.push([id,r,p.suffix?(loc.prefix||'')+p.suffix:'',p.image||'',dbID,english,art?.get(p.image),...(p.qty>1||p.replica?[p.qty||1,...(p.replica?['replica']:[])]:[])]);
     }
    }
    return prints;
   }
   const loc=x.locales?.[region]||{},prints=printList(region);
   const cover=loc.image||parts.find(p=>region==='md'||p.locales?.includes(region))?.image;
   // Some English reprints have no dated English row. Keep the actual
   // alternate TCG territory alongside its date, never mix an OCG date in.
   const dated=locales.filter(l=>parts.some(c=>c.locales?.includes(l))&&x.locales?.[l]?.date)
     .sort((a,b)=>x.locales[a].date.localeCompare(x.locales[b].date));
   const dateRegion=!loc.date&&!x.date&&format==='TCG'?dated[0]:undefined;
   const date=loc.date||x.date||x.locales?.[dateRegion]?.date;
   const anniversary=format==='TCG'&&date==='2023-04-20'&&
     ['Dark Crisis','Legend of Blue Eyes White Dragon','Metal Raiders',"Pharaoh's Servant",'Spell Ruler','Invasion of Chaos'].includes(x.name.en);
   const name=anniversary?x.name.en+' (25th Anniversary Edition)':x.name.en;
   const set={format,cover,name,date,dateRegion,pid:loc.externalIDs?.dbIDs?.[0],region,prints};
   // A price-only alternative checklist. It does not create a second
   // product or change the language supplied to the simulator.
   if(pricing&&format==='OCG'&&/-KR?$/.test(x.locales?.kr?.prefix||''))
     set.kr=region==='kr'?prints:printList('kr');
   if(live){
    const rows=parts.filter(c=>region==='md'||c.locales?.includes(region));
    Object.assign(set,{providerId:x.id,names:x.name,distribution:rows.length===1?(rows[0].distribution||rows[0].distrobution):null,
     date:date||rows.flatMap(c=>c.locales||[]).map(l=>x.locales?.[l]?.date).filter(Boolean).sort()[0]});
   }
   result.push(set);
  }
 }
 if(result.length<2000)throw Error('Incomplete source');
 if(live)return {sets:result,distributions:read('distributions'),sealed:read('sealedProducts')};
 return result;
}
const archive='https://github.com/iconmaster5326/YGOJSON/releases/download/v1/aggregate.zip';
const mdm='https://www.masterduelmeta.com/api/v1/';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const ref=(m,id)=>m+':ygo:'+id;
function grade(k){
 const r=labels[k];
 if(!r)return null;
 return ['Common','Short Print','Rare'].includes(r)?r:r+' Rare';
}
function providerRows(raw,withRegion=false){
 const {sets,distributions,sealed}=compile(raw,true,withRegion);
 const dist=new Map(distributions.map(d=>[d.id,{...d,slots:d.slots.map(s=>({...s,rarity:s.rarity?.map(t=>({...t,rarities:t.rarities?.map(grade)}))}))}]));
 const inputs=[],markets=new Map();
 for(const x of sets){
  const m=x.format;
  if(!markets.has(x.providerId))markets.set(x.providerId,new Set());
  markets.get(x.providerId).add(m);
  const rows=x.prints.map(([id,g,k,,,name,artId,q])=>[name,g,q||1,k,{id,artId}]);
  inputs.push({ref:ref(m,x.providerId),market:m,...(withRegion?{region:x.region,...(x.kr?.length?{kr:x.kr}:{})}:{}),name:x.name,names:x.names,date:x.date,cover:x.cover,
   distribution:x.distribution==='preconstructed'?x.distribution:dist.get(x.distribution),rows,source:archive,provider:'YGOJSON'});
 }
 for(const s of sealed){
  if(s.boxOf?.length||!s.name?.en)continue;
  for(const [m,region] of [['TCG','en'],['OCG','jp']]){
   const packs=s.contents?.find(c=>c.locales?.includes(region))?.packs,loc=s.locales?.[region];
   if(!packs?.length||packs.some(p=>!markets.get(p.set)?.has(m)||p.card))continue;
   inputs.push({ref:ref(m,s.id),market:m,name:s.name.en,names:s.name,cover:loc?.image,date:loc?.date||s.date,rows:[],
    source:archive,provider:'YGOJSON',components:packs.map(p=>({ref:ref(m,p.set),count:p.qty||1}))});
  }
 }
 return inputs;
}

module.exports=providerRows;
