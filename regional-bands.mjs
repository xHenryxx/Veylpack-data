// GPL-3.0-only. Ranges in local currency, reviewed in EVIDENCE.md.
// Listings, retail prices and allocations from a box remain comparisons.
import {unitId,grade} from './valuation.mjs';

export const asianRates={
 KRW:[1427.52,500,4000],HKD:[8.3825,4,20],THB:[36.267,15,80],
 CNY:[7.1433,3,20],SGD:[1.3894,.6,3],AUD:[1.6412,.6,3]
};
export function rateFor(fx,key){
 const [fallback,min,max]=asianRates[key];
 return Number.isFinite(fx[key])&&fx[key]>min&&fx[key]<max?fx[key]:fallback;
}

export function regionalBands({fx,items,unit,add}){
 const row=(currency,source)=>(db,k,lo,hi)=>{
  const converted=Object.hasOwn(asianRates,currency),r=converted?rateFor(fx,currency):1;
  add(db,k,source,converted?'EUR':currency,lo/r,hi/r);
 };
 const product=(name,kind,c,a,b)=>c(unit,unitId('OCG',name,kind),a,b);
 const issue=(code,g,c,a,b)=>c(items,'OCG|'+code+'|'+grade(g),a,b);
 const peer=(sets,c,levels)=>{
  for(const set of sets)for(const [g,[a,b]] of Object.entries(levels))
   issue('peer:'+set,g,c,a,b);
 };
 const sr='super rare',ur='ultra rare',sc='secret rare',pr='prismatic secret rare';
 const qc='quarter century secret rare',ul='ultimate rare',np='normal parallel rare';
 const num=i=>String(i).padStart(3,'0');
 const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i+1));
 const won=row('KRW','kr-series'),usd=row('USD','kr-series');
 const thai=row('THB','ae-series'),hk=row('HKD','ae-series');
 const yen=row('JPY','ae-series'),sg=row('SGD','ae-series');
 const yuan=row('CNY','sc-series'),jp=row('JPY','sc-series');
 // The launch price and a contemporary comparison deliver different
 // scenarios for regular retail stock and the Seoul-only distribution.
 product('Prismatic Trinity Box','bundle',won,25000,36000);
 product('Prismatic Trinity Box Limited Edition','bundle',won,36000,50000);
 product('Synergy Pack 01: Syncro Acceleration','pack',won,1500,2400);
 product('Synergy Pack 02: The Generation Next','pack',won,1700,2200);
 for(const year of [2023,2024,2025])for(const wave of ['1st','2nd'])
  product('Premium Pack '+year+' '+wave+' Wave','pack',won,1700,year===2025?2400:year===2024?2800:3200);
 for(const vol of ['13','14 1st Wave','14 2nd Wave','15','16','17'])
  product('Premium Pack Vol.'+vol,'pack',won,2000,vol==='13'?6400:vol.startsWith('14')?5400:vol==='15'?4500:3600);
 // A low display tier still has a nonzero cost per card. For numbered
 // Korean Secrets the local guide has too few sales to form a cohort.
 for(const [code,lo,hi] of [
   ['LOB-K000',9000,17000],['LOB-K125',7500,17000],['PSV-K000',24500,44000],['PSV-K104',12500,22500],
   ['LON-KR000',14500,28000],['LON-KR104',8500,16000],['LOD-KR000',13000,48000],
   ['LOD-KR100',14000,24000],['PGD-KR000',10000,25000],['PGD-KR107',34000,65000],
   ['MFC-KR107',3000,8900],['DCR-KR000',23000,40000],['DCR-KR105',7500,15500],
   ['IOC-KR000',30000,53000],['IOC-KR111',3800,9000],
   ['AST-KR000',7500,70000],['AST-KR111',7000,14500]
 ])issue(code,sc,won,lo,hi);
 for(const [prefix,g,ids,lo,hi] of [
   ['LOD',ur,[67],1800,4100],['LOD',sr,[2],1500,3000],
   ['PGD',ur,[20,25,29,31,69,103,104,105],2000,5400],['PGD',ur,[58,106],4000,7400],
   ['PGD',sr,[36,78],1600,3700],['PGD',sr,[65,84],2700,5600],['PGD',sr,[46],500,1400],
   ['DCR',ur,[20],18000,34000],['DCR',ur,[7,16,73],7500,14000],['DCR',ur,[6,12,52],2400,6800],
   ['DCR',ur,[104],1200,3300],['DCR',sr,[17,18],7800,16000],
   ['DCR',sr,[27,32,72],3000,8200],['DCR',sr,[15,76],260,1500],
   ['AST','rare',[82],6500,14600],['AST',ur,[22,38],5400,11800],['AST',ur,[18,105],1050,3200],
   ['AST',sr,[20],260,700],['AST',sr,[42,76],1100,2600],
   ['AST','short print',[58,92],65,200],['DCR','common',[21],65,200],
   ['PGD','common',[49],65,200],['PGD','common',[90],300,950]
  ])for(const id of ids)issue(prefix+'-KR'+num(id),g,won,lo,hi);
 for(const [i,lo,hi] of [[36,30000,50000],[37,110000,140000],[38,40000,65000],[39,90000,145000]])
  issue('25PP-KRB'+i,pr,won,lo,hi);
 for(const [i,lo,hi] of [[106,14,30],[107,18,29],[108,20,30],[109,13,22],[111,10,17]])
  issue('SYP1-KR'+i,qc,usd,lo,hi);
 issue('SYP1-KR106',sc,won,2700,4900);
 issue('SYP1-KR109',sc,usd,2,4);
 issue('SYP2-KR101',pr,won,850,1700);
 issue('SYP2-KR102',pr,won,1000,1900);
 peer(['SYP1-KR'],usd,{[sc]:[.6,3.8],[qc]:[6,26]});
 peer(['SYP2-KR'],won,{[sc]:[400,3600],[pr]:[1200,8500]});
 peer(['SYP1-KR','SYP2-KR','PRTB-KR','23PP-KR','24PP-KR','25PP-KR',
   'PP13-KR','PP14-KR','PP15-KR','PP16-KR','PP17-KR'],won,
   {common:[75,480],[np]:[160,720],[sr]:[240,1500]});

 // Price individual Asian-English booster packs independently of the
 // bonus pack or display. Old mailers and artwork promos are not boosters.
 for(let i=1;i<=13;i++){
  const name='Creation Pack '+String(i).padStart(2,'0');
  product(name,'pack',thai,...(i===1?[55,70]:i<=8?[50,85]:i<=11?[60,75]:[70,90]));
 }
 product('Essential Selection 01','pack',thai,90,135);
 product('Essential Selection 02','pack',thai,80,105);
 product('Selection 5: Quarter Century Edition','pack',thai,75,105);
 issue('CR01-AES03',qc,thai,1300,1900);
 issue('CR01-AES01',sc,thai,200,330);
 issue('CR01-AE001',sr,hk,25,55);
 issue('CR01-AE015',ul,hk,60,115);
 issue('CR05-AE198','common',yen,70,200);
 issue('CR05-AES03',qc,yen,2800,5200);
 issue('CR05-AES16',ur,yen,140,350);
 issue('CR06-AE030',qc,yen,3600,6500);
 issue('CR06-AE059',ul,yen,640,1450);
 issue('CR13-AE042',pr,sg,44,85);
 issue('CR13-AES28',pr,sg,50,105);
 issue('CR13-AES41',pr,sg,55,120);
 const creation=sequence(13,i=>'CR'+String(i).padStart(2,'0')+'-AE');
 peer(creation,hk,{common:[1,6],rare:[2,12],[sr]:[3,25],[ur]:[5,30],[sc]:[8,60],[ul]:[20,120]});
 peer([...creation,'SLF1-AE','ES01-AE'],yen,{[qc]:[1300,6200]});
 peer(creation.slice(9),sg,{[pr]:[9,74]});
 peer(['ES01-AE','ES02-AE'],hk,{[sr]:[1.5,8],[ur]:[2,16],[sc]:[6,36],[ul]:[14,85]});
 peer(['ES02-AE'],hk,{[pr]:[75,470]});
 // Group similar asking levels in broad intervals. Do not extrapolate
 // across finish codes or turn an isolated high offer into an exact sale.
 for(const [ids,lo,hi] of [
   [[19,21,57,61,89],45,120],[[15,56,59,60,62,88,91,93],80,200],
   [[3,14,17,18,22,55,92],130,290],[[1,2,4,58],200,440],
   [[16,20,94],300,650],[[5,90],510,950]
  ])for(const i of ids)issue('ES02-AE'+num(i),pr,hk,lo,hi);
 issue('ES02-AE005',sc,hk,70,165);
 issue('ES02-AE031',sc,thai,190,340);
 issue('ES02-AE115',ul,thai,260,440);
 issue('ES02-AE120',ul,thai,490,850);


 // Bonus packs can be present in two territories in one product.
 // The edition is significant even when the checklist is shared.
 const packs=(name,area,c,a,b)=>c(unit,unitId('OCG',name,'pack')+'|edition:'+area,a,b);
 for(const set of ['Doom of Dimensions','Burst Protocol','Blazing Dominion','Chaos Origins','Beyond the Brave']){
  packs(set+' Complement Pack','ae',yen,130,260);
  packs(set+' Complement Pack','sc',yuan,3,7);
 }
 product('Duelist Advance Complement Pack','pack',yuan,3,7);
 const bonus='Bonus Pack: Awakened by the Primites';
 packs(bonus,'sc',jp,360,600);
 packs(bonus,'ae',sg,4,12);
 peer(['DOOD-AEC','BPRO-AEC','BLZD-AEC','CORI-AEC','BETB-AEC'],yen,{common:[18,75]});
 peer(['25BZ-SC','26BZ-SC'],yuan,{common:[.4,2]});
 peer(['TDB1-SC'],jp,{[np]:[360,800]});
 peer(['BN01-AE'],sg,{common:[1.2,5],[np]:[4,15]});
 for(const n of [74,176])issue('BN01-AE'+num(n),'common',sg,3.2,5);
 issue('BN01-AE096',np,sg,7.5,15);
 issue('BN01-AE092',np,yen,1850,3800);
 peer(['SLF1-AE'],sg,{common:[.25,.85],[sr]:[.75,3.5],[sc]:[2,8],[ur]:[3,9],[ul]:[10,36],[np]:[.6,2.4]});
 issue('SLF1-AE043',ur,sg,4.2,7.2);
 issue('SLF1-AE046',sr,thai,62,110);
 issue('SLF1-AE048',sc,thai,230,380);
 issue('SLF1-AE051',sc,thai,95,170);

 // Reviewed Bank of Taiwan midpoint. A timestamped reference, not an
 // ECB series. Twenty packs per starter display, five cards per pack.
 const nt=(db,key,lo,hi)=>add(db,key,'tw-series','EUR',lo/35.3,hi/35.3);
 for(const [i,a,b] of [[1,1500,2200],[2,1850,3100],[3,2900,4000]]){
  product('Starter Pack Volume '+i,'box',nt,a,b);
  product('Starter Pack Volume '+i,'pack',nt,a/20,b/20);
 }
 product('Duel Starter Deck','deck',nt,900,1650);
 product('Special Promotional Pack 2015 Volume 1','pack',nt,130,410);
 issue('SP01-TC001',ur,nt,420,1200);
 issue('SP01-TC047',ur,nt,260,560);
 issue('SP02-TC005',ur,nt,220,500);
 issue('SP03-TC001',ur,nt,490,1800);
 issue('SP03-TC059',ur,nt,150,310);
 issue('PR01-TC009',np,nt,280,700);
 issue('PR01-TC010',np,nt,160,590);
 peer(['PR01-TC'],nt,{common:[10,80]});
 peer(['SP01-TC','SP02-TC','SP03-TC','ST14-TC'],nt,{
  common:[4,24],rare:[12,65],[sr]:[42,195],[ur]:[130,490]
 });

 // BB01 is a collector release, unlike regular Mega/Classic boosters.
 // A 15-pack display is a comparison for 15 packs, never for a single.
 product('Secret Treasures Pack','pack',jp,480,810);
 product('Secret Treasures Pack','box',jp,7400,11200);
 for(let i=1;i<=8;i++)product('Mega Pack 0'+i,'pack',yuan,7.5,i<=2?15:11);
 for(let i=1;i<=4;i++)product('Classic Pack 0'+i,'pack',yuan,7.5,13);
 for(const x of ['Blazing Heroes','Courageous Zoodiacs','Righteous Warriors'])
  product('Nature Pack: '+x,'pack',yuan,7,16);
 for(const x of ['War of Infinite Machine','Undead Rondo','Dragon Sword Trail'])
  product('Theme Pack: '+x,'pack',yuan,6,14);
 const standard=[
  ...sequence(8,i=>'MGP'+i+'-SC'),...sequence(4,i=>'CL0'+i+'-SC'),
  ...sequence(3,i=>'NE0'+i+'-SC'),...sequence(3,i=>'TM0'+i+'-SC')];
 peer(standard,yuan,{common:[.25,2],rare:[.7,3],[sr]:[1,6],[ur]:[2,12],[sc]:[3,18]});
 const deck=row('JPY','regular-jp');
 peer(['TT01-JPA','TT01-JPB','TT01-JPC','TT02-JPA','TT02-JPB'],deck,{common:[25,80]});
 // Import comparisons for Simplified Chinese collector numbers only.
 const mega=sequence(8,i=>'MGP'+i+'-SC');
 peer(mega,jp,{[pr]:[2500,9500]});
 peer(['NE01-SC','NE02-SC','NE03-SC'],jp,{[pr]:[1500,7200],[qc]:[1200,5200]});
 peer(['BB01-SC'],jp,{common:[18,100],[sr]:[55,310],[ur]:[130,680],[sc]:[180,1100],"collector's rare":[350,1900]});
 // price tiers in JPY. A public import ask is a high scenario.
 // The lower scenario discounts reseller and cross-border scarcity.
 function tier(set,g,levels){
  for(const [low,high,numbers] of levels){
   for(const i of numbers)issue(set+'-SC'+num(i),g,jp,low,high);
  }
 }
 tier('MGP2',pr,[[1400,4500,[107,166]],[3100,7700,[13]],[6500,14500,[133]]]);
 tier('MGP2',sc,[[550,2100,[13,107,133]],[1200,3500,[29,88,128]]]);
 tier('MGP3',pr,[[1200,4000,[53,151]],[3900,10000,[74]],[12000,27000,[72]],[20000,39000,[37]],[26000,62500,[127]]]);
 tier('MGP3',sc,[[600,1950,[74]],[1100,3300,[37,72,127]]]);
 tier('MGP4',pr,[[1500,4800,[26,137,187]],[3800,9000,[184]],[6500,15000,[80]],
  [7900,20500,[28,134]],[11000,25000,[60]],[23000,54000,[142,191]]]);
 tier('MGP4',sc,[[540,1900,[26,80,137,184,187]],[1050,3200,[28,60,92,120,134,142]]]);
 tier('MGP5',pr,[[1250,4500,[11,33,34,55,79,96,198]],[2700,8400,[61,73,95,197]],
  [4200,11500,[51,131,201]],[6000,14000,[120,157]],[8200,23500,[5,92,144]]]);
 tier('MGP5','ghost rare',[[1900,4900,[144,34]],[3300,8600,[92]]]);
 tier('MGP6','ghost rare',[[1650,4800,[14,69]],[2200,6200,[128]]]);
 tier('MGP7','ghost rare',[[2150,6950,[27,95]],[3300,8600,[147]]]);
 tier('MGP8','ghost rare',[[1800,6800,[34,72,141]]]);
 tier('MGP6',pr,[[2100,7600,[61,109,117]],[4300,15500,[33,58,175,201]],[9800,24500,[35,111]]]);
 tier('MGP6',sc,[[1400,4100,[35,58,111,128,175]]]);
 tier('NE03',pr,[[900,3500,[55,59,110,116,118]],[3000,13000,[1,46,90]]]);
 tier('MGP8',pr,[[2400,8300,[71,89,104]],[3650,10000,[129,153]],[6500,17500,[11,24,155]],[11500,28500,[21]],[16500,40000,[201]]]);
 tier('MGP8',sc,[[1050,3300,[11,24,79,197]],[1500,4200,[9,21]]]);
 tier('NE01',qc,[[1050,3800,[1,159,212]],[1750,5500,[100,144,149]],[3200,9400,[185,197]],[6000,15500,[71]],[13500,31500,[222]],[17500,41000,[221]]]);
 tier('NE01',sc,[[1800,4500,[22]]]);
 tier('NE01','secret red',[[4300,15500,[20,23,93]]]);
 tier('NE02',qc,[[950,3600,[35,145]],[2750,9700,[108,151]],[5500,13700,[149]]]);
 tier('NE02','secret red',[[600,1750,[44,48]]]);
 peer(['NE01-SC','NE02-SC'],jp,{'secret red':[640,4100]});
 for(const [n,lo,hi] of [[1,1650,4900],[2,5900,14600],[3,3650,12000],[4,3850,9900],[5,3600,9000],[6,2000,7600]])issue('WT01-SCS0'+n,qc,jp,lo,hi);
 peer(['BB01-SC'],jp,{[qc]:[1200,4800]});
 for(const [ids,lo,hi] of [
  [[7,20,39,87,104,107,110,112,114,121,147,148,149,150],1850,4200],
  [[18],3200,6400],[[103,129],4400,8600],[[86],7500,14300]
 ])for(const i of ids)issue('BB01-SC'+num(i),qc,jp,lo,hi);
}
