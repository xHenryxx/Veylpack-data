// GPL-3.0-only. Single-subject scenarios from the reviewed local sources.
// These retain their original grade and currency. See EVIDENCE.md.
import {rateFor} from './regional-bands.mjs';

export function reviewedIssues({jp,numbered,fx}){
 const ur='Ultra Rare',sc='Secret Rare',qc='Quarter Century Secret Rare';
 const ml='Millennium Rare',np='Normal Parallel Rare',kc='Kaiba Corporation Common Rare';
 const gold='Gold Rare',ul='Ultimate Rare';
 // Tactical-Try staples are fixed inclusions, unlike lottery upgrades.
 const staple=(common,lo,hi)=>{
  for(const key of common)jp('TT0'+key[0]+'-JP'+key.slice(1),'Common','regular-jp',lo,hi);
 };
 staple(['1A10','1B12','2A10','2B12'],70,150);
 staple(['1A09','1B11','1C04','2A09','2B11'],180,380);
 staple(['1A26','1B26','1C26','2A26','2B22'],180,310);
 staple(['2A28'],40,85);
 staple(['2A19','2A20','2A21','2B16','2B17'],50,130);
 staple(['2A18','2A22','2A27'],35,85);
 const jump=(prefix,list)=>list.forEach(([n,g,a,b])=>
  jp(prefix+'-JP'+String(n).padStart(3,'0'),g,'newsstand',a,b));
 jump('SJMP',[
  [1,gold,98,280],[2,ur,540,720],[3,ml,50,250],[4,kc,80,100],
  [5,np,50,180],[6,np,80,440],[7,np,210,270],[8,np,200,480]
 ]);
 // WJMP-JP008 here is the ordinary magazine printing. The hidden
 // Starter Deck 2018 insert keeps its issue-specific key and priority.
 jump('WJMP',[
  [6,ur,150,165],[7,ur,50,120],[8,ur,120,280],[9,ur,80,160],[10,sc,230,260],
  [11,ur,100,400],[12,ur,7980,13800],[13,ur,120,240],[14,ur,90,180],
  [15,ur,80,180],[16,ur,100,180],[17,ur,100,200],[18,ur,2400,4980],
  [19,gold,100,120],[20,ur,100,200],[21,ur,90,200],[22,ur,80,120],
  [23,ur,80,120],[24,ur,80,180],[25,ml,160,300],[26,kc,120,240],
  [27,np,80,120],[28,np,80,660],[29,np,100,300]
 ]);

 for(const [code,g,a,b] of [
  ['ART1-JP001',qc,3200,6050],['QCCU-JP002',ul,4980,5480],
  ['20AP-JP000','Ghost Parallel Rare',15800,24800],['DP24-JP000','Ghost Rare',4480,11800],
  ['BPT-J02',ul,2980,11500],['TBC1-JPS01',qc,2500,4000],
  ['DUNE-JP033',qc,1100,2100],['TDPP-JP009',ur,120,240],['TDPP-JP009',qc,1450,3000],
  ['QCCP-JP127',sc,100,310],['QCCP-JP127',ul,410,820],['QCCP-JP127',qc,1200,1780],
  ['BETB-JP027',ul,5180,8000],['BETB-JP027',sc,3600,5600],['BETB-JP068',ul,1700,2200]
 ])jp(code,g,'local-foil',a,b);

 const kr=(code,g,a,b,c='KRW')=>{
  const r=rateFor(fx,c);
  numbered('OCG',code,g,'special-kr','EUR',a/r,b/r);
 };
 kr('ESP3-KR065',sc,80000,120000);
 kr('ESP2-KR061',sc,42,70,'AUD');
 kr('LART-KR019',ur,15000,20000);
 kr('LART-KR019',sc,50000,78000);
 kr('LART-KR035',ur,7600,12500);
 // Use the two Ultra issues to bound the discount of the later Secret.
 kr('LART-KR035',sc,26000,60000);
 kr('SP19-KR023','Extra Secret Rare',13000,23000);
 kr('MVP1-KRQV5',ur,11000,19000);
 // One random god per packet. Do not divide a single pack by three.
 jp('LKB1-KR001','Prismatic Secret Rare','special-kr',3200,5500);
 jp('LKB1-KR002','Prismatic Secret Rare','special-kr',6300,10100);
 kr('LKB1-KR003','Prismatic Secret Rare',63000,100000);
 jp('DS01-SC001',sc,'local-foil',3830,6000);

 // The ungraded prize has one negotiable ask. The other Invitational
 // comparisons are deliberately shrunk towards normal Korean promos.
 for(const [code,lo,hi] of [
  ['EV11-KR007',105,900],['EV10-KR012',75,440],['EV09-KR005',60,360],['EV09-KR006',45,265]
 ])numbered('OCG',code,sc,'invitational-kr','USD',lo,hi);
 for(const [code,a,b] of [
  ['SOD-JP019',150,270],['POTD-JP008',15,45],['POTD-JP017',80,380],['POTD-JP044',380,605]
 ])jp(code,'Rare','regular-jp',a,b);
}
