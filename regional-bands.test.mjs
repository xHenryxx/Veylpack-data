// GPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {guides} from './comparables.mjs';
import {currency} from './sources.mjs';
import {classicIndex} from './training.mjs';
import {collectible,sealedGuide,koreanClassic,predict,territoryEstimate} from './valuation.mjs';

const model={year:2026,usd:1.1,jpy:170,beta:{base:0,'demand:12':1,'demand:7':-1},guides:guides()};
test('the eleven classic Korean lines cannot cross into Japan, Asian English or modern bonus issues',()=>{
 for(const s of ['LOB-K001','LON-KR000','AST-KR092','PGD-KR021','DCR-KR021'])assert(koreanClassic(s),s);
 for(const s of ['LOB-001','LOB-AE001','LOB-JP001','LOB-KRPR1','AST-EN092','AST-JP001',
  'MRD-KR001','CR01-AE001','DCR-KR001|limited','SYP1-KR004'])assert(!koreanClassic(s),s);
});
test('classic comparisons require two releases and exclude every withheld price from the fit',()=>{
 const prices={},levels={};
 for(let i=1;i<=30;i++){
  const code=(i<=15?'LOB-K':'AST-KR')+String(i).padStart(3,'0');
  prices['ocg|'+i+'|'+code+'|ultra rare']=[null,i%2?7:2];
  levels[i]=[i%2?12:7,3];
 }
 prices['ocg|1|LOB-KR001|ultra rare']=[null,1300];
 prices['ocg|1|LOB-K001|ultra rare|edition:1st']=[null,1400];
 prices['ocg|2|LOB-K002|ultra rare']=[null,7000];
 assert.deepEqual(classicIndex(model,prices,levels,k=>k.includes('|LOB-')), {});
 const classicKR=classicIndex(model,prices,levels,k=>k.includes('|LOB-K002|'));
 assert.equal(classicKR['ultra rare'][2],29);
 const rated=(code,profile,region='OCG')=>predict({...model,classicKR},region,1,'ultra rare','',2005,profile,code);
 assert(rated('DCR-KR020',[12,2])>rated('DCR-KR020',[7,2]));
 assert.equal(rated('DCR-JP020',[]),1);
 assert.equal(rated('DCR-KR020',[],'TCG'),1);
 assert(rated('DCR-KR020',[])<10);
});
test('release priors vary with card and rarity without entering the exact-issue table',()=>{
 const apply=(code,g,prior)=>territoryEstimate(model,'OCG',123,g,[10,4],code,prior);
 const small=apply('MGP5-SC055','rare',.2),big=apply('MGP5-SC055','rare',2);
 assert.equal(small.method,'regional');
 assert(small.eur<big.eur);
 assert.equal(big.kind,'estimate');
 assert.equal(apply('MGP5-JP055','rare',.2),undefined);
 assert.equal(apply('MGP5-SC055','ghost rare',.2),undefined);
 assert.equal(collectible(model,'OCG','MGP5-SC055','rare'),undefined);
 const high=apply('ES02-AE042','prismatic secret rare',3);
 assert(high.eur>apply('ES02-AE042','super rare',3).eur);
 assert.equal(apply('ES02-AE042','super rare',3).source,'ae-series');
});
test('regional references use current ECB currencies and ignore missing or invalid optional inputs',()=>{
 const rates=currency('<r currency="USD" rate="1.1"/><r currency="JPY" rate="190"/><r currency="HKD" rate="9"/><r currency="CNY" rate="7"/><r currency="THB" rate="36"/><r currency="SGD" rate="0.05"/>');
 assert.deepEqual(rates,{USD:1.1,JPY:190,HKD:9,CNY:7,THB:36});
 const get=q=>({...model,guides:guides(q)});
 const card=(m,code,g)=>collectible(m,'OCG',code,g);
 const ps='prismatic secret rare';
 assert.equal(card(get({HKD:14}),'ES02-AE005',ps).eur*2,card(get({HKD:7}),'ES02-AE005',ps).eur);
 const pack=(fx,name)=>sealedGuide(get(fx),'OCG',name,'pack').eur;
 assert.equal(pack({CNY:12},'Mega Pack 02')*2,pack({CNY:6},'Mega Pack 02'));
 assert.equal(pack({THB:70},'Creation Pack 01')*2,pack({THB:35},'Creation Pack 01'));
 assert.equal(pack({THB:0},'Creation Pack 01'),pack({},'Creation Pack 01'));
 assert.equal(card(get({SGD:0}),'CR13-AES41',ps).eur,card(get({}),'CR13-AES41',ps).eur);
});
test('individual artwork, grade and packaging comparisons retain their own upper and lower bounds',()=>{
 const a=(key,g='prismatic secret rare')=>collectible(model,'OCG',key,g);
 assert(a('25PP-KRB37').eur>a('25PP-KRB36').eur*2);
 assert.equal(a('25PP-JP037').source,'foilpr');
 assert.equal(a('25PP-KRB37').source,'kr-series');
 assert(a('SYP1-KR106','quarter century secret rare').eur>a('SYP1-KR106','secret rare').eur);
 const get=(name,kind)=>sealedGuide(model,'OCG',name,kind);
 assert(get('Prismatic Trinity Box Limited Edition','bundle').eur>get('Prismatic Trinity Box','bundle').eur);
 assert(get('Secret Treasures Pack','box').eur>get('Secret Treasures Pack','pack').eur*12);
 assert(!get('Creation Pack 01 +1 Bonus Pack','pack'));
});

test('original, Chronicle, and imported Chinese treatments keep their regional and grade boundaries',()=>{
 const single=(code,g)=>collectible(model,'OCG',code,g);
 const tier=(code,g)=>territoryEstimate(model,'OCG',55,g,[7,3],code,.45);
 const secret='duel terminal secret parallel rare',ultra='duel terminal ultra parallel rare';
 assert.ok(single('DTC3-JP060',secret).eur>20*single('DTC3-JP060',ultra).eur);
 assert.ok(single('DTC3-JP060',secret).eur>2*single('DT08-JP042',secret).eur);
 assert.equal(single('DTC3-JP060',secret).kind,'estimate');
 assert.equal(single('DTC3-JP060','secret rare'),undefined);
 assert.equal(tier('DTC3-EN060',secret),undefined);
 assert.equal(tier('DTC3-JP060','secret rare'),undefined);
 assert.equal(tier('DTC3-JP060',secret).source,'dt-retail');
 assert.equal(tier('MGP3-SC127','prismatic secret rare').source,'sc-series');
 assert.equal(tier('MGP3-JP127','prismatic secret rare'),undefined);
 assert.ok(single('MGP5-SC092','prismatic secret rare').eur>single('MGP5-SC092','ghost rare').eur);
 assert.equal(tier('DOOD-AEC05','common').source,'ae-series');
 assert.equal(tier('DOOD-AE005','common'),undefined);
 assert.equal(tier('DOOD-AEC123','common'),undefined);
 assert.equal(tier('BN01-AE095','common').source,'ae-series');
 assert.equal(tier('26BZ-SC205','common').source,'sc-series');
});

test('book and figure inserts, deck commons and SC treatments use the right comparison',()=>{
 const single=(code,g)=>collectible(model,'OCG',code,g);
 const tier=(code,g)=>territoryEstimate(model,'OCG',55,g,[7,3],code,.45);
 assert(single('DT12-JPB01','duel terminal ultra parallel rare').eur>7);
 assert.equal(tier('DT12-JPB01','duel terminal ultra parallel rare'),undefined);
 assert.ok(single('MFC1-JP001','duel terminal normal parallel rare').eur>5);
 assert.equal(single('MFC1-JP001','common'),undefined);
 assert(single('NE02-SC044','Secret red').eur>3);
 assert.equal(single('NE02-JP044','Secret red'),undefined);
 assert(single('WT01-SCS02','quarter century secret rare').eur>30);
 assert(single('TT02-JPA28','common').eur<1);
 assert.equal(tier('TT02-JPA29','common').source,'regular-jp');
 assert.equal(tier('TT02-JPC29','common'),undefined);
 assert.equal(tier('TT02-JPA29','ultra rare'),undefined);
});
