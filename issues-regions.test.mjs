import test from 'node:test';
import assert from 'node:assert/strict';
import {matches} from './pricing.mjs';
import {printedNames,canonicalIssue} from './issues.mjs';
import {completeReleases} from './regional.mjs';
import {qualifiedId,listedId,printId,collectible,actualNumber} from './valuation.mjs';
import {catalogRows,valueCatalog} from './training.mjs';
import {guides} from './comparables.mjs';

const item=(id,name,code,rarity,group)=>({id,label:name,code,rarity,group,prices:[['Limited',3.56]]});

test('historical and character aliases cannot flatten qualifiers or conflicting names',()=>{
 const old={name:'Red-Eyes Black Dragon',id:10,misc_info:[{beta_name:'Red-Eyes B. Dragon'}]};
 const twin={name:'Live☆Twin Ki-sikil',id:11};
 const check=printedNames([old,twin]);
 assert(check(10,old.name,'Red-Eyes B. Dragon'));
 assert(!check(10,old.name,'Red-Eyes B. Dragon (alternate art)'));
 assert(!check(10,old.name+' (alternate art)','Red-Eyes B. Dragon'));
 assert(check(11,twin.name,'Live Twin Ki-sikil'));
 assert(!printedNames([twin,{id:20,name:'Live Twin Ki-sikil'}])(11,twin.name,'Live Twin Ki-sikil'));
 assert(!check(10,twin.name,'Live Twin Ki-sikil'));
 assert(!check(10,old.name,'Red-Eyes Black Metal Dragon'));
 const card={...twin,card_sets:[{set_rarity:'Rare',set_name:'Twin',set_code:'X-EN001'}]};
 const x=item(3,'Live Twin Ki-sikil','X-EN001','Rare','Twin');
 const key=printId('TCG',11,x.code,x.rarity);
 assert.equal(matches([card],[],[],[],[x]).prices[key][0],3.56);
 assert(!matches([card],[],[],[],[{...x,rarity:'Common'}]).prices[key]);
});

test('skills without a passcode require one listing, one checklist entry and an exact set',()=>{
 const row=item(3,'Example','SBC2-ENS01','Common','Speed Duel: Battle City Finals');
 const card=[row.label,row.rarity,1,row.code];
 const p={name:row.group,market:'TCG',rows:[card]};
 const key=listedId(row.code,row.rarity,p.name,row.label);
 const price=(listings=[row],products=[p])=>matches([],[],[],[],listings,products).prices[key];
 assert.deepEqual(price(),[3.56,null]);
 assert(!price([row,row]));
 assert(!price([row],[{...p,rows:[card,card]}]));
 for(const wrong of [{code:'SBC2-ENS02'},{label:'New'},{group:'Different'},{rarity:'Rare'}])
  assert(!price([{...row,...wrong}]));
 assert(!price([row],[{...p,market:'OCG'}]));
});
test('distribution names map only for authentic numbers and cannot bypass reprint dates',()=>{
 const q=(code,name,year)=>qualifiedId('1|'+code+'|common',name,'Example',year).split('|')[3];
 assert.equal(q('DT06-EN002','Duel Terminal 6a'),'duel terminal 6');
 assert.equal(q('DT07-EN002','Duel Terminal 6a'),'duel terminal 6a');
 assert.equal(q('LART-EN014','The Lost Art Promotion 2021 B'),'the lost art promotion');
 assert.equal(q('JUMP-EN019','Limited Edition 1'),'shonen jump magazine promos');
 assert.equal(q('CT09-EN014','Collectible Tins 2012 Wave 2'),'2012 collectors tin');
 assert.equal(q('CT09-EN014','Collectible Tins 2011 Wave 2'),'collectible tins 2011 wave 2');
 assert.equal(q('BODE-ENSP1','Burst of Destiny Premiere! promotional card'),'burst of destiny');
 const base="Yugi's Legendary Decks";
 assert.notEqual(q('YGLD-ENA01',base),q('YGLD-ENA01',base,'2020'));
 const pot=item(1,'Pot of Greed','TBC1-EN001','Ultra Rare','The Pot Collection');
 assert.equal(canonicalIssue(pot).rarity,'Ultra Parallel Rare');
 assert.equal(canonicalIssue({...pot,code:'TBC1-ENS01'}).rarity,'Ultra Rare');
 assert.equal(canonicalIssue({...pot,group:'Other'}).rarity,'Ultra Rare');
});
test('a repeated checklist synonym is harmless, conflicting listings still fail closed',()=>{
 const product=item(1,'Bitron (Starfoil)','SP18-EN001','Starfoil Rare','Star Pack VRAINS');
 const card={id:5,name:'Bitron',card_sets:['Starfoil','Starfoil Rare'].map(set_rarity=>({set_rarity,set_code:product.code,set_name:product.group}))};
 const key=printId('TCG',5,product.code,product.rarity);
 assert.equal(matches([card],[],[],[],[product]).prices[key][0],3.56);
 assert(!matches([card],[],[],[],[product,{...product,id:6}]).prices[key]);
});
test('regional expansions fail closed on missing, renamed, duplicate or wrong-language entries',()=>{
 const rows=Array.from({length:24},(_,i)=>['Subject '+i,'Super Rare',1,'AC14-DE'+String(i+1).padStart(3,'0'),{id:i+1}]);
 const p={name:'Yu-Gi-Oh! Advent Calendar ZEXAL Edition',market:'TCG',rows};
 const single=rows.map(([name],i)=>({idExpansion:1504,idProduct:i+10,name}));
 const guide=single.map(({idProduct})=>({idProduct,avg30:10}));
 const calc=(a=single,b=[p])=>completeReleases([],b,a,guide).direct;
 assert.equal(calc().size,24);
 assert.equal(calc().get('24|AC14-DE024|super rare')[0],10);
 assert.equal(calc(single.slice(1)).size,0);
 assert.equal(calc([single[0],...single.slice(0,23)]).size,0);
 assert.equal(calc([{...single[0],name:'Other'},...single.slice(1)]).size,0);
 assert.equal(calc(single,[p,p]).size,0);
 assert.equal(calc(single,[{...p,rows:rows.map(r=>[...r.slice(0,3),r[3].replace('-DE','-EN'),r[4]])}]).size,0);
});
test('a demo low is an estimate, calibrated only within the right expansion',()=>{
 const singles=Array.from({length:115},(_,i)=>({idExpansion:6990,idProduct:i+1,name:'Card '+i}));
 const guide=singles.map(({idProduct})=>({idProduct,avg30:idProduct<=8?.75:null,low:1}));
 const calc=arr=>completeReleases([],[],singles,arr).demos;
 assert.equal(calc(guide)['26DE|common|card 9'][0],.75);
 assert(!calc(guide)['26DE|common|card 1']);
 assert.equal(Object.keys(calc(guide.slice(1))).length,0);
});
test('an event month is never a card number by itself, and the Thank You Pack separates grades',()=>{
 const code=(n,d)=>actualNumber('OCG','2024-02','The Legend of Duelist Quarter Century — '+n+' (2024-02-0'+d+')',n,'Quarter Century Secret Rare');
 assert.equal(code('Dark Magician',3),'TD01-JP001');
 assert.equal(code('Blue-Eyes White Dragon',4),'TD02-JP001');
 assert.equal(code('Dark Magician',4),'2024-02');
 const model={guides:guides(),usd:1.07,jpy:170};
 assert(collectible(model,'TCG','TYP1-EN029','Super Rare').eur>collectible(model,'TCG','TYP1-EN029','Common').eur*4);
 assert(!collectible(model,'TCG','TYP1-EN029','Ultra Rare'));
});

test('a numbered issue without a passcode updates its printing and the containing product on each rebuild',()=>{
 const product={market:'TCG',name:'Trial promotional card',ref:'trial',date:'2022-01-03',
  rows:[['Special subject','Common',1,'TK-EN001']]};
 const k=listedId('TK-EN001','Common',product.name,'Special subject');
 const catalog=catalogRows([], [product], 2026);
 assert(catalog.codes.has(k));
 const calculate=quote=>{
  const data={prices:quote?{[k]:[null,quote]}:{},units:{},refs:{},hints:{},adjusted:{}};
  const model={guides:guides(),usd:1.07,jpy:170,year:2026,beta:{base:0},gem:.016};
  return valueCatalog(data,catalog,model,[product]);
 };
 const initial=calculate(null),observed=calculate(50),updated=calculate(80);
 assert(initial['e|'+k]>0);
 assert(!('e|'+k in observed));
 assert.equal(observed['p|trial'],50);
 assert.equal(updated['p|trial'],80);
 assert.deepEqual(calculate(null),initial);
});
