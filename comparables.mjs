// GPL-3.0-only. Editorial comparison ranges for scarce awards and collectibles.
// The endpoints are rounded scenarios in the given currency, not bid / ask,
// confidence intervals or executable quotes. See EVIDENCE.md for each group.
import {label,grade,unitId} from './valuation.mjs';
import {collectors} from './collector-tiers.mjs';
import {regionalBands} from './regional-bands.mjs';
import {reviewedIssues} from './reviewed-issues.mjs';
import {reviewedSeals} from './vintage-sealed.mjs';
import {terminalGuides} from './terminal-guides.mjs';
export function guides(fx={}){
 const items={},unit={},asOf='2026-12-26';
 const add=(db,key,source,currency,lo,hi)=>{
  if(db[key]||!Number.isFinite(lo)||!Number.isFinite(hi)||lo<=0||hi<lo)throw Error('Invalid comparison '+key);
  db[key]=[lo,hi,currency,source];
 };
 const numbered=(country,code,g,ref,currency,lo,hi)=>add(items,country+'|'+code+'|'+grade(g),ref,currency,lo,hi);
 const jp=(key,g,ref,a,b)=>numbered('OCG',key,g,ref,'JPY',a,b);
 const us=(key,g,ref,a,b)=>numbered('TCG',key,g,ref,'USD',a,b);
 const loose=(set,name,g,ref,a,b)=>add(items,'OCG|'+label(set)+'|'+label(name)+'|'+grade(g),ref,'JPY',a,b);
 const sealed=(set,type,ref,a,b)=>add(unit,unitId('OCG',set,type),ref,'JPY',a,b);
 const ur='Ultra Rare',sr='Super Rare',sc='Secret Rare',es='Extra Secret Rare',pr='Prismatic Secret Rare',qc='Quarter Century Secret Rare';

 // One confirmation of a historical sale cannot establish a live
 // market. The presentation card and its peer retain an estimate flag.
 us('TYL-EN001',ur,'tyler',311211,311211);
 numbered('OCG','DKPN-JP001',ur,'gift','USD',50000,311211);
 us('25YC-ENP04','Rare','day-two',28,30);
 numbered('TCG','EEN-EN034','Ultimate Rare','tempest','EUR',109,158);
 const npr='Normal Parallel Rare';
 // Outer quartile scenarios from the same third series. The checklist
 // deliberately leaves the identities of 008 and 010 unresolved.
 for(const i of [1,3,8,10])numbered('TCG','MF03-EN'+String(i).padStart(3,'0'),npr,'mattel','EUR',142,501);
 numbered('TCG','MF03-EN009',npr,'mattel','EUR',300,750);
 us('MF03-EN004',npr,'mattel',310,430);

 // 2018 first-print hidden inserts use an issue key even when Konami
 // reused the 1999–2017 number. This limits the premium to this product.
 const first='Starter Deck 2018 (first print)';
 sealed(first,'deck','first-print',2444,3999);
 for(const [name,g,lo,hi] of [
  ['Kanan the Swordmistress',ur,2000000,3900000],
  ['Perfectly Ultimate Great Moth',sc,220000,500000],
  ['Insect Armor with Laser Cannon',ur,32000,80000],
  ['Seiyaryu',sc,200000,620000],
  ['Crush Card Virus',ur,108000,200000],
  ["Harpie's Feather Duster",ur,60000,150000],
  ['Sengenjin',ur,550000,1200000],
  ['Blue-Eyes White Dragon',sc,2800000,6600000],
  ['Dark Magician',ur,400000,800000]
 ])loose(first,name,g,'hidden',lo,hi);
 for(const [code,g,lo,hi] of [
  ['SCB1-JPP01',ur,12300,37000],
  ['G3-01',sc,62000,120000],['VJ-01',ur,50000,69800],['G3-11',sc,4000000,6600000],
  ['S2-01',ur,35000,53333],['S2-02',ur,23000,55000],['S2-03',ur,28000,70000],
  ['S2-04',ur,22000,65000],['S2-05',ur,24000,35000],
  ['VJC-JP011',ur,25000,45000],['WC07-JP003',ur,20000,58000],
  ['VJMP-JP023',ur,25000,70000],['WJMP-JP008',ur,20000,50000],['GX04-JPB01',ur,15000,48000],
  ['2015-JPP01','Millennium Rare',12000,40000],['2015-JPP02','Millennium Rare',9000,30000],
  ['2017-JPP01','Ghost Rare',320000,800000],['2017-JPP02',sc,42000,150000],['2017-JPP03',ur,15000,50000]
 ])add(items,'OCG|'+label(first)+'|'+code+'|'+grade(g),'hidden','JPY',lo,hi);

 const early='Yu-Gi-Oh! Duel Monsters II: Dark Duel Stories promotional cards';
 for(const [name,lo,hi] of [
  ['Insect Armor with Laser Cannon',1000,2980],['Cyber Shield',580,1300],['Salamandra',680,1500],
  ['Shine Palace',500,1600],["Harpie's Feather Duster",2400,9200],['Kunai with Chain',780,2200],
  ['Crush Card Virus',7980,20000],['Acid Trap Hole',550,1400]
 ])loose(early,name,ur,'dm2',lo,hi);
 const memory='Yu-Gi-Oh! True Duel Monsters: Sealed Memories promotional cards';
 loose(memory,"Harpie's Pet Dragon",ur,'memory',1700,6980);
 loose(memory,'Zoa',ur,'memory',500,2000);
 loose(memory,'Metalzoa',sc,'memory',9200,20000);
 loose(memory,'Red-Eyes Black Metal Dragon',sc,'memory',9000,19000);
 loose(memory,'Metalmorph',ur,'memory',800,1980);
 const starter='EX Starter Box';
 sealed(starter,'deck','starter-ex',34000,45900);
 for(const [name,g,lo,hi] of [
  ['Blue-Eyes White Dragon',ur,2980,6600],['Dark Magician',ur,1980,3980],
  ['Winged Dragon, Guardian of the Fortress 1',sr,180,550],['Judge Man',sr,180,550],
  ['Lord of D.',sc,380,980],['The Flute of Summoning Dragon',sc,280,980]
 ])loose(starter,name,g,'starter-ex',lo,hi);
 jp('SCB1-JPP01',ur,'handout',7980,12400);
 jp('GBI-B01',ur,'handout',100,320);
 jp('YGOPR-JP001',ur,'horakhty',390000,848000);
 // The local WCS list calls this Common. A Super Rare with the same
 // serial is a proxy only, never a direct sale for a Common.
 for(const g of ['Common',sr])jp('WCS-AE403',g,'handout',9600,24800);
 jp('2021-JPA01',sr,'handout',1200,2400);
 jp('2023-JP001','Common','handout',120,350);
 jp('2023-JP001',sr,'handout',800,2980);
 jp('SSC1-JP001',npr,'collab',2080,3180);
 jp('NSC1-JP001',npr,'collab',1480,3980);
 jp('DEC1-JP001',npr,'collab',1380,2450);
 jp('EFC1-JP001',npr,'collab',980,1980);
 jp('EFC1-JPTKN',npr,'collab',260,550);
 jp('MSC1-JP001','Common','collab',100,350);
 jp('MSC1-JP001','Millennium Rare','collab',400,1200);
 jp('MSC1-JP002','Common','collab',180,600);
 jp('MSC1-JP002','Millennium Rare','collab',800,2600);
 jp('PPC1-JP001','Common','collab',420,760);
 jp('PPC1-JP001',npr,'collab',1480,2580);
 jp('PPC1-JP002','Common','collab',620,1450);
 jp('PPC1-JP002',npr,'collab',2700,3980);
 for(const [set,name,g,lo,hi] of [
  ['GU collaboration — Kuriboh','Kuriboh',npr,490,880],
  ['GU 25th Anniversary Sweats Box — Blue-Eyes Toon Dragon','Blue-Eyes Toon Dragon',sc,3500,8980],
  ['Crocs collaboration card','Crocodile',npr,6000,14900],
  ['Nike Air Max 95 QS YGO — Trap of the Poisonous Scorpion (JP)','Trap of the Poisonous Scorpion',sc,60000,128000]
 ])loose(set,name,g,'collab',lo,hi);
 jp('GUC1-JP001',sc,'collab',3500,8980);
 jp('NKC1-JP001',sc,'collab',60000,128000);

 // A published pre-release MSRP and an ungraded product range.
 // Use the range only on the matching TCG bundle, never a case or booster.
 // Precious metal / numbered display pieces. Only the publisher's original
 // per-card MSRP remains applicable if the ordinary sealed quote vanishes.
 for(const [name,usd] of [
  ['Masterpiece Series: Platinum Blue-Eyes White Dragon',1000],
  ['Masterpiece Series: Platinum Dark Magician',1300],
  ['Stainless Steel Card: Dark Magician Girl',149.99]
 ])add(unit,unitId('TCG',name,'bundle'),'msrp','USD',usd,usd);
 add(unit,unitId('TCG','Maze of Machines','pack'),'msrp','USD',4.49,4.49);
 add(unit,unitId('TCG','Samurai Assault','bundle'),'sealed-us','USD',65,110);

 // Historical sales, launch price and asking-price ranges for the exact
 // package, used only while a liquid market guide is missing.
 const kit=(name,type,a,b,currency='USD')=>add(unit,unitId('TCG',name,type),'kits',currency,a,b);
 kit("Yu-Gi-Oh! GX Ultimate Beginner's Pack",'bundle',3500,3720);
 kit('Light and Darkness Power Pack','bundle',275,375);
 kit('Duelist Pack Collection Tin 2007','bundle',74,119.99);
 kit('Duelist Pack Collection Tin 2008','bundle',99.98,124.86,'EUR');
 kit('Starter Deck 2006: Special Edition','deck',149.99,197.97);
 kit('Ultimate Edition 2','bundle',92,206.99);
 kit('Speed Duel Demo Deck 2020','deck',20,40);
 // The first HERO collection supplies the lower analogue. The upper
 // scenario is the lowest corroborated US dealer ask on the second.
 kit('Yu-Gi-Oh! Elemental Hero Collection 2','bundle',700*(fx.USD||1.0695),2800);
 sealed('Structure Deck: Deluxe Set','deck','kits-jp',50000,184000);
 sealed('Structure Deck: Deluxe Set Volume 2','deck','kits-jp',54800,55555);
 for(const name of ['Decisive Strike Cyber Dragon','Eldlich the Conqueror','Evil★Twin the Kaito Pair','Exosister','Rescue-ACE'])
  sealed('Tactical-Try Deck: '+name,'deck','kits-jp',name.startsWith('Evil')?690:1100,1100);
 sealed('Premium Pack 6 (retail, 2004)','pack','kits-jp',1499,2330);
 sealed('Premium Pack 11','pack','kits-jp',930,2000);
 sealed('Premium Pack 16','pack','kits-jp',1580,1580);

 // First-generation Asian-English releases predate the AE suffix.
 // Their collector numbers resemble the American numbers, but are
 // separate OCG inventory. Do not extend these masks to Korean reissues.
 for(const [name,lo,hi] of [
  ['Legend of Blue Eyes White Dragon',100,110],['Metal Raiders',32.5,119],['Spell Ruler',37,108],
  ["Pharaoh's Servant",79,250],['Ancient Sanctuary',60,90],['Invasion of Chaos',80,447],
  ...['Labyrinth of Nightmare','Legacy of Darkness','Pharaonic Guardian',"Magician's Force",'Dark Crisis'].map(n=>[n,33,119])
 ])add(unit,unitId('OCG',name,'pack')+'|edition:ae','ae-first','USD',lo,hi);
 const classic=(key,g,lo,hi,peer=false)=>numbered('OCG',key,g,peer?'ae-holo':'ae-first','USD',lo,hi);
 for(const [code,lo,hi] of [
  ['LOB-001',360,606],['LOB-005',102,158],['LOB-006',72,119],['LOB-070',196,300],
  ['LOB-118',60,94],['LOB-120',45,92],['LOB-121',45,92],['LOB-122',45,105],
  ['LOB-123',45,105],['LOB-124',90,150],['MRD-003',85,150],['MRD-018',64,158],
  ['MRD-060',34,64],['MRD-065',65,80]
 ])classic(code,ur,lo,hi);
 for(const [code,lo,hi] of [
  ['LOB-000',67,100],['LOB-125',80,105],['MRD-000',87,200],['MRD-143',57,80]
 ])classic(code,sc,lo,hi);
 for(const [prefix,list] of [
  ['LOB',[3,7,52,53,58,59,62,66,101,108]],
  ['MRD',[9,25,26,27,57,71,75,120,125,142]]
 ])for(const i of list){
  const pair=prefix==='LOB'&&({53:[39,50],58:[32,57],59:[25,44]})[i];
  classic(prefix+'-'+String(i).padStart(3,'0'),sr,...(pair||[15,50]),!pair);
 }
 for(const i of [126,127,128,129,130,138])classic('MRD-'+i,ur,32,104,true);

 // Keep KRW anchors in source currency and encode EUR in the existing
 // signed schema. A missing optional FX quote uses the reviewed ECB fix.
 const won=fx.KRW>500&&fx.KRW<4000?fx.KRW:1427.52;
 const kr=(key,g,a,b)=>numbered('OCG',key,g,'regional','EUR',a/won,b/won);
 const asian=(key,g,a,b)=>numbered('OCG',key,g,'regional','USD',a,b);
 kr('ESP2-KR067',sc,270000,410000);
 kr('MFC-KR000',sc,115000,185000);
 asian('CL01-SC004',pr,44,150);
 jp('308-057','Ultimate Rare','regional',7900,14400);
 jp('QCAC-JP019',qc,'regional',6900,39000);
 jp('QCAC-JP021',qc,'regional',9900,29800);
 // An ungraded set of five Ultimate pieces is not five QCSR heads.
 for(const n of [76,77,78,79,80]){
  asian('ES01-AE0'+n,'Ultimate Rare',18,61);
  if(n===76)asian('ES01-AE076',qc,145,330);
  else asian('ES01-AE0'+n,qc,40,90);
 }
 for(const [n,lo,hi] of [[3,20,45],[4,32,70],[6,10,24],[31,8,15],[32,36,82],
    [33,16,38],[34,12,30],[35,22,47],[36,25,54],[39,48,110],[63,4,11],
    [66,11,26],[67,16,37],[68,9,18],[69,14,25],[70,12,29]])
  asian('ES01-AE'+String(n).padStart(3,'0'),qc,lo,hi);
 for(const [n,lo,hi] of [[3,5,11],[32,13,31],[39,11,27],[66,6,14],[68,3,7],[69,3,8]])
  asian('ES01-AE'+String(n).padStart(3,'0'),'Ultimate Rare',lo,hi);
 kr('MVP1-KRQV7',qc,135000,213000);
 kr('SD6-KRSE1',sc,49000,128000);
 asian('BB01-SC001',qc,24,53);
 jp('BB01-SC001','Collector’s Rare','regional',780,1770);
 asian('ES02-AE043','Ultimate Rare',20,39);
 asian('ES02-AE043',pr,235,650);
 for(const [n,lo,hi] of [[10,14,26],[12,18,35],[14,14,31],[15,34,65],[17,9,20],[19,31,66],
  [42,37,71],[45,31,62],[47,50,104],[58,17,34]])asian('ES01-AE0'+n,qc,lo,hi);

 // The 2024 Tokyo Dome admission gifts and the limited Thank You Pack.
 jp('TD01-JP001',qc,'dome',14600,26000);
 jp('TD02-JP001',qc,'dome',21400,39500);
 us('TYP1-*','Common','thanks',4.5,10);
 us('TYP1-*',sr,'thanks',10,55);
 for(const n of [2,6,29])us('TYP1-EN'+String(n).padStart(3,'0'),sr,'thanks',32,65);

 // World championship awards. Restrict the family to the two numbered
 // prizes per year. Attendance gifts, handouts, replicas and reissues do
 // not share the winner's valuation.
 for(let y=2004;y<=2026;y++){
  if(y>=2020&&y<=2022)continue;
  const prefix=y<=2005?'WCS-EN'+y%10+'0':y<=2009?'WCPS-EN'+y%10+'0':y+'-EN00';
  const g=y<2015?ur:es;
  const [lo,hi]=y<=2009?[4700,14500]:y<=2011?[6000,15000]:y===2012?[10500,16500]:
    y===2013?[4700,8000]:y<=2016?[5700,14800]:[4300,11200];
  // The winners' circle and the group placing second to fourth are
  // separate cohorts. Use a smaller spread for old runner-up only events.
  const scarcity=y===2012||y>=2017?Math.sqrt(3):1.4;
  us(prefix+'1',g,'world',Math.round(lo*scarcity),Math.round(hi*scarcity));
  us(prefix+'2',g,'world',lo,hi);
 }
 for(const y of [2020,2021,2022])us(y+'-EN001',es,'kc',5200,17500);
 // The Pharaoh Tour winners' cards were issued separately from the SJC
 // cards and from their much more numerous common participation prizes.
 us('PT1-EN002',ur,'pharaoh',1750,3700);
 us('PT02-EN001',ur,'pharaoh',1600,5200);
 // Individual Championship Series prizes can differ by an
 // order of magnitude even in consecutive seasons. USD for raw Ultras.
 [[1250,3100],[1600,4200],[1000,2200],[3800,9000],[1600,4000],
  [2400,10500],[1100,4500],[5800,20000],[1600,7200],[3800,7600],
  [6700,13500],[1000,3500],[2150,5000],[2100,3900],[2200,5250]]
  .forEach(([lo,hi],i)=>us('YCSW-EN'+String(i+1).padStart(3,'0'),ur,'ycs',lo,hi));
 us('25YC-EN001',sr,'ycs',200,450);
 us('25YC-EN001',ur,'ycs',550,1150);
 us('26YC-EN001',sr,'ycs',600,1800);
 us('26YC-EN001',ur,'ycs',1150,3600);
 us('26YC-EN002',ur,'ycs',80,240);
 us('26YC-EN003',sr,'ycs',50,175);

 // Magazine, game and anniversary inserts. Some reuse English codes.
 jp('JMP-001',ur,'inserts',2000,4600);
 jp('CMC-JP001',ur,'inserts',650,1450);
 jp('CMC-JP002',ur,'inserts',220,560);
 jp('CMC-JP003',ur,'inserts',280,560);
 jp('CMC-JPB01',sc,'inserts',350,1200);
 jp('SDQC-JP001',qc,'inserts',2400,4650);
 jp('QCSS-JP001',qc,'inserts',1950,4800);

 // Asian English handouts, priced separately from original EN prizes.
 const ae=[
  ['WCS-AE503',2005,'Firewing Pegasus',150000,290000],
  ['WCPS-AE603',2006,'Seiyaryu',25000,65000],
  ['WCPS-AE703',2007,'Testament of the Arcane Lords',35000,86000],
  ['WCPS-AE803',2008,'Chimaera, the Master of Beasts',30000,74000],
  ['WCPS-AE903',2009,'Tyr, the Vanquishing Warlord',110000,220000],
  ['2010-AE003',2010,"Aggiba, the Malevolent Sh'nn S'yo",110000,280000],
  ['2011-AE003',2011,'Stardust Divinity',170000,350000]
 ];
 for(const [code,y,name,a,b] of ae){
  jp(code,sr,'ae',a,b);
  loose('Yu-Gi-Oh! World Championship '+y+' prize card — '+name+' (AE)',name,y===2005?sc:sr,'ae',a,b);
 }
 for(const [i,[a,b]] of [[1650000,7500000],[250000,900000],[150000,420000],[120000,380000],[350000,950000]].entries())
  jp('T3-0'+(i+1),ur,'asia',a,b);
 for(const code of ['T2-01','T2-02','T2-03'])jp(code,ur,'national',160000,850000);
 for(const name of ['Super War-Lion','Zera the Mant (Normal)','Black Luster Soldier',"Fiend's Mirror (Normal)"]){
  const first=name==='Black Luster Soldier';
  loose('Yu-Gi-Oh! Duel Monsters National Tournament prize cards',name,ur,'national',first?2500000:750000,first?12500000:4300000);
 }
 for(const name of ['Blue-Eyes Ultimate Dragon','Meteor Black Dragon','Firewing Pegasus']){
  const first=name==='Blue-Eyes Ultimate Dragon';
  loose('Yu-Gi-Oh! Duel Monsters II: Dark Duel Stories Duelist Legend in Tokyo Dome prize cards',name,first?sc:ur,'national',first?650000:200000,first?3800000:970000);
 }
 jp('G3-11','Rare','g3',450000,800000);
 jp('G3-11',sc,'g3',3100000,6600000);
 jp('WCS-001',sr,'kanan',45000,100000);
 loose('Yu-Gi-Oh! Duel Monsters National Tournament attendance card','Kanan the Swordmistress',ur,'kanan',2200000,3900000);
 jp('2015-JPP01','Millennium Rare','ae',9000,15000);
 jp('2015-JPP02','Millennium Rare','ae',6000,11000);

 jp('23YA-JP001',qc,'cups',155000,240000);
 jp('24YA-JP001',qc,'cups',36000,58000);
 jp('24YA-JP002',qc,'cups',33000,56000);
 jp('24YA-JP003',qc,'cups',30000,54000);
 jp('24CC-AE001',qc,'cups',22000,55000);
 jp('25YA-JP001',pr,'cups',12000,22000);
 jp('25YA-JP002',pr,'cups',11500,23000);
 jp('25YA-JP003',pr,'cups',15000,29000);
 jp('25YA-JP004',pr,'cups',12000,24000);
 jp('26YA-JP001',pr,'cups',9500,18000);
 for(const locale of ['JP','AE','SC']){
  jp('25YC-'+locale+'001',ur,'cups',9800,24000);
  jp('25YC-'+locale+'001',sr,'cups',5200,12000);
  jp('25YC-'+locale+'002',ur,'cups',2000,9800);
 }
 for(const [place,g,a,b] of [['1st',ur,9800,24000],['2nd',sr,5200,12000]])
  loose('3x3 Japan Championship 2025 Finals — '+place+' place','Anotherverse Stratios',g,'cups',a,b);
 jp('25OT-JAHK1',ur,'open',128000,220000);
 jp('24OT-JASG1',ur,'open',130000,330000);
 for(const [name,y,a,b] of [['Red-Eyes Black Dragon',2019,415000,680000],['Gaia The Fierce Knight',2023,315000,480000],
   ['Gandora the Dragon of Destruction',2024,198000,390000],['Stardust Dragon',2024,180000,490000]]){
  const place=name==='Stardust Dragon'?'China':'Japan';
  loose('Yu-Gi-Oh! Championship Series '+place+' '+y+' prize card',name,ur,'metal',a,b);
 }
 // No-code collectibles: bind the issue and the face, never just the
 // card's identity. This also separates the two metal "Common" editions.
 const dragon='Blue-Eyes White Dragon';
 const gold='"Blue-Eyes White Dragon" 20th Anniversary Gold Edition',silver=gold.replace('Gold','Silver');
 for(const [name,a,b] of [[gold,3800000,5500000],[silver,1100000,1450000]]){
  loose(name,dragon,'Common','metal',a,b);
  sealed(name,'bundle','metal',a,b);
 }
 loose('"Dark Magician Girl" Special Card','Dark Magician Girl',ur,'metal',54000,89000);
 loose('"Dark Magician" Special Card','Dark Magician',ur,'metal',26000,43000);
 loose('Legendary "Black Luster Soldier" GET Campaign','Black Luster Soldier',ur,'campaign',235000,430000);
 jp('25TH-JP001',ur,'campaign',28000,48000);
 for(const [i,[a,b]] of [[155000,265000],[28000,51000],[35000,69000],[79000,130000]].entries())
  jp('PSEC-JP00'+(i+1),pr,'campaign',a,b);
 const blue=[[7200,14100],[13000,23500],[32000,64000],[38000,66000],[7200,12500],
  [3900,7500],[14500,26000],[3600,7900],[5000,13500]];
 for(const [i,[a,b]] of blue.entries())jp('SBPR-JP00'+(i+1),sc,'remote',a,b);
 for(const [i,card] of ['United We Stand','Dian Keto the Cure Master'].entries())
  loose('Remote Duel Twitter Campaign — '+card,card,'Secret blue','remote',...blue[i]);
 // The two primary cards share most of the exhibition set's budget.
 // Do not assign the entire set to every card or count its token twice.
 for(const code of ['QCCP-JAS','QCUC-JP']){
  for(const [i,share] of [['001',.42],['002',.42],['01',.08],['02',.08]])
   jp(code+i,qc,'unity',Math.round(share*305000),Math.round(share*455000));
 }
 for(const [side,names] of [['Pride',['Maiden with Eyes of Blue','Dragon Spirit of White']],['Unity',['Magikuriboh','Dark Magician Girl the Dragon Knight']]]){
  const set='Quarter Century Unity & Pride Campaign side:'+side;
  for(const card of names)loose(set+' (JA)',card,qc,'unity',24400,36400);
  for(const [g,share] of [[qc,.83],[ur,.17]])
   loose(set+' (KR)','*',g,'unity',Math.round(share*152500),Math.round(share*455000));
 }

 const uscr='Ultra Secret Rare';
 loose('V Jump Festa 1999 promotional card',dragon,sc,'first',3300000,6600000);
 for(const set of ['Starter Box','Starter Box: Theatrical Release'])loose(set,dragon,ur,'first',148000,235000);
 for(const n of ['Trial of Nightmare','The 13th Grave','Dark King of the Abyss','Turtle Tiger','Aqua Madoor'])
  loose('Starter Box: Theatrical Release',n,'Common','first',45000,105000);
 loose('Duel Monsters II Dark Duel Stories trial session','Aqua Madoor',uscr,'first',510000,830000);
 loose('Official Guide Starter Book promotional card','Flame Swordsman',uscr,'first',1700,8000);
 const dmg='Yu-Gi-Oh! Duel Monsters II: Dark Duel Stories promotional cards';
 loose(dmg,'Perfectly Ultimate Great Moth',sc,'first',99000,290000);
 loose(dmg,'Seiyaryu',sc,'first',180000,620000);
 for(const [group,list] of [['A',['Trial of Nightmare','Kanan the Swordmistress','The 13th Grave']],['B',['Turtle Tiger','Celtic Guardian','Dark King of the Abyss']]]){
  for(const name of list)for(const suffix of ['',' Set '+group]){
   const premium=name==='Kanan the Swordmistress'||name==='Celtic Guardian';
   loose('V Jump August 1999 Special Present'+suffix,name,uscr,'first',premium?765000:480000,premium?1650000:1090000);
  }
 }
 jp('IGAS-JP000','10000 Secret Rare','collector',170000,280000);
 jp('301-056','Ultimate Rare','collector',135000,360000);
 jp('SM-51','Ultimate Rare','collector',142000,275000);
 jp('TRC1-JP000','Ghost Rare','collector',31000,64000);

 // Local Japanese pack retail prices and current secondary-market
 // comparisons are separate from the English Limited Pack issues.
 sealed('Limited Pack World Championship 2025','pack','wcs',385,600);
 sealed('Limited Pack World Championship 2026','pack','wcs',396,396);
 jp('25LP-JP000',ur,'wcs',1500,3500);
 jp('25LP-JP000',sc,'wcs',34000,56000);
 jp('26LP-JP001',sc,'wcs',2200,6300);
 jp('26LP-JP001',pr,'wcs',28000,39000);
 jp('25LP-JP016',sc,'wcs',800,1280);
 jp('25LP-JP017',sc,'wcs',400,900);
 // Stamp and illustration are qualifiers. Never project these ranges
 // onto an ordinary print with the same number.
 for(const [code,lo,hi] of [
  ['25LP-JP016',3000,5000],['25LP-JP017',2000,4000],['25LP-JP008',1500,2100],
  ['25LP-JP015',1100,1700],['25LP-JP018',1050,1600],['25LP-JP005',950,1400],
  ['25LP-JP020',950,1400],['25LP-JP014',800,1300],['25LP-JP006',700,1100],
  ['25LP-JP009',280,590],['26LP-JP016',1500,3100],['26LP-JP018',1400,3000],
  ['26LP-JP003',500,1300],['26LP-JP011',500,1250],['26LP-JP004',350,900],
  ['26LP-JP002',200,650],['26LP-JP010',300,750],['26LP-JP021',50,240],
  ['26LP-JP005',150,500],['26LP-JP008',50,220]
 ])jp(code+'|emblem',sc,'wcs',lo,hi);
 for(const [id,lo,hi] of [['002',1750,2400],['010',1750,2900],['021',1500,2700],['005',900,1900],['008',800,1750]])
  jp('26LP-JP'+id+'|alternate',sc,'wcs',lo,hi);

 jp('2017-JPP01','Ghost Rare','attend',210000,520000);
 jp('2017-JPP02',sc,'attend',18000,75000);
 jp('2017-JPP03',ur,'attend',4500,22500);
 jp('2018-JPP01','20th Secret Rare','attend',53000,118000);
 jp('2018-JPP02','20th Secret Rare','attend',29000,64000);
 jp('2019-JPP01','Millennium Secret Rare','attend',8100,25800);
 jp('2019-JPP02','Millennium Secret Rare','attend',1800,6000);
 jp('2023-JPP01',qc,'attend',40000,67000);
 jp('2023-JPP02',qc,'attend',2900,6800);
 jp('2026-JPP01',sc,'attend',4100,12900);
 jp('2026-JPP02',sc,'attend',1900,7600);
 jp('20TH-JPC85','20th Secret Rare','collector',39000,80000);
 jp('20TH-JPC55','20th Secret Rare','collector',55000,118000);
 jp('DMMD-JP001','20th Secret Rare','collector',21000,100000);
 jp('LN-53','Ultimate Rare','collector',124000,305000);
 jp('PH-52','Ultimate Rare','collector',90000,230000);
 const parallel='Normal Parallel Rare';
 jp('PC1-005',parallel,'ranking',16000,64000);
 jp('PC1-001',parallel,'ranking',5000,25800);
 jp('PC6-JP002',parallel,'ranking',4800,12100);
 for(const prefix of ['PC1','PC2','PC3','PC4','PC5','PC6','PC7','PC8','PC09']){
  const early=prefix==='PC1'||prefix==='PC2';
  jp(prefix+'-*',parallel,'ranking',early?2200:1250,early?17100:9300);
 }

 // Display collectibles and game promos with no visible collector number.
 const english=(set,name,g,ref,a,b)=>add(items,'TCG|'+label(set)+'|'+label(name)+'|'+grade(g),ref,'USD',a,b);
 english('Stainless Steel Egyptian God Cards Sweepstakes','Black Luster Soldier',ur,'display',495,1090);
 const dor='Yu-Gi-Oh! The Duelists of the Roses promotional cards (ES)';
 english(dor,dragon,pr,'games',230,605);
 english(dor,'Dark Magician',pr,'games',49,250);
 english(dor,'Exodia the Forbidden One',pr,'games',49,136);
 const tsc='Yu-Gi-Oh! The Sacred Cards promotional cards (ES)';
 english(tsc,'Red-Eyes Black Metal Dragon',pr,'games',22,106);
 english(tsc,"Harpie's Pet Dragon",pr,'games',15,38);
 english(tsc,'Metalmorph',pr,'games',6,30);
 english('Yu-Gi-Oh! The Sacred Cards promotional cards (EU EN/FR/DE/IT)','Graceful Dice',pr,'games',11,47);
 loose('25th Anniversary Ultimate Kaiba Set',dragon,sc,'kaiba',8000,16000);
 // Domestic comparisons for the numbered Japanese deck. The framed
 // Secret copies and the later English anniversary set are separate.
 for(const [lo,hi,numbers] of [
  [400,780,[1]],[190,370,[2]],[320,680,[3]],[240,630,[4]],[90,200,[5]],[900,1480,[22]],
  [40,95,[6,7,8,9,10,11,12,13,14,15,16,23,26,27,28,30,31,32,35,36,39,41,43,45,48,50,53,56,57,58,59,60]],
  [25,75,[17,18,19,20,21,24,25,29,40,49,51,52,54,61]],
  [70,200,[33,34,37,38,42,44,46,47,55]]
 ])for(const n of numbers)jp('KC01-JP'+String(n).padStart(3,'0'),ur,'kaiba',lo,hi);
 jp('NYC1-JP001',qc,'display',13800,35500);
 sealed('Yu-Gi-Oh! Card Game 25th Anniversary "Blue-Eyes White Dragon" Ukiyo-e Style Limited OCG Card with Framed Stamp Set','bundle','display',18000,45000);

 // Event kits have a mat, sleeves and a promo. Price the whole item and
 // the individual award separately. Do not apply a kit price to boosters.
 const kits=[
  ['@Ignister','19YJ-JPT01'],['Witchcrafter','19YJ-JPO01'],['Armillyre, the Starleader Dragon','19YJ-JPO02'],
  ['Awakening of the Possessed','19YJ-JPT02'],["Magicians' Combination",'20YJ-JPN02'],
  ['Red-Eyes','22YJ-JPY01'],['Exosister','22YJ-JPY02'],['Spright','22YJ-JPO01'],
  ['Tearlaments','22YJ-JPO02',6500,18500],['Evil★Twin','23YJ-JPT02'],['Labrynth','23YJ-JPN02'],
  ['Snake-Eye','23YJ-JPN01'],['Transcendosaurus','23YJ-JPT01'],['Centur-Ion','24YJ-JPO01'],
  ['Diabellstar','24YJ-JPT02'],['Fiendsmith','24YJ-JPO02'],['Shining Sarcophagus','24YJ-JPT01'],
  ['Dragon Ruler','25YJ-JPT01'],['Junk Warrior','25YJ-JPN01'],['Maliss','25YJ-JPT02',4000,12800],
  ['Story of White','25YJ-JPN02'],['Galaxy-Eyes','26YJ-JPO01'],['I:P Masquerena & S:P Little Knight','26YJ-JPO02'],
  ['Sky Striker Ace','SEDS-JP001',24500,37800],['Sky Striker Ace','20YJ-JPN01',15500,34800]
 ];
 for(const [name,code,low,high] of kits){
  const suffix=code==='20YJ-JPN01'?' 2':'';
  const priority=code==='SEDS-JP001'||parseInt(code)<23;
  const lo=low||(priority?3000:2900),hi=high||(priority?13900:9500);
  sealed(name+' Duel Set'+suffix,'bundle','event',lo,hi);
  const a=code==='22YJ-JPO02'?[680,1450]:[Math.round(lo*.055),Math.round(hi*.23)];
  jp(code,priority?sc:'Ultra Parallel Rare','event',...a);
 }

 // Anniversary movie box. Two different frames share the Ultra Rare
 // label and the number. Require the art qualifier on the higher tier.
 sealed('Yu-Gi-Oh! The Dark Side of Dimensions 10th Anniversary Movie Box','bundle','movie',4950,7800);
 const movie=i=>'MVB1-JP'+String(i).padStart(3,'0');
 for(const [i,[a,b]] of [[9800,14300],[2450,3800],[3600,6280],[2900,4430]].entries())
  jp(movie(i+1),pr,'movie',a,b);
 for(const [i,a,b] of [[1,1370,2580],[2,480,810],[3,810,1380],[4,610,890],[11,770,1190],
  [13,680,980],[17,550,910],[33,660,980],[40,650,980]])
  add(items,'OCG|'+movie(i)+'|ultra rare|extended','movie','JPY',a,b);
 const main={1:[270,520],2:[160,310],3:[230,470],4:[280,530],5:[80,150],6:[90,178],
  7:[80,135],8:[90,178],9:[98,180],10:[55,125],27:[80,170],28:[170,315]};
 for(let i=1;i<=56;i++)jp(movie(i),ur,main[i]?'movie':'movie-pool',...(main[i]||[45,115]));
 const secrets={10:[160,300],27:[110,190],28:[480,770]};
 for(const i of [10,16,20,24,25,26,27,28,31,32,34,35,36,39,41,42,43,53,54,56])
  jp(movie(i),sc,secrets[i]?'movie':'movie-pool',...(secrets[i]||[75,170]));

 // Accessories can carry most of the packaged value. Keep the product
 // separate from the insert, with a specific comparison for art pieces.
 for(const [name,a,b] of [
  ['Booster Pack Collectors Tin 2003',16500,33600],
  ['Booster Pack Collectors Tin 2004',20200,47800],
  ['Booster Pack Collectors Tin 2006',9300,15600],
  ['Booster Pack Collectors Tin 2007',12500,26600],
  ['Collectors Tin 2009',9000,13400]
 ])sealed(name,'bundle','tins',a,b);
 for(const [name,a,b] of [
  ['20th Anniversary Monster Art Box',28500,52000],
  ['High-Resolution Artwork Series',82000,152000],
  ['Artwork Series Hanging Scrolls',260000,640000],
  ['Artwork Series Mini Hanging Scrolls: Egyptian Gods',24000,83000],
  ['Complete File: Story of White',44000,69800],
  ['Number Complete File -Piece of Memories-',21400,31500],
  ['Millennium Box Gold Edition',6000,15500],
  ['The Pot Collection',8500,20200],
  ['25th Anniversary Ultimate Kaiba Set',32000,52000],
  ['Academy Duel Disk Limited Edition',9800,38900],
  ['Academy Duel Disk Special Set',23500,59900],
  ['Academy Duel Disk Osiris Red (complete set)',21200,60000],
  ['Duel Disk - Yusei Version DX 2010',12800,25000],
  ['Duel Booster',6100,22000],
  ['Duelist Card Protector Six Attribute Set',5400,14700],
  ["Numbers' Binder",1450,6800],
  ["Yugi's Uncut Card Sheet promotion",4300,19200]
 ])sealed(name,'bundle','artefacts',a,b);
 // Prices of complete artwork, kept separate from the individual cards.
 const subject=(name,art,a,b)=>add(unit,unitId('OCG',name,'bundle')+'|subject:'+label(art),'scrolls','JPY',a,b);
 for(const [art,a,b] of [
  ['Slifer the Sky Dragon',410000,698000],['Obelisk the Tormentor',299000,548000],
  ['The Winged Dragon of Ra',319000,648000]
 ])subject('Artwork Series Hanging Scrolls',art,a,b);
 for(const [art,a,b] of [
  ['Trishula, Dragon of the Ice Barrier',72000,115000],['Witchcrafter Madame Verre',89000,146000],
  ['Red-Eyes Dark Dragoon',89000,146000],['Eldlich the Golden Lord',72000,121000],
  ['Divine Arsenal AA-ZEUS - Sky Thunder',67000,102000],['Meteonis Drytron',72000,115000],
  ['Incredible Ecclesia, the Virtuous',89000,146000],['Destiny HERO - Destroyer Phoenix Enforcer',72000,121000],
  ['Lovely Labrynth of the Silver Castle',148000,219000],['Blazing Cartesia, the Virtuous',88000,144000]
 ])subject('High-Resolution Artwork Series',art,a,b);
 jp('YMAB-JP001','20th Secret Rare','artefacts',22100,39800);
 for(const [i,n] of [74800,108000,108000,84000,64800,74800,108000,84000,178000,98000].entries())
  jp('AW01-JP'+String(i+1).padStart(3,'0'),'Ultra purple','artefacts',Math.round(.59*n),Math.round(1.09*n));
 for(let i=1;i<=3;i++){
  jp('AW02-JP00'+i,pr,'artefacts',i===1?138000:109000,i===1?486000:362000);
  jp('AW02-JPM0'+i,ur,'artefacts',7600,i===1?24800:21100);
 }
 for(const prefix of ['Duelist Card Protector EX: Bujintei Susanowo','Duelist Card Protector EX: Ghostrick',
  'Duelist Card Protector EX: Master of HERO','Duelist Card Protector EX: Shadow of the Six Samurai - Shien',
  'Duelist Card Protector: Fire Fist','Duelist Card Protector: The Virtuous Vestals','Duelist Storage Box: Fire Fist'])
  sealed(prefix,'bundle','artefacts',820,3820);
 for(const n of ['Duelist Card Playmat','Duelist Card Playmat - Memories of the Duel King','Duel Field: Fire Fist'])
  sealed(n,'bundle','event',1750,5900);
 for(const [n,a,b] of [
  ['Duel Set World Championship 2026',8800,16700],['Deluxe Duel Set: Exosister',8100,15800],
  ['20th Anniversary Duel Set (Obelisk the Tormentor)',7100,18600],
  ['20th Anniversary Duel Set (Slifer the Sky Dragon)',7200,19200],
  ['Quarter Century Duel Set "The Winged Dragon of Ra"',5200,14400],
  ['Quarter Century Duel Set "Black Luster Soldier - Envoy of the Beginning"',5500,14900],
  ['Yu-Gi-Oh! The Dark Side of Dimensions Duel Set',3600,13700]
 ])sealed(n,'bundle','event',a,b);
 for(const number of ['001','002']){
  jp('20DS-JP'+number,'20th Secret Rare','foil20',...(number==='002'?[12000,22500]:[4400,8500]));
  jp('25DS-JP'+number,qc,'event',2900,6200);
 }
 jp('DDS1-JP001',pr,'event',1400,5400);
 jp('2026-JPD01',ur,'event',1250,4900);
 jp('2026-JPD02',ur,'event',1760,6800);
 for(const n of ['DoomZ','K9','Magician of Black Magic & Magician\'s Apprentice','Swordsoul','Zoodiac',
  'Sky Striker Ace Special','Yami Yugi & Dark Magician & Dark Magician Girl','Charmer'])
  sealed(n+' Duel Set','bundle','event',3000,11900);
 for(const code of ['25YC-AET01','25YC-AET02','25YC-SCG03','24YC-SCG01','24YC-SCG02','24YC-SCG03','25YC-SCG02'])
  jp(code,'Ultra Parallel Rare','event',230,2260);

 // Sealed Japanese comparisons are used only for the specified edition.
 // Localized or international packs are priced independently.
 sealed('Starter Box','deck','sealed',255000,390000);
 sealed('Starter Box: Theatrical Release','deck','sealed',340000,740000);
 sealed('Premium Pack (Japanese)','pack','sealed',8700,17200);
 sealed('Premium Pack 2 (Japanese)','pack','sealed',5800,16200);
 for(const set of ['Magic Ruler (Japanese)',"Pharaoh's Servant (Japanese)",'Curse of Anubis (Japanese)',
  'Thousand Eyes Bible','Labyrinth of Nightmare','Struggle of Chaos','Mythological Age','Pharaonic Guardian',
  'Revival of Black Demons Dragon','Metal Raiders (Japanese)','Phantom God','The New Ruler','Advent of Union',
  'Champion of Black Magic','Power of the Guardian','Threat of the Dark Demon World','Controller of Chaos']){
  sealed(set,'pack','sealed',1450,4950);
  sealed(set,'box','sealed',54000,188000);
 }
 for(const name of ['Spell of Mask','Legend of Blue Eyes White Dragon (Japanese)']){
  sealed(name,'pack','sealed',6900,15500);
  sealed(name,'box','sealed',250000,855000);
 }
 collectors({jp,loose,sealed});
 reviewedIssues({jp,numbered,fx});
 terminalGuides({jp,add,items});
 for(const [key,[lo,hi,currency]] of reviewedSeals)add(unit,key,'sealed-archive',currency,lo,hi);
 regionalBands({fx,items,unit,add});
 return {items,unit,asOf};
}
