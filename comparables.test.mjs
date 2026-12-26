import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guides} from './comparables.mjs';
import {collectible,sealedGuide,unitId,printId} from './valuation.mjs';
import {economy} from './training.mjs';

const model={guides:guides(),usd:1.2,jpy:180};
const jp=(code,g,score)=>collectible(model,'OCG',code,g,'','',[score]);
test('every comparison is a documented range in one specified currency',()=>{
 const doc=readFileSync(new URL('./EVIDENCE.md',import.meta.url),'utf8');
 for(const [k,[a,b,c,src]] of Object.entries({...model.guides.items,...model.guides.unit})){
  assert(Number.isFinite(a)&&Number.isFinite(b)&&a>0&&a<=b,k);
  assert(['JPY','USD','EUR'].includes(c),k);
  assert(doc.split('## ').some(s=>s.split('\n')[0].endsWith('('+src+')')&&s.includes('](https://')),src);
 }
 assert.equal(model.guides.asOf,'2026-12-26');
 assert(Object.keys(model.guides.items).length>=207);
 assert(Object.keys(model.guides.unit).length>=44);
});
test('regional sale scenarios keep grade, local code, and live won conversion',()=>{
 const qc='Quarter Century Secret Rare';
 const cn=jp('BB01-SC001',qc);
 assert(cn.eur>jp('BB01-SC001',"Collector's Rare").eur);
 assert.equal(cn.kind,'estimate');
 assert(!jp('BB01-SC001','Super Rare'));
 assert(!jp('BB01-JP001',qc));
 assert(!jp('MVP1-KRQV5',qc));
 const compare=KRW=>collectible({...model,guides:guides({KRW})},'OCG','MVP1-KRQV7',qc).eur;
 assert.equal(compare(2000)*2,compare(1000));
 assert.equal(compare(0),compare(1427.52));
 assert(jp('ES02-AE043','Ultimate Rare').eur*5<jp('ES02-AE043','Prismatic Secret Rare').eur);
 assert(!jp('ES01-AE047','Ultra Rare'));
 assert(jp('ES01-AE047',qc).eur>jp('ES01-AE017',qc).eur);
});
test('trophy grades and markets stay disjoint, including regional reprints',()=>{
 const v=jp('g3-11','Secret Rare'),r=jp('G3-11','Rare');
 assert.equal(v.kind,'estimate');
 assert.equal(v.source,'g3');
 assert(v.eur>r.eur*3&&r.eur>1000);
 assert.equal(v.eur,Math.sqrt(3100000*6600000)/model.jpy);
 assert(!jp('G3-11','Super Rare'));
 for(const reg of ['MD','TCG'])assert(!collectible(model,reg,'G3-11','Rare'));
 const award=code=>collectible(model,'TCG',code,'Ultra Rare');
 assert(award('2012-EN001').eur>award('2012-EN002').eur);
 assert(!award('2012-EN003'));
 assert(!award('2021-EN001'));
 assert(!jp('2012-EN001','Ultra Rare'));
 assert(!sealedGuide(model,'TCG','Spell of Mask','box'));
 assert(!sealedGuide(model,'OCG','Spell of Mask (Korean)','pack'));
 assert(sealedGuide(model,'OCG','Spell of Mask','box').eur>sealedGuide(model,'OCG','Spell of Mask','pack').eur*20);
});
test('parallel peers respond to interest, never to an unrelated print',()=>{
 const rar='Normal Parallel Rare';
 assert(jp('PC2-010',rar,5).eur<jp('PC2-010',rar,10).eur);
 assert.equal(jp('PC1-005',rar,5).eur,jp('PC1-005',rar,10).eur);
 assert.equal(jp('PC2-010','Common').source,'round');assert(!jp('PC20-010',rar));
});
test('new observations displace both the card and the unit comparison',()=>{
 const cards=[{id:12,name:'Example'},{id:13,name:'Peer',card_sets:[{set_name:'Peer Pack',set_rarity:'Rare',set_code:'T-01'}]}];
 const product={market:'OCG',name:'Spell of Mask',date:'2001',ref:'x',rows:[['Example','Rare',1,'G3-11',{id:12}]]};
 const c=printId('OCG',12,'G3-11','Rare'),p=unitId('OCG',product.name,'pack');
 const evaluate=(prices,units)=>economy(cards,[product],{prices:{'13|T-01|rare':[1,null],...prices},units,hints:{},refs:{}},[],{USD:1.2,JPY:180},2026);
 const a=evaluate({},{}),b=evaluate({[c]:[null,6251]},{[p]:83});
 assert(Math.abs(a.valuation['e|'+c]-jp('G3-11','Rare').eur)<.01);
 assert(Math.abs(a.valuation['p|x']-sealedGuide(model,'OCG',product.name,'pack').eur)<.01);
 assert(!('e|'+c in b.valuation));assert(!('p|x' in b.valuation));
 assert.equal(b.valuation['i|OCG|12'][0],6251);
 assert.equal(b.units[p],83);
});
test('serial art, numbered reissue, local finishes and low-information priors are scoped',()=>{
 const gm='Grand Master Rare',pr='Prismatic Secret Rare';
 assert.equal(Object.values(model.guides.items).filter(a=>a[3]==='serial').length,46);
 for(const prefix of ['LOCH','LOCR','YAC1']){
  for(let i=1;i<=(prefix==='YAC1'?10:18);i++){
   const k=prefix+'-JP'+String(i).padStart(3,'0');
   assert(jp(k,gm).eur>jp(k,pr).eur);
   assert(!jp(k.replace('-JP','-AE'),gm));
  }
 }
 assert(jp('TTPR-JP001','20th Secret Rare').eur>jp('QCLP-JP001','Quarter Century Secret Rare').eur);
 assert(jp('25PP-JP011','Secret red Rare').eur>jp('25PP-KRB11','Secret red').eur);
 assert(!jp('25PP-SC011','Secret red Rare'));
 assert(!jp('25PP-KRA11',pr));
 assert(jp('25PP-KRA11','Secret red').eur>jp('25PP-KRA01','Secret red').eur);
 assert(jp('20CP-JPC02','20th Secret Rare').eur>jp('20CP-JPF09','20th Secret Rare').eur);
 assert(jp('POTE-JP042',pr,12).eur>jp('POTE-JP042',pr,7).eur);
 assert(jp('SET-JP015',pr,8));
 assert(!collectible(model,'OCG','SET-JP015',pr,'','',[8],true));
 assert(!jp('SET-SC015',pr));
 assert(!jp('SET-JP015','Secret Rare'));
 assert(sealedGuide(model,'OCG','Original Artwork Duel Set: Kaiba','bundle').eur>10);
});

test('newsstand loose inserts do not inherit reprint prizes or other collector series',()=>{
 const name='Exodius the Ultimate Forbidden Lord',code='WJMP-JP008';
 const magazine=jp(code,'Ultra Rare'),prize=collectible(model,'OCG',code,'Ultra Rare','Starter Deck 2018 (first print)',name);
 assert.equal(magazine.source,'newsstand');
 assert.equal(prize.source,'hidden');
 assert.ok(prize.eur>100*magazine.eur);
 assert.equal(jp('SJMP-JP006','Normal Parallel Rare').kind,'estimate');
 assert.ok(jp('SJMP-JP006','Normal Parallel Rare').eur<3);
 assert.equal(jp('SJMP-JP006','Secret Rare'),undefined);
 assert.equal(collectible(model,'TCG',code,'Ultra Rare'),undefined);
 assert.equal(jp('SOD-JP019','Ultimate Rare'),undefined);
 assert.equal(jp('SOD-JP019','Rare').source,'regular-jp');
});
test('retail scenario inputs follow FX, preserve actual finish and remain estimates',()=>{
 const val=(AUD=2)=>collectible({...model,guides:guides({AUD})},'OCG','ESP2-KR061','Secret Rare');
 assert.equal(val().kind,'estimate');
 assert.equal(val(1).eur,2*val(2).eur);
 assert.equal(val(0).eur,val(1.6412).eur);
 assert.equal(jp('SP19-KR023','Secret Rare'),undefined);
 assert.equal(jp('SP19-KR023','Extra Secret Rare').source,'special-kr');
 assert.ok(jp('LART-KR019','Ultra Rare').eur<jp('LART-KR019','Secret Rare').eur);
 assert.ok(jp('QCCU-JP002','Ultimate Rare').eur<jp('QCCU-JP002','Quarter Century Secret Rare').eur);
 assert.equal(jp('EV11-KR007','Secret Rare').kind,'estimate');
});
