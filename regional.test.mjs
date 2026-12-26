import test from 'node:test';
import assert from 'node:assert/strict';
import {matches,japaneseExpansions} from './pricing.mjs';
import {refineFinishes} from './peers.mjs';
import {guides} from './comparables.mjs';
import {serialPeers} from './regional.mjs';
import {magnificentKey,limitedKey,sheepKey,unitId,looseId,printId,collectible,japaneseLimited} from './valuation.mjs';

test('closed Japanese volume and vending machine checklists can identify unnumbered issues',()=>{
 const rows=Array.from({length:10},(_,i)=>['Unit '+i,'Common',1,'',{id:i+1}]);
 const singles=rows.map(([name],i)=>({name,idExpansion:5770,idProduct:i+10}));
 const guide=singles.map(({idProduct})=>({idProduct,avg30:idProduct}));
 const get=(name,region,list=singles,sealed=[])=>matches([],list,sealed,guide,[],[{name,region,market:'OCG',rows}]).prices;
 const k=looseId('OCG','Common','Booster 1','Unit 1');
 assert.equal(get('Booster 1','jp')[k][1],11);
 assert(!get('Booster 1','kr')[k]);
 assert(!get('Booster 2','jp')[k]);
 assert(!get('Booster 1','jp',singles.slice(0,8))[k]);
 assert(!get('Booster 1','jp',[...singles,{...singles[1],idProduct:100}])[k]);
 const volume=get('Vol.1','jp',singles,[{name:'Vol. 1 Booster Box',idExpansion:5770,idCategory:42}]);
 assert.equal(volume[looseId('OCG','Common','Vol.1','Unit 1')][1],11);
});
test('local punctuation aliases still need a Japanese-only expansion and matching checklist',()=>{
 const rows=Array.from({length:10},(_,i)=>['Live☆Twin '+i,'Rare',1,'XY-JP00'+i,{id:i+1}]);
 const singles=rows.map(([s],i)=>({name:s.replace('☆',''),idExpansion:524,idProduct:i+10}));
 const guide=[{idProduct:12,avg:2},{idProduct:100,avg:9}];
 const sealed=[{idExpansion:524,idProduct:100,idCategory:6,name:'Deck Build Pack: Test Booster'}];
 const p={market:'OCG',rows,region:'jp',name:'Deck-Build Pack: Test'};
 const get=products=>matches([],singles,sealed,guide,[],products);
 const k=printId('OCG',3,'XY-JP002','Rare');
 assert.equal(get([p]).prices[k][1],2);
 assert.equal(get([p]).units[unitId('OCG',p.name,'pack')],9);
 assert(!get([p,{...p,market:'TCG'}]).prices[k]);
});
test('the 2025 and 2026 attendance gifts require both the listing and the named card',()=>{
 const c={id:71413901,name:'Breaker the Magical Warrior',card_sets:[]};
 const x={name:c.name,idProduct:845896,idExpansion:2622};
 const get=list=>matches([c],list,[],[{idProduct:x.idProduct,avg30:50}],[]).prices;
 const key=printId('TCG',c.id,'2025-FRP01','Secret Rare');
 assert.deepEqual(get([x])[key],[null,50]);
 assert(!get([{...x,idExpansion:765}])[key]);
 assert(!get([{...x,name:'Mirror Force'}])[key]);
 assert(!get([x,{...x,idProduct:9}])[key]);
});
test('the logo and alternate art have separate markets even within one collector number and finish',()=>{
 const code='26LP-EN005',g='Secret Rare',name='Yummy★Snatchy';
 const c={id:1,name,card_sets:[{set_name:'Limited Pack World Championship 2026',set_code:code,set_rarity:g}]};
 const rows=['Secret Rare','Emblazoned Secret Rare','Emblazoned Alternate Art','unrelated'].map((suffix,id)=>({
  id:id+1,code,rarity:g,group:c.card_sets[0].set_name,label:'YummySnatchy ('+suffix+')',prices:[['Normal',id+1]]}));
 const {prices}=matches([c],[],[],[],rows);
 assert.equal(prices[limitedKey(code,g,name)][0],1);
 assert.equal(prices[limitedKey(code,g,name,true)][0],2);
 assert.equal(prices[limitedKey(code,g,name+' (alternate artwork)',true)][0],3);
 assert(!limitedKey('26LP-JP005',g,name,true));
 assert(!matches([c],[],[],[],[...rows,rows[0]]).prices[limitedKey(code,g,name)]);
 assert.equal(limitedKey('25LP-EN000',g,'Exodia'),limitedKey('25LP-EN000',g,'Exodia',true));
});
test('do not mix up tokens, prize cards or Japanese stamp treatments',()=>{
 assert(!sheepKey('TKN1-EN002','Common','Blue Sheep Token'));
 assert.equal(sheepKey('TKN1-EN004','Common','Pink Sheep Token'),sheepKey('TKN1-EN004','Common','Token (card)'));
 const model={guides:guides(),usd:1.2,jpy:180};
 const stamp=japaneseLimited(model,'26LP-JP002','Secret Rare',false,true);
 const alternate=japaneseLimited(model,'26LP-JP002','Secret Rare',true,true);
 assert(stamp.eur<alternate.eur);
 assert(!japaneseLimited(model,'26LP-JP002','Secret Rare',false,false));
 assert(!japaneseLimited(model,'26LP-JP002','Ultra Rare',true,true));
 assert(collectible(model,'TCG','PT02-EN001','Ultra Rare','','').eur>1000);
 assert(!collectible(model,'TCG','PT02-EN002','Common','',''));
});

test('serial, extended, Starlight and ordinary Ultras never borrow each other’s price',()=>{
 const code='MAMO-EN001',name='Example',group='Magnificent Monsters';
 const grades=['Ultra Rare','Starlight Rare','Grand Master Rare'];
 const c={id:1,name,card_sets:grades.map(set_rarity=>({set_name:group,set_code:code,set_rarity}))};
 const offers=['',' (Extended Art)',' (Starlight Rare)  (Extended Art)',' (GMR)'].map((suffix,i)=>
  ({code,group,id:i+100,label:name+suffix,rarity:grades[Math.max(i-1,0)],prices:[['1st Edition',10**i]]}));
 const calc=a=>matches([c],[],[],[],a).prices;
 const result=calc(offers);
 assert.equal(result[magnificentKey(code,grades[0],name)][0],1);
 assert.equal(result[magnificentKey(code,grades[0],name+' (extended art)')][0],10);
 assert.equal(result[magnificentKey(code,grades[1],name)][0],100);
 const serial=magnificentKey(code,grades[2],name);
 assert.equal(result[serial][0],1000);
 assert(!calc(offers.slice(0,3))[serial]);
 assert(!calc([{...offers[3],label:name+' (Graded)'}])[serial]);
 assert(!calc([{...offers[3],group:'Magnificent Maestros'}])[serial]);
 assert(!magnificentKey('MAMS-EN120',grades[2],name));
 assert(!magnificentKey('MAMO-EN001',grades[0],name).includes('extended'));
});
test('four indistinguishable guide entries are a comparison only, independent of price or product order',()=>{
 const cards=[],singles=[],guide=[];
 for(let i=1;i<=7;i++){
  const name='Unit '+i,set_code='MAMO-EN00'+i;
  cards.push({id:i,name,card_sets:[{set_rarity:'Grand Master Rare',set_code,set_name:'Magnificent Monsters'}]});
  for(const [j,avg30] of [1,i===7?105:1000,100,35].entries()){
   const idProduct=10*i+j;
   singles.push({name,idExpansion:6590,idProduct});
   guide.push(j===1&&i===6?{idProduct,low:1050}:{idProduct,avg30});
  }
 }
 const {serials,prices}=matches(cards,singles,[],guide,[]);
 assert.equal(Object.keys(prices).length,0);
 assert.deepEqual(serials,serialPeers(cards,singles.reverse(),guide.reverse()));
 assert.equal(Object.keys(serials).length,6);
 assert.equal(serials['TCG|MAMO-EN006|grand master rare'][3],'gmrOffers');
 const value=collectible({guides:{items:serials}},'TCG','MAMO-EN001','Grand Master Rare');
 assert.equal(value.kind,'estimate');
 assert(Math.abs(value.eur-1000)<.1);
 assert(!serialPeers(cards,singles.filter(x=>x.idProduct!==11),guide)['TCG|MAMO-EN001|grand master rare']);
});
test('regional Pharaoh and promotional foil prices stay provisional with an unspecified finish',()=>{
 const name='Example',code='MAMA-EN104',group='Magnificent Mavens';
 const rows=[[name,"Pharaoh's Rare",1,code,{id:5}]];
 const items=['Ultra','Secret'].map((x,i)=>({code,group,label:name+' ('+x+" Pharaoh's Rare)",rarity:x+" Pharaoh's Rare",id:12+i,prices:[['1st Edition',i?400:100]]}));
 const key=printId('TCG',5,code,rows[0][1]);
 const calc=a=>matches([],[],[],[],a,[{name:group,market:'TCG',rows}]);
 assert.equal(calc(items).hints[key],200);
 assert.equal(calc(items.slice(0,1)).hints[key],100);
 assert(!calc(items).prices[key]);
 assert(!calc([{...items[0],group:"King's Court"}]).hints[key]);
 const exact=calc([...items,{...items[0],label:name,rarity:rows[0][1]}]);
 assert.equal(exact.prices[key][0],100);
 assert(!exact.hints[key]);
});

test('demo modules and tokens require their own expansion and unique identity',()=>{
 const demos=Array.from({length:115},(_,i)=>({idProduct:i+10,idExpansion:6990,name:i<2?'Duplicate':'Demo '+i}));
 const list=[...demos,{idProduct:1,idExpansion:1257,name:'Grinder Token'}];
 const guide=list.map(x=>({idProduct:x.idProduct,avg30:10}));
 const row={label:'Token: Grinder Golem',rarity:'Common',code:'TKN3-EN001',group:'Yu-Gi-Oh! Tokens',prices:[['Unlimited',4]],id:111};
 const get=(l,c)=>matches([],l,[],guide,[c]).prices;
 const result=get(list,row);
 assert.equal(result['26DE|common|demo 2'][1],10);
 assert(!result['26DE|common|duplicate']);
 assert(!get(list.slice(1),row)['26DE|common|demo 2']);
 assert.deepEqual(result['token|TKN3-EN001|common'],[4,10]);
 assert(!get(demos,{...row,code:'TKN3-EN002'})['token|TKN3-EN002|common']);
});

test('only non-token names count as evidence for an unmarked Japanese expansion',()=>{
 const name='Numbered Gift';
 const rows=Array.from({length:6},(_,i)=>['Unit '+i,'Common',1,'NE-JP00'+i,{id:i+10}]);
 for(let i=0;i<8;i++)rows.push(['Token (Artist '+i+')','Common',1,'NE-JPT0'+i,{id:i+50}]);
 const product={market:'OCG',region:'jp',name,rows};
 const sealed=[{idCategory:6,idExpansion:754,idProduct:45,name:name+' Booster'}];
 const singles=rows.map(([t],i)=>({idExpansion:754,name:i<6?t:'Token (OCG)',idProduct:200+i}));
 const find=(s,pr=[product])=>japaneseExpansions([],s,sealed,[],pr).get('numbered gift');
 assert.equal(find(singles),754);
 assert(!find(singles.slice(1)));
 assert(!find(singles,[product,{name,market:'TCG',rows:[]}]));
 assert(!find(singles,[product,{name,market:'OCG',region:'kr',rows:[]}]));
 const res=matches([],singles,sealed,singles.map(x=>({...x,avg30:10})),[],[product]);
 assert.equal(Object.keys(res.prices).length,6);
});
test('seven Japanese treatments are peers only, even when every identifier has a sale',()=>{
 const name='Foil Edition',code='TEST-JP001';
 const grades=['Ultimate Rare','Secret Rare','Extra Secret Rare','Quarter Century Secret Rare',
  'Collector’s Rare','Ghost Rare','Super Rare'];
 const rows=grades.map(g=>['Card A',g,1,code,{id:47,artId:1}]);
 const sealed=[{idCategory:6,idExpansion:712,idProduct:100,name:name+' (OCG) Booster'}];
 const singles=grades.map((_,i)=>({idExpansion:712,name:'Card A',idMetacard:42,idProduct:440+i}));
 const prices=singles.map((x,i)=>({idProduct:x.idProduct,avg30:[1,3,7,9,10,20,90][i]}));
 const run=(r=rows,s=singles)=>matches([],s,sealed,prices,[],[{market:'OCG',region:'jp',name,rows:r}]);
 const res=run();
 assert.deepEqual(res.prices,{});
 assert.equal(res.finishes.length,1);
 const keys=res.finishes[0].rows.map(x=>x.key);
 const catalog={codes:new Map(keys.map(k=>[k,{set:name,year:2024}])),levels:{}};
 const estimates=refineFinishes(res,catalog,{year:2026,usd:1.07,beta:{},volume:{}});
 assert.equal(Object.keys(estimates).length,7);
 assert(Object.values(estimates).every(([value,,,tag,size])=>value>0&&tag==='checklist'&&size===7));
 assert(estimates[printId('OCG',47,code,grades[3])][0]>estimates[printId('OCG',47,code,grades[6])][0]);
 assert(!run(rows.slice(1)).finishes.length);
 assert(!run([...rows.slice(0,6),rows[0]]).finishes.length);
 assert(!run([...rows.slice(1),[...rows[0].slice(0,4),{id:47,artId:9}]]).finishes.length);
 assert(!run(rows,[...singles.slice(1),singles[3]]).finishes.length);
 assert(!run(rows.map(row=>[...row.slice(0,3),'TEST-KR001',row[4]])).finishes.length);
});
test('inserts and trophy comparisons only apply to the designated region and finish',()=>{
 const model={guides:guides(),usd:1.07,jpy:170};
 assert(collectible(model,'OCG','JMP-001','Ultra Rare','','').eur<30);
 assert(!collectible(model,'TCG','JMP-001','Ultra Rare','',''));
 assert(collectible(model,'TCG','YCSW-EN011','Ultra Rare','','').eur>6000);
 assert(!collectible(model,'TCG','YCSW-EN011','Super Rare','',''));
});

test('sealed aliases distinguish retail SKU, territory and booster size',()=>{
 const cm=[
  [6,'Tournament Pack 2 Booster',29],
  [6,'3D Bonds Beyond Time Movie Pack Booster',12],
  [37,'Magnificent Maestros Tuckbox',19],
  [42,'Magnificent Maestros Booster Box',190],
  [6,'Magnificent Maestros Booster',4],
  [36,'Egyptian God Deck: Slifer the Sky Dragon',7],
  [28,'Speed Duel Starter Decks: Match of the Millennium',38],
  [37,'Advent Calendar 2011',80],
  [37,'Advent Calendar 2014',65],
  [37,'GX Special Edition',45],
  [37,'Magnificent Maestros Case (4 Displays)',730]
 ].map(([idCategory,name,avg],i)=>({idCategory,name,idExpansion:200+i,idProduct:105+i,avg}));
 const us=['Magnificent Maestros Box','Magnificent Maestros Display','Speed Duel: Trials of the Kingdom Booster Box',
  'Egyptian God Deck: Slifer the Sky Dragon [Unlimited Edition]','Ghosts From the Past Box [1st Edition]',
  'Ghosts From the Past Box Display [1st Edition]','Yu-Gi-Oh! The Movie Promo Set Booster Pack']
  .map((label,id)=>({label,id,group:label,prices:[['Normal',10+id]]}));
 const {units}=matches([],[],cm,cm,us);
 const take=(name,kind,market='TCG')=>units[unitId(market,name,kind)];
 assert.equal(take('Tournament Pack: 2nd Season','pack'),29);
 assert(!take('Tournament Pack: 2nd Season','pack','OCG'));
 assert.equal(take('Yu-Gi-Oh! 3D Bonds Beyond Time Movie Pack','pack'),12);
 assert.equal(take('Magnificent Maestros — Regular Pack','pack'),4);
 assert.equal(take('Magnificent Maestros','bundle'),19);
 assert.equal(take('Magnificent Maestros','box'),190);
 assert(!take('Magnificent Maestros — Bonus Pack','pack'));
 assert.equal(take('Egyptian God Deck: Slifer the Sky Dragon','bundle'),7);
 assert.equal(take('Speed Duel Starter Decks: Match of the Millennium','bundle'),38);
 assert.equal(take('Yu-Gi-Oh! Advent Calendar','bundle'),80);
 assert.equal(take('Yu-Gi-Oh! Advent Calendar ZEXAL Edition','bundle'),65);
 assert.equal(take('Yu-Gi-Oh! GX Special Edition','bundle'),45);
 assert.equal(units['usd|magnificent maestros tuckbox|bundle'],10);
 assert.equal(units['usd|speed duel: trials of the kingdom|box'],12);
 assert.equal(units['usd|egyptian god deck: slifer the sky dragon|deck|edition:unlimited'],13);
 assert.equal(units['usd|ghosts from the past box|bundle|edition:1st'],14);
 assert.equal(units['usd|movie pack|pack'],16);
 assert(!Object.keys(units).some(x=>/display|case/.test(x)));
});

test('movie estimates keep the extended Ultra separate from the standard and prismatic editions',()=>{
 const model={guides:guides(),usd:1.07,jpy:170};
 const amount=(name,g='Ultra Rare')=>collectible(model,'OCG','MVB1-JP001',g,'',name).eur;
 const basic=amount('Obelisk'),art=amount('Obelisk (extended art)');
 assert(art>2*basic);
 assert(amount('Obelisk (extended art)','Prismatic Secret Rare')>art);
 assert.equal(collectible(model,'TCG','MVB1-JP001','Ultra Rare','','Obelisk'),undefined);
});
