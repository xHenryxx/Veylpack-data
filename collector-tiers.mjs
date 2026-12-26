// GPL-3.0-only. Dated comparison scenarios. See EVIDENCE.md.
// Scope every range by country and finish. Identical numbers are shared by
// the serial, non-serial and base treatments in several of these releases.
export function collectors({jp,loose,sealed}){
 const gm='Grand Master Rare',pr='Prismatic Secret Rare',qc='Quarter Century Secret Rare',tw='20th Secret Rare';
 // Thousand JPY per card. No premium for the first, last or special numbers.
 const serials=(prefix,values)=>values.forEach(([low,high],i)=>{
  jp(prefix+'-JP'+String(i+1).padStart(3,'0'),gm,'serial',low*1000,high*1000);
 });
 serials('LOCH',[
  [1500,2450],[390,680],[2200,4050],[330,515],[345,570],[285,500],
  [595,980],[92,185],[68,145],[240,395],[90,175],[780,1480],
  [130,290],[105,225],[98,185],[120,300],[86,175],[310,585]
 ]);
 serials('LOCR',[
  [2250,4100],[485,1110],[240,575],[490,920],[480,925],[86,172],
  [285,525],[310,575],[95,210],[230,405],[225,425],[100,205],
  [175,340],[185,345],[175,340],[130,270],[75,165],[85,160]
 ]);
 serials('YAC1',[
  [335,680],[165,310],[475,855],[920,1790],[130,315],
  [125,275],[185,340],[135,245],[750,1310],[430,855]
 ]);
 jp('TTPR-JP001',tw,'kana',550000,1250000);
 jp('QCLP-JP001',qc,'kana',68000,148000);

 for(const region of ['Japan','China','Asia']){
  const japan=region==='Japan';
  const name='Yu-Gi-Oh! Championship Series '+region+' 2025 — Token (Round '+(japan?6:5)+')';
  loose(name,'Token','Super Parallel Rare','round',japan?4500:2150,japan?8400:7600);
 }
 jp('25YJ-JPTKN','Super Parallel Rare','round',4500,8400);
 jp('2021-JPJ01','Super Rare','round',850,2100);
 jp('2022-KR001','Super Rare','round',430,1950);
 jp('YO05-JP001','Ultra Rare','round',290,785);
 for(const prefix of ['PC1','PC2','PC3','PC4','PC5','PC6','PC7','PC8','PC09']){
  jp(prefix+'-*','Common','round',prefix==='PC1'?310:125,prefix==='PC1'?1350:740);
 }
 // Wide dealer/retail scenarios, not a quotation table. A shared
 // collector number in a different country or finish is a different issue.
 const tier=(g,source,lo,hi,pattern)=>{
  for(const entry of pattern.split(' ')){
   const [set,nos]=entry.split(':');
   for(const no of nos.split(','))jp(set+'-JP'+no.padStart(3,'0'),g,source,lo,hi);
  }
 };
 tier(tw,'foil20',280,1700,'20TH:BS1,BS2,BS3,BS4,BS5,BS6');
 tier(tw,'foil20',650,3200,'20TH:C05,C07,C14,C15,C16,C17,C18,C19');
 jp('LGB1-JP*',tw,'foil20',650,3200);
 jp('20CP-JP*',tw,'foil20',1700,5100);
 tier(tw,'foil20',3000,8200,'20CP:F03,F04,F08,F09,S07,S10,T01,T02,T04,T08,T09 20TH:C02,C09 CHIM:34,35,36,37,39,45,47 CYHO:15,33,46 DANE:47,50 ETCO:8,42,54 IGAS:44,67 LGB1:21 RIRA:29,38 SAST:20,48,67 SOFU:28,37,47,61');
 tier(tw,'foil20',6400,15400,'19PP:6 20CP:F02,F05,F06,S06,S08,T07 20TH:C12 CYHO:34 DANE:31,38,45 ETCO:36,41,46,71 IGAS:42,48 RIRA:48 SAST:36,37,60');
 tier(tw,'foil20',10900,24600,'20CP:F01,S02,S05,S09,T03,T05,T06 20TH:C01,C23 CHIM:14 CYHO:29 LGB1:1 RIRA:44 SOFU:36,42,44,78');
 tier(tw,'foil20',19500,46500,'20CP:S03,T10 20TH:C03,C04,C82,C99 DANE:25 ETCO:26,45 RIRA:28 SAST:55');
 tier(tw,'foil20',37500,105000,'20TH:C00 DANE:35 ETCO:55 SAST:56');
 tier(tw,'foil20',68000,136000,'20CP:C02 CHIM:49 IGAS:20 RIRA:46');
 jp('*-JP*',tw,'foil20',880,4800);
 tier(qc,'foil25',3800,11500,'AC04:0 AGOV:6,46 CF01:S02 DBVS:16,36 DUNE:38,S01 LEDE:29 PHNI:0 QCAC:8,11,12,50 QCCP:10,108,190,199 QCCU:28,188,200 QCDB:9 RC04:5,35 ROTA:79 SUDA:8 TDPP:18');
 tier(qc,'foil25',8000,20500,'AGOV:0 CF01:S04 DBCB:15 DUNE:0 LEDE:0 QCCP:200 QCCU:1 QCDB:8 RC04:9,76 SUDA:49 TD01:1');
 tier(qc,'foil25',15000,38000,'ALIN:0,4 DP29:11 INFO:0 ROTA:0 SD47:P03,P06 SUDA:0 TD02:1');
 tier(qc,'foil25',39000,76000,'QCCP:1 WPP4:66');
 tier(qc,'foil25',18500,118000,'QCCU:2');
 tier(qc,'foil25',23500,45200,'SD47:P01');
 tier(pr,'foilpr',3800,11500,'26EP:2 BETB:12,44,68 BLZD:24,S06 BPRO:44,S02 CORI:1,61 DBGV:16,22 DBJH:2,35 DIFO:46 LOCH:2,7,28,46 LOSP:1,10,11,20 LPST:7,11 POTE:14,S01 PREV:18 RV01:28 SD48:P07 SLF1:39,43,79,80 STSP:10 TTP1:25,42 UT01:7 WPP6:35 YAC1:3,4,9');
 tier(pr,'foilpr',8000,20500,'BLZD:50,77 BPRO:24,67 CH01:19 CORI:29,S13 DAMA:S01 DOOD:S06 DUAD:69 LOCH:12,47 LOCR:2 LPST:2,9,17 PAC1:16 POTE:42 PREV:19 ROTD:S01 SD48:P05 TTP1:1,3 ULSP:1 UT01:8');
 tier(pr,'foilpr',15000,38000,'26LP:1 AC02:0 BETB:27,28 BPRO:41 CORI:22 LIOV:33 LOCH:1 LPG1:56 PHRA:S01 PREV:20');
 tier(pr,'foilpr',29000,64000,'BACH:S01 BETB:36 DUAD:49 LOCR:1 LPST:3 PREV:21');
 tier(pr,'foilpr',39000,80000,'CORI:27');
 tier(pr,'foilpr',24500,45800,'CORI:28');
 tier(pr,'foilpr',50000,88000,'LOCH:3');
 jp('*-JP*',pr,'foilpr',240,4500);
 for(const set of ['23PP','24PP','25PP']){
  jp(set+'-JP*','Secret red','colour',250,1780);
  jp(set+'-KR*','Secret red','colour',60,280);
 }
 jp('25PP-JP011','Secret red','colour',680,1600);
 for(const code of ['25PP-KRA11','25PP-KRA19'])jp(code,'Secret red','colour',450,1100);
 for(const set of ['23TP','24TP','25TP','26TP'])jp(set+'-JP*','Secret blue','colour',260,1900);
 jp('SUB1-JP*','Secret blue','colour',90,650);
 const ult='Ultimate Rare';
 for(const [code,lo,hi] of [
  ['SDX-001',32000,158000],['SDX-JP002',1000,4000],['SM-00',8000,24000],
  ['BC-34',4000,18000],['307-010',9000,40000],['307-057',5000,30000],
  ['303-054',4000,18000],['303-051',8000,28000]
 ])jp(code,ult,'relief',lo,hi);
 for(const code of ['308-034','301-052','305-019','304-051','309-007'])jp(code,ult,'relief',1200,8200);
 for(const code of ['301-051','302-051','302-052','306-025'])jp(code,ult,'relief',8200,24500);
 for(const [person,card] of [['Kaiba','Blue-Eyes White Dragon'],['Yugi','Dark Magician'],['Joey','Red-Eyes Black Dragon']]){
  const set='Original Artwork Duel Set: '+person;
  for(const kind of ['Monochrome','Color']){
   loose(set,card+' (Manga-Style '+kind+' Version)',ult,'monochrome',1200,4000);
  }
  sealed(set,'bundle','monochrome',4400,8500);
 }
}
