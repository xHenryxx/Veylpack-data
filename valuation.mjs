// GPL-3.0-only. Shared by the signed data publisher and the offline client.
// All model amounts are in EUR. Only the presentation layer rounds to cents.
export const positive=n=>Number.isFinite(n)&&n>0;
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const norm=s=>String(s??'').trim().normalize('NFKC').toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ');
export const label=s=>norm(s).replace(/""/g,'"').replace(/\s*:\s*/g,': ').replace(/[–—]/g,'-');
export const grade=s=>label(s).replace(/^starfoil$/,'starfoil rare').replace(/^cr$/,"collector's rare")
 .replace(/^(ultra|secret|rare) (red|blue|purple|green) rare$/,'$1 $2');
export const title=s=>label(s).replace(/\s*-?\s*booster (?:pack|box)$/,'').replace(/ booster$| box set$/,'');
export const version=s=>norm(s).replace(/ edition$/,'').replace(/^first$/,'1st');
export const numberOf=code=>String(code||'').normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').trim().toUpperCase();
// Some earlier local catalogues placed the event month in the collector
// number field. Use the actual number for both present and future offers.
export function actualNumber(region,code,set,name,g){
 const n=label(name);
 if(region==='OCG'&&code==='2024-02'&&grade(g)==='quarter century secret rare'){
  if(n==='dark magician'&&label(set)==='the legend of duelist quarter century - dark magician (2024-02-03)')return 'TD01-JP001';
  if(n==='blue-eyes white dragon'&&label(set)==='the legend of duelist quarter century - blue-eyes white dragon (2024-02-04)')return 'TD02-JP001';
 }
 return code;
}
export const printId=(region,id,code,g)=>(region==='OCG'?'ocg|':'')+[id,numberOf(code),grade(g)].join('|');
// Numbers are absent on some collectibles. A set-specific key prevents
// those issues from inheriting the base card's ordinary reference price.
export const looseId=(region,g,set,name)=>printId(region,'loose','~',g)+'|'+label(set)+'|'+label(name);
export function displayPiece(name){
 return /^(masterpiece series: platinum (blue-eyes white dragon|dark magician)|stainless steel card: dark magician girl)$/.test(label(name));
}
// RP01 and RP02 kept the original collector numbers. The 2020 copyright
// line identifies the later 2024/25 issues, not a 2020 product release.
export function retro(set,edition){
 const m=label(set).match(/^retro pack( 2)?(?: - (?:minibox(?: \/ blister)?|box) \([^)]*\b(2008|2009|2024|2025)\)| \((20(?:24|25)) reprint\)| \(2020 date reprint\))?$/);
 if(!m)return;
 const name='retro pack'+(m[1]||''),early=m[1]?'2009':'2008',late=m[1]?'2025':'2024';
 const year=edition==='ristampa'?late:edition==='originale'?early:edition||m[2]||m[3]||(/2020 date/i.test(set)?late:early);
 if(year!==early&&year!==late)return;
 return {year,listing:name+(year===late?' (2020 date reprint)':''),name};
}
// A checklist may divide a vending release by wave, magazine by month,
// or tin by character. Keep the collector number, artwork and grade in
// the key. Restrict changes of series name to the corresponding prefix.
function listingGroup(code,issue){
 // Stamped Day 2 cards. Only the YCS-specific award lists identify
 // the circuit. The mixed YCS / WCQ packet remains an estimate.
 if(/^25YC-ENP(?:0[1-9]|10)$/.test(code)&&issue.startsWith('ycs 2025-2026 - '))
  return 'yu-gi-oh! championship series 2025 prize cards';
 const wave=code.match(/^DT0([567])-EN\d{3}$/);
 if(wave&&new RegExp('^duel terminal '+wave[1]+'[ab]$').test(issue))return issue.slice(0,-1);
 if(/^LART-EN\d{3}$/.test(code)&&/^the lost art promotion(?: (?:20\d\d )?[a-z]| vol\.\d+| \(series\))?$/.test(issue))
  return 'the lost art promotion';
 if(/^JUMP-EN\d{3}$/.test(code)&&(/^shonen jump\b/.test(issue)||['limited edition 1','yu-gi-oh! duelist volume 16','yu-gi-oh! millennium world volume 4'].includes(issue)))
  return 'shonen jump magazine promos';
 const tin=code.match(/^CT(07|08|09|10)-EN\d{3}$/);
 if(tin){
  const y=2003+Number(tin[1]);
  if(issue.startsWith('collectible tins '+y+' wave ')||issue.startsWith(y+' collectible tins wave '))
   return y+' collectors tin'+(y===2012?'':'s');
 }
 if(/^[A-Z0-9]+-ENSP1$/.test(code))return issue.replace(/ premiere! promotional card$/,'');
 // These are the original checklists. Preserve '(2020 date reprint)'
 // when it is present in the product name or requested as an edition.
 if(/^LCKC-EN/.test(code)&&issue==='legendary collection kaiba mega pack')return 'legendary collection kaiba';
 if(/^YGLD-EN/.test(code)&&issue==="yugi's legendary decks")return 'king of games: '+issue;
 if(/^SDBE-EN/.test(code)&&issue==='saga of blue-eyes white dragon structure deck')return 'structure deck: saga of blue-eyes white dragon';
 if(/^SDLI-EN/.test(code)&&issue==='realm of light structure deck')return 'structure deck: realm of light';
 return issue;
}
export function listedId(code,g,set,name){
 return ['listed',numberOf(code),grade(g),label(set),label(name)].join('|');
}
export function qualifiedId(key,set,name,edition=''){
 const match=key.startsWith('ocg|')?null:retro(set,edition);
 let issue=match?.listing||label(set);
 if(/^\d+\|/.test(key)&&!match){
  const code=key.split('|')[1];
  issue=listingGroup(code,issue);
  if(edition==='2020'&&/^(?:SDBE|LCKC|YGLD|SDLI)-EN/.test(code)&&!issue.endsWith(' (2020 date reprint)'))
   issue=issue.replace('blue-eyes white dragon','blue eyes white dragon')+' (2020 date reprint)';
 }
 if(/^\d+\|(?:LOB|MRD|SRL|PSV|IOC|DCR)-EN\d+\|/.test(key)&&
    /^(legend of blue eyes white dragon|metal raiders|spell ruler|pharaoh's servant|invasion of chaos|dark crisis)$/.test(issue))
  issue+=' (worldwide english)';
 return key+'|'+issue+'|'+label(name);
}
// Distinguish a specific sealed tin from its annual assortment, a loose
// Mega Pack, a display or an entire case. No fuzzy matches on character names.
export function tinName(name){
 const n=label(name);
 const color=n.match(/^duelist pack collection tins? (200[89]|2010) - (blue|green|red|yellow|purple)$/);
 if(color)return 'duelist pack collection tin '+color[1]+' - '+color[2];
 const mega=n.match(/^(201[4-8]) mega-tins?(?: - |: | \[| )(.+?)(?:\]| tin)?$/);
 if(mega){
  const aliases={
   '2014':{'brotherhood of the fire fist - tiger king':'fire fist','fire fists':'fire fist','bujintei susanowo':'bujin'},
   '2016':{'kaiba':'kaiba & obelisk','yugi':'yugi & slifer'},
   '2017':{'kaiba':'seto kaiba','yugi':'yugi muto & yami yugi'},
   '2018':{'jaden':'jaden yuki','yusei':'yusei fudo'}
  };
  const id=mega[2].replace(/^"|"$/g,'');
  if(/\b(?:set of|case|mega.pack|display|packs?|booster|tins?)\b/.test(id))return;
  return mega[1]+' mega-tin - '+(aliases[mega[1]]?.[id]||id);
 }
 const edition=n.match(/^(?:booster pack collectors|collectible|collector's|exclusive) tins(?: exclusive)? (20\d\d)(?: wave [\d.]+)?(?: - |: )(.+?)(?: collectible tin| tin)?$/)
  ||n.match(/^(20\d\d) (?:exclusive )?(?:collectible tins(?: wave [\d.]+)? - |collectors? tin: (?:wave [\d.]+ - )?)(.+)$/);
 if(!edition)return;
 const exclusive=/\bexclusive\b/.test(n);
 const id=edition[2].replace(/^"|"$/g,'').replace(/^(?:white|red|yellow) - /,'');
 const aliases={
  '2002':{'b. skull dragon':'black skull dragon','red-eyes b. dragon':'red-eyes black dragon'},
  '2009':{'jack':'jack atlas','crow':'crow hogan','yusei':'yusei fudo','earthbound immortals':'earthbound immortal wiraqocha rasca'},
  '2011':{'no. 17 leviath dragon':'number 17: leviathan dragon','illumiknight':'number 10: illumiknight'}
 };
 return edition[1]+(exclusive?' exclusive':'')+' collectible tin - '+(aliases[edition[1]]?.[id]||id);
}
// Compare only catalogue spellings of the same symbol. Preserve numbers,
// language, edition, format, expansion and alternate-art descriptions.
export const printingName=s=>label(s).replace(/[☆★]/g,'').replace(/\bmaliss <([pqc])>/g,'maliss $1');
// An English Limited Pack can have two or three known treatments with
// identical collector number and rarity. Some issues only exist stamped.
export function limitedKey(code,g,name,logo=false,art=false){
 if(!/^2[56]LP-EN\d{3}$/.test(code)||!name)return;
 const alternate=art||/\(alternate artwork\)/i.test(name);
 const n=printingName(name).replace(/ \(alternate artwork\)/g,'');
 const stamped=logo||code==='25LP-EN000'||code==='26LP-EN001';
 return ['limited',code,grade(g),n,alternate?'alternate':stamped?'emblem':'plain'].join('|');
}
// Konami identifies the standard and extended Ultras with the same
// number. Only Starlights and serials are unambiguously extended.
export function magnificentKey(code,g,name){
 if(!name||!/^MAM[SO]-EN0(?:0[1-9]|1[0-8])$|^MAMO-EN0(?:19|20)$|^MAMS-EN12[0-5]$/.test(code))return;
 const n=printingName(name),base=n.replace(/ \(extended art\)$/,'');
 const special=Number(code.slice(-3))>18;
 const rarity=grade(g);
 if(!['ultra rare','starlight rare','grand master rare'].includes(rarity)||special&&rarity==='grand master rare')return;
 const extended=n!==base||special||rarity!=='ultra rare';
 return ['magnificent',code,rarity,base,extended?'extended':'plain'].join('|');
}
export function demoKey(code,g,name){
 if(!/^26DE-EN[A-L]\d{2}$/.test(code)||grade(g)!=='common'||!name)return;
 return '26DE|common|'+printingName(name);
}
export function tokenKey(code,g,name){
 if(!/^TKN3-EN00[1-9]$/.test(code)||grade(g)!=='common')return;
 const printed=['','grinder','skyblaster','moon','regenerating rose','sinister seed','double dude','phantasm','lamb','metal fiend'];
 if(printed[Number(code.at(-1))]+' token'===printingName(name))return 'token|'+code+'|common';
}
export function sheepKey(code,g,name){
 if(!/^TKN1-EN00[1-4]$/.test(code)||grade(g)!=='common')return;
 const color=['','blue','yellow','orange','pink'][Number(code.at(-1))];
 if(![color+' sheep token','token (card)','token'].includes(label(name)))return;
 return 'token|'+code+'|'+color;
}
// The guide sometimes receives a Japanese release before the public
// checklist. Match the sealed SKU independently. Individual cards must
// also pass the local collector-series and per-subject multiplicity checks.
// Expansion, sealed product IDs, guide row count, collector prefix,
// local row count when artwork variants are grouped by rarity.
export const japaneseIssues=new Map([
 ['beyond the brave',[6666,[898547,898548],167,'BETB-JP',134]],
 ['original artwork collection',[6786,[914108,914109],346,'YAC1-JP',286]],
 ['limit over collection: the heroes',[6508,[875182,875183],318,'LOCH-JP']],
 ['limit over collection: the rivals',[6512,[878070,878071],318,'LOCR-JP']],
 ['revolution booster: toon / witchcrafter / unchained',[6619,[893546,893547],129,'RV01-JP']],
 ['revolution booster: cubic / marincess / ghostrick',[6980,[925976,925979],129,'RV02-JP']],
 ["30th anniversary demon's pack",[6622,[893959],3,'VP26-JP']],
 ['world premiere pack 2026',[6641,[895923,895924],110,'WPP7-JP']],
 ['limited pack gx: ra yellow',[6667,[900269,900270],106,'LPG2-JP']],
 ['utility selection',[6690,[902559,902562],198,'UT01-JP']],
 ['original artwork duel set: yugi',[6984,[926419],49,'YAS1-JP']],
 ['original artwork duel set: joey',[6985,[926420],51,'YAS2-JP']],
 ['original artwork duel set: kaiba',[6986,[926421],52,'YAS3-JP']],
 ['magic ruler',[4931,[608814,608819],53,'MR-']],
 ["pharaoh's servant",[4929,[608812,608818],56,'PS-']],
 ['premium pack',[4940,[608886],10,'']],
 ['premium pack 2',[4935,[608885],8,'']]
]);
export const guideKey=(expansion,name,count,i)=>
 ['ocg','cm',expansion,printingName(name),count,i].join('|');

// The Asian-English LOB and MRD checklists have 126 and 144 entries.
// The Japanese originals have 61 and 84. Archive captions can conflate
// them. Resolve the print series before using an OCG pack price.
export function regionalPack(name,rows,locale){
 const clean=title(name).replace(/ \((?:international ocg|japanese)\)$/,'');
 if(!koreanDisplay(clean))return '';
 if(locale==='ae'||locale==='kr')return locale;
 if(!rows?.length)return '';
 if(rows.every(r=>/-KR?\d+$/.test(r[3])))return 'kr';
 if(rows.every(r=>/^(?:(?:LOB|MRD|MRL|PSV|LON|LOD|PGD|MFC|DCR)-|(?:IOC|AST)-AE)\d{3}$/.test(r[3])))return 'ae';
 return '';
}
export function localUnit(region,name,kind,edition){
 const series=region==='OCG'&&edition&&koreanDisplay(title(name).replace(/ \((?:international ocg|japanese)\)$/,''))&&/^(ae|kr)$/.test(edition);
 const set=series?name.replace(/ \((?:international ocg|japanese)\)$/i,''):name;
 return unitId(region,set,kind)+(edition?'|edition:'+edition:'');
}
export function japaneseTitle(name){
 const n=title(name);
 if(n==='tactical-try deck: evil★twin the kaito pair')return n.replace('★','');
 if(n==='starter deck 2014 enhancement')return 'starter deck 2014 enhancement pack';
 if(/^(?:premium pack(?: 2)?|magic ruler|pharaoh's servant) \(japanese\)$/.test(n))return n.slice(0,-11);
 if(/^(?:expert edition|duelist legacy) volume\.? ?[1-5]$/.test(n))return n.replace(/volume\.? ?/,'volume.');
 if(/^vol\. ?[1-7]$/.test(n))return n.replace('vol. ','vol.');
 if(/^deck[ -]build pack: /.test(n))return n.replace('deck build','deck-build').replace(': dark savers',': dark saviors');
 if(/^speed start deck (link|synchro) edition$/.test(n))return n.replace('deck ','deck: ');
 if(n==='booster sp: highspeed riders')return 'booster sp: high-speed riders';
 if(n==='yu-gi-oh! calbee chips')return 'yu-gi-oh! chips';
 if(n==='structure deck: lord of the magician')return 'structure deck: lord of magician';
 if(n==="structure deck: warrior's strike")return "structure deck: warriors' strike";
 return n;
}
// Equivalences depend on unit and region. Names that only differ by
// language, pack size, artwork or distribution remain separate.
const usPackNames=new Map([
 ['yu-gi-oh! the movie promo set','movie pack'],
 ['yu-gi-oh! world superstars','world superstars'],
 ['tournament pack: 1st season','tournament pack 1'],
 ['tournament pack: 2nd season','tournament pack 2'],
 ['tournament pack: 3rd season','tournament pack 3'],
 ['turbo pack: booster one','turbo pack'],
 ['war of the giants: round 2','battle pack 2: war of the giants - round 2'],
 ['yu-gi-oh! 3d bonds beyond time movie pack','3d bonds beyond time movie pack'],
 ['yu-gi-oh! the dark side of dimensions movie pack','the dark side of dimensions movie pack'],
 ["mcdonald's promotional cards","mcdonald's promo pack 1"],
 ["mcdonald's promotional cards 2","mcdonald's promo pack 2"],
 ["mcdonald's promo series 2","mcdonald's promo pack 2"],
 ["legendary collection 4 - mega-pack","legendary collection 4: mega pack"]
]);
const usBoxNames=new Map([
 ['premium gold: infinite gold mini-box set','premium gold: infinite gold - box (en, es, pt)'],
 ['duelist pack: special edition','duelist pack 1&2: special edition'],
 ['ghosts from the past','ghosts from the past box'],
 ['ghosts from the past: the 2nd haunting','ghosts from the past: the 2nd haunting box'],
 ['ghosts from the past: the 2nd haunting mini box','ghosts from the past: the 2nd haunting box'],
 ['magnificent maestros','magnificent maestros tuckbox'],
 ['magnificent maestros box','magnificent maestros tuckbox'],
 ['magnificent monsters','magnificent monsters box'],
 ['magnificent mavens','magnificent mavens box'],
 ['speed duel gx: midterm paradox','speed duel gx: midterm paradox mini box'],
 ['yu-gi-oh! advent calendar','advent calendar 2011'],
 ['yu-gi-oh! advent calendar zexal edition','advent calendar 2014'],
 ['yu-gi-oh! advent calendar (2018)','advent calendar 2018'],
 ['yu-gi-oh! advent calendar (2019)','advent calendar 2019'],
 ['yu-gi-oh! elemental hero collection 1','elemental hero collection 1'],
 ['yu-gi-oh! elemental hero collection 2','elemental hero collection 2'],
 ['yu-gi-oh! gx special edition','gx: special edition'],
 ["legendary collection 5d's","legendary collection 5d's: promo box"],
 ['the new challengers: super edition','the new challengers: special edition'],
 ['the new challengers: super edition box','the new challengers: special edition'],
 ['legendary collection: 25th anniversary edition box','legendary collection: 25th anniversary edition'],
 ["advent calendar 2018 collector's set","advent calendar 2018"],
 ["advent calendar 2019 collector's set","advent calendar 2019"],
 ['speed duel gx: midterm destruction mini box','speed duel gx: midterm destruction box'],
 ['speed duel gx: duelists of shadows mini box','speed duel gx: duelists of shadows box'],
 ['legendary arc-v decks:','legendary arc-v decks'],
 ['legendary modern decks:','legendary modern decks 2026'],
 ["legendary 5d's:","legendary 5d's decks"],
 ["legendary collection 3 - yugi's world","legendary collection 3"],
 ["legendary collection 4 - joey's world collector's set","legendary collection 4"],
 ["legendary collection 5d's collector set","legendary collection 5d's: promo box"],
 ["legendary decks ii collector's set","legendary decks ii"],
 ['duel overload box','duel overload'],
 ['duel devastator box','duel devastator']
]);
export function packageTitle(region,name,kind){
 const n=title(name);
 if(region==='OCG')return japaneseTitle(n);
 if(region!=='TCG')return n;
 if(kind==='deck'){
  if(n==='starter deck 2006')return 'gx starter deck 2006';
  if(n==='2-player starter deck: yuya & declan')return '2-player starter deck yuya & declan';
  if(n==="dinosaur's rage structure deck - special set")return "structure deck: dinosaur's rage special set";
  const structure=n.match(/^(.+) structure deck$/);
  if(structure)return 'structure deck: '+structure[1];
  if(n==='structure deck: marik (tcg)')return 'structure deck: marik';
  if(n==="starter deck: yu-gi-oh! 5d's")return "5d's starter deck 2008";
  if(n==="starter deck: yu-gi-oh! 5d's 2009")return "5d's starter deck 2009";
 }
 if(kind==='bundle'){
  if(usBoxNames.has(n))return usBoxNames.get(n);
  if(n==='gx next generation')return 'gx next generation: special edition';
  if(/^speed duel(?: gx)?: (duelists of shadows|midterm destruction|streets of battle city|battle city finals)$/.test(n))return n+' box';
  if(/^legendary collection (2: the duel academy years|3: yugi's world|4: joey's world)$/.test(n))return n.split(':')[0];
  if(/^the dark side of dimensions movie pack: (?:secret|special|gold) edition$/.test(n))return n;
  if(/^yu-gi-oh! the dark side of dimensions movie pack:? (?:secret|special|gold) edition$/.test(n))
   return n.slice(10).replace(/pack:? /,'pack: ');
  if(n==='hidden arsenal 5: steelswarm invasion: special edition')return 'hidden arsenal 5: special edition';
  if(/ special edition$/.test(n))return n.replace(/:? special edition$/,': special edition');
  if(n==='collectible tins 2012 wave 2.5')return '2012 collectible tin - prophecy destroyer';
  if(n==='2012 premium collection tin')return 'premium collection tin';
  if(n==='2013 zexal collection tin')return 'zexal collection tin';
  if(n==='2011 duelist pack tin')return 'duelist pack collection tin 2011';
  return tinName(n)||n;
 }
 if(kind==='pack'||kind==='box'){
  if(usPackNames.has(n))return usPackNames.get(n);
  if(/^speed duel: tournament pack \d+$/.test(n))return n.replace(':','');
  if(/^magnificent (?:monsters|maestros) - regular pack$/.test(n))return n.slice(0,-15);
  if(/^dark revelation volume [1-4]$/.test(n))return n.replace(' volume','');
  if(/^hidden arsenal (?:4: trishula's triumph|7: knight of stars)$/.test(n))return n.split(':')[0];
  if(n==='gold series')return 'gold series 1';
  if(n==='gold series 2009')return 'gold series 2';
  if(n==='gold series: haunted mine')return 'gold series 5: haunted mine';
  if(n==='premium pack (tcg)')return 'premium pack 1';
  if(n==='premium pack 2 (tcg)')return 'premium pack 2';
  if(/^(legend of blue[- ]eyes white dragon|metal raiders|spell ruler|pharaoh's servant|invasion of chaos|dark crisis) (?:booster (?:pack|box) )?\(?25th anniversary edition\)?$/.test(n))
   return n.replace('blue-eyes','blue eyes').replace(/ (?:booster (?:pack|box) )?\(?25th anniversary edition\)?$/,' (25th anniversary edition)');
  if(/^(201[4-8]) mega-tins? mega[- ]pack$/.test(n))return n.slice(0,4)+' mega-tin mega pack';
  if(/^2025 mega[- ]pack(?: mega pack)?$/.test(n))return '2025 mega-pack';
  const mega=n.match(/^legendary collection (2|3|4|5d's)(?::| -)?(?: the duel academy years| yugi's world| joey's world)? mega pack$/);
  if(mega)return 'legendary collection '+mega[1]+': mega pack';
 }
 return n;
}
export function unitId(region,name,kind){
 const n=packageTitle(region,name,kind);
 // The desktop treats these full starter kits as bundles. The publisher
 // lists the same SKU as a deck. Exclude decks-only packs and displays.
 if(region==='OCG'){
  if(kind==='bundle'&&n.startsWith('tactical-try deck: '))kind='deck';
  if(kind==='promo'&&/^(?:20th anniversary (?:legend|secret) selection|quarter century (?:anniversary|legendary) selection|duel academia selection|30th anniversary demon's pack|v jump edition(?: 2)?|limited edition 1[24])$/.test(n))kind='pack';
  if(kind==='pack'&&/^(?:original artwork duel set: (?:yugi|joey|kaiba)|quarter century duel set ".+")$/.test(n))kind='bundle';
 }
 if(region==='TCG'&&kind==='bundle'&&/^(?:speed duel starter decks: (?:destiny masters|duelists of tomorrow|match of the millennium|twisted nightmares|ultimate predators)|egyptian god deck: (?:slifer the sky dragon|obelisk the tormentor))$/.test(n))kind='deck';
 return (region==='OCG'?'ocg|':'')+n+'|'+kind;
}
// The early Korean core reprints used a different pack count from Japan.
// Keep the scope explicit so that later reissues never inherit this size.
export function koreanDisplay(name){
 return /^(legend of blue eyes white dragon|pharaoh's servant|magician's force|invasion of chaos|spell ruler|metal raiders|legacy of darkness|pharaonic guardian|dark crisis|ancient sanctuary|labyrinth of nightmare)$/.test(title(name))?40:0;
}
export function amount(pair,rate,unit='EUR'){
 if(!Array.isArray(pair))return null;
 const [usd,eur]=pair;
 const a=unit==='USD'?usd:eur,b=unit==='USD'?eur:usd;
 const other=positive(rate)&&positive(b)?(unit==='USD'?b*rate:b/rate):null;
 if(positive(a))return positive(other)?(a+other)/2:a;
 return positive(other)?other:null;
}
function comparison(a,model,key,weight=1){
 if(!a)return;
 const [lo,hi,unit,source]=a;
 const fx=unit==='USD'?model.usd:unit==='EUR'?1:model.jpy;
 if(!positive(lo)||!positive(hi)||!positive(fx)||hi<lo)return;
 return {kind:'estimate',method:'comparison',reference:key,source,eur:Math.sqrt(lo*hi)*weight/fx,band:a.slice(0,3)};
}
export function collectible(model,region,code,g,set,name,profile,hasPeer=false){
 const list=model.guides?.items;
 if(!list||!g||region==='MD')return;
 const full=numberOf(code);
 const setName=region+'|'+label(set)+'|';
 const key=(full?region+'|'+full:setName+label(name))+'|'+grade(g);
 // A historic insert retained the original number and is valued
 // separately when its specific sealed issue is known.
 const issue=full&&setName+full+'|'+grade(g);
 if(issue&&list[issue])return comparison(list[issue],model,issue);
 const demandFactor=(a,scale,bound)=>{
  const d=profile?.[0],w=Number.isFinite(d)?clamp((d-8)/scale,-bound,bound):0;
  return (a[1]/a[0])**w;
 };
 const demo=region==='TCG'&&demoKey(full,g,name);
 if(demo&&list['TCG|'+demo])return comparison(list['TCG|'+demo],model,'TCG|'+demo);
 const artKey=key+'|extended';
 if(list[artKey]&&/\(extended art\)$/i.test(name))return comparison(list[artKey],model,artKey);
 if(list[key]){
  const a=list[key];
  const tier=['foil20','foil25','foilpr','colour','movie-pool','ae-holo'].includes(a[3]);
  return comparison(a,model,key,tier?demandFactor(a,40,.2):1);
 }
 if(!full){
  const k=setName+'*|'+grade(g);
  return comparison(list[k],model,k);
 }
 // A specified family is weaker than a matched issue. Adjust the centre
 // within its interval using the card's public interest score.
 const prefix=full.split('-')[0];
 const locale=full.match(/-(JP|KR|SC|AE)/)?.[1];
 const candidates=locale?[prefix+'-'+locale+'*',prefix+'-*']:[prefix+'-*'];
 if(locale&&!hasPeer)candidates.push('*-'+locale+'*');
 for(const mask of candidates){
  const series=region+'|'+mask+'|'+grade(g),a=list[series];
  if(a)return comparison(a,model,series,demandFactor(a,18,.34));
 }
}
export function japaneseLimited(model,code,g,alternate,emblem){
 if(!/^2[56]LP-JP\d{3}$/.test(code)||!alternate&&!emblem)return;
 const key='OCG|'+code+'|'+(alternate?'alternate':'emblem')+'|'+grade(g);
 return comparison(model.guides?.items?.[key],model,key);
}
export function sealedGuide(model,region,name,kind,subject='',edition=''){
 const k=localUnit(region,name,kind,edition)+(subject?'|subject:'+label(subject):'');
 return comparison(model.guides?.unit?.[k],model,k);
}
export function family(g){
 if(/10000|starlight|20th|pharaoh|grand master/.test(g))return 'chase';
 if(/25th|quarter century|ghost|ultimate|collector/.test(g))return 'premium';
 if(/secret/.test(g))return 'secret';
 if(/ultra|platinum|gold/.test(g))return 'ultra';
 if(/super rare|super parallel/.test(g))return 'super';
 if(/short print|parallel|shatterfoil|starfoil|mosaic|millennium/.test(g))return 'variant';
 if(/rare/.test(g))return 'rare';
 return 'common';
}
export function vintage(year,now){
 const y=parseInt(year);
 if(!(y>=1996&&y<=now+1))return '?';
 const a=now-y;
 return a<2?'0':a<5?'2':a<10?'5':a<16?'10':a<21?'16':'21';
}
export function productType(name){
 if(label(name)==='exclusive pack')return 'promo';
 if(/^(?:tournament pack: (?:1st|2nd|3rd) season|(?:ots |speed duel:? |ultimate )?tournament pack [0-9]+|mcdonald's promotional cards(?: 2)?)$/i.test(name))return 'pack';
 if(usBoxNames.has(label(name)))return 'bundle';
 if(/(?:prize card|world championship.*prize|shonen jump championship|ycs prize|championship series.*prize)/i.test(name))return 'prize';
 if(displayPiece(name)||/\bduel set(?: 2)?$|with framed stamp set$/i.test(name))return 'bundle';
 if(/deck|starter|structure/i.test(name))return 'deck';
 if(/tin\b|box set|legendary collection|special edition|collector.s box/i.test(name))return 'bundle';
 if(/promo|jump|magazine|book|preview|tournament|sneak peek|lost art|league pack|pack vol\.|^duelist league(?! demo)|participation cards?$/i.test(name))return 'promo';
 return 'pack';
}
// A log-linear price index. Sparse interactions shrink to their parent cohorts.
// The same features and the same weights run on both sides of the data stream.
export const penalties=[0,24,8,7,10,18,18,15,12,10,12,18,12,24,2,1.5,2,5,
 8,8,12,12,12,18,9,15,14,18,25,12,3,7,14,8,18,18];
export function features(region,id,g,set,year,profile,now,volume,code){
 const f=family(g),a=vintage(year,now),t=productType(set);
 const [d,s]=profile||['?','?'];
 const issued=parseInt(year)||0,first=profile?.[region==='OCG'?4:3];
 const delta=issued&&first?Math.max(issued-first,0):null;
 const gap=delta==null?'?':supply(delta+1),book=supply(volume?.[region+'|'+set]);
 const type=profile?.[5]||'?',week=profile?.[6]??'?',prefix=String(code||'').split('-')[0];
 if(t==='prize')id='prize/'+id;
 return ['base','region:'+region,'family:'+f,'grade:'+g,'age:'+a,'class:'+t,'demand:'+d,'supply:'+s,
  'regionGrade:'+region+':'+g,'ageFamily:'+a+':'+f,'demandFamily:'+d+':'+f,'supplyFamily:'+s+':'+f,
  'ageClass:'+a+':'+t,'regionAge:'+region+':'+a,'set:'+region+':'+set,'setFamily:'+region+':'+set+':'+f,
  'card:'+id,'cardFamily:'+id+':'+f,
  'volume:'+book,'volumeGrade:'+book+':'+f,'year:'+issued,'yearGrade:'+issued+':'+f,
  'regionDemand:'+region+':'+d,'regionFocus:'+region+':'+f+':'+a,
  'new:'+gap,'recentCard:'+vintage(first,now),'demandAge:'+a+':'+d,'type:'+type,
  'typeGrade:'+type+':'+f,'prefix:'+region+':'+prefix,'cardMarket:'+id+':'+region,
  'setGrade:'+region+':'+set+':'+g,'supplyDemand:'+s+':'+d,'scarce:'+book+':'+gap,
  'interest:'+week,'productFamily:'+t+':'+f];
}
export function trophy(code){
 const prefix=String(code||'').split('-')[0];
 return /^(SJC|SJCS)$/.test(prefix)?'SJC':prefix==='YCSW'?'YCSW':null;
}
export function predict(model,region,id,g,set,year,profile,code){
 const collection=region==='TCG'&&trophy(code);
 const matched=collection&&(model.prizes?.[collection+'|'+g]||model.prizes?.[collection]);
 if(matched)return matched[0];
 const raw=cohort(model,region,id,g,set,year,profile,code);
 return territoryEstimate(model,region,id,g,profile,code,raw)?.eur??raw;
}
// Classic Korean boosters have different print volumes and price levels
// from Japan and the older Asian-English editions with the same title.
export function koreanClassic(code){
 return /^(?:(?:LOB|MRD|SRL|PSV)-K|(?:LON|LOD|PGD|DCR|MFC|IOC|AST)-KR)\d{3}$/.test(code);
}
export function archiveBase(model,id,g,profile,code){
 // Standardize the age and omit the aliased title before comparing a
 // card's fitted popularity to the median of this grade on the same scale.
 return cohort(model,'OCG',id,g,'',2004,profile,code);
}
export function territoryEstimate(model,region,id,g,profile,code,baseline){
 if(region!=='OCG'||!code||!g)return;
 const kr=koreanClassic(code)&&model.classicKR?.[g];
 if(kr){
  const [mid,base,count,...bins]=kr;
  const d=profile?.[0],local=Number.isInteger(d)&&bins[d>>1]||mid;
  const factor=clamp(archiveBase(model,id,g,profile,code)/base,.1,10);
  const simple=g==='common'||g==='short print';
  const eur=(simple?mid:local)*factor**(simple ? .08 : .25);
  return {kind:'estimate',method:'regional',source:'CM-KR',reference:'KR|vintage|'+g,peers:count,eur};
 }
 const terminal=code.match(/^((?:DT(?:0[1-9]|1[0-4])|DTC[1-4])-JP)\d{3}$/);
 const tactical=code.match(/^((?:TT01-JP[ABC]|TT02-JP[AB]))\d{2}$/);
 const scope=terminal?.[1]||tactical?.[1]||code.match(/^([A-Z0-9]+-(?:AEC(?=\d{2}$)|AE|SC|TC|KR))[A-Z]?\d+$/)?.[1];
 return regionalComparison(model,scope,g,baseline);
}
export function regionalComparison(model,scope,g,baseline){
 if(!scope)return;
 const ref='OCG|peer:'+scope+'|'+g,range=model.guides?.items?.[ref];
 if(!range)return;
 const peer=comparison(range,model,ref);
 if(!peer||!positive(baseline))return;
 // A family range sets a local scale, not a single price for all cards.
 // Retain log variation from the individual prediction and then account
 // for collation and edition at the point where they are actually known.
 const weight=clamp(Math.log(range[1]/range[0])*.25,.35,.7);
 return {...peer,method:'regional',eur:peer.eur*clamp(baseline/peer.eur,.15,7)**weight};
}
function cohort(model,region,id,g,set,year,profile,code){
 const v=features(region,id,g,set,year,profile,model.year,model.volume,code);
 let log=0;
 for(const k of v)log+=model.beta[k]||0;
 return Math.exp(log);
}
export function demand(week,views){
 // Weekly page views are interest, not sales. Smooth with lifetime interest.
 const w=Number(week),v=Number(views);
 if(!Number.isFinite(w)&&!positive(v))return '?';
 return clamp(Math.floor(Math.log2(1+Math.max(0,w||0)+Math.sqrt(Math.max(0,v||0)))),0,15);
}
export const supply=count=>positive(count)?Math.min(7,Math.floor(Math.log2(count))):'?';
export function printWeight(model,g,mean,pool,edition,age,alt,logo){
 // Pull mass is a proxy for scarcity, not a purported print-run count.
 let factor=1;
 const f=family(g),typical=model.odds?.[f];
 if(positive(mean)&&positive(pool)&&positive(typical)){
  const ratio=typical/(mean/pool);
  factor*=clamp(ratio**.2,.62,1.9);
 }
 if(edition==='1st')factor*=model.first?.[age]||model.first?.all||1;
 if(alt||logo)factor*=model.alternate||1;
 return factor;
}
// Only dated, public shop offers go here. Ticket rewards have no cash market.
export const digitalOffers=[
 [/^1st anniversary bundle$|^2nd anniversary bundle: ur card bundle$/,3000],
 [/^2nd anniversary bundle: mate bundle$/,1000],
 [/^3rd anniv.*30 packs/,3600],[/^3rd anniv.*deluxe mate/,1200],
 [/^4th anniversary celebration: .*mate bundle$/,1400],
 [/^4th anniversary celebration: .*dark magician/,1800],
 [/^4th anniversary celebration: .*(k9|duel field)/,3000],
 [/^yu-gi-oh! card game 25th anniversary set$/,2500],
 [/^road to worlds! 2026 branded deluxe mate/,3000],[/^road to worlds! 2026 branded collection/,1600],
 [/^evil.?(?:twin) accessory bundle/,2500],[/^dracotail accessory bundle/,1500],
 [/^100 million downloads celebration bundle/,3000],[/^darklord collection bundle/,1800],
 [/^shaddoll collection bundle/,1600],[/^"melffy" duel field bundle/,3000],
 [/^"light and darkness ritual" accessory bundle/,1600],
 [/^(ash blossom & joyous spring|lightning storm|solemn judgment|infinite impermanence|forbidden droplet|nibiru, the primal being|triple tactics talent|effect veiler|ghost belle & haunted mansion|ghost ogre & snow rabbit) set$/,750],
 [/^mulcharmy fuwalos gem pack bundle|^gem pack 60 \+/,60],
 [/^konami games store gem offer - ghost mourner/,63],[/^gem pack 285 \+/,285]
];
export const shopPrice=name=>digitalOffers.find(([pattern])=>pattern.test(label(name)))?.[1];
// These four bundles have published EUR prices of their own.
export function paidOffer(name){
 const n=label(name);
 if(/^gem pack 285 \+/.test(n))return 4.89;
 if(/^(mulcharmy fuwalos gem pack bundle|gem pack 60 \+|konami games store gem offer - ghost mourner)/.test(n))return 1.19;
}
export const gemEUR=79.99/4950;
export const masterMeans={'MD N':3.85,'MD R':3.35,'MD SR':.60,'MD UR':.20};
export function cardGems(rarity,finish,means=masterMeans){
 // Allocate 1/4 of a Master Pack to each rarity. Normalize finish scarcity
 // such that summing over the actual odds still costs exactly 100 gems.
 const g=String(rarity||'').toUpperCase().replace(/^MD /,'').replace(/^(NORMAL|COMMON)$/,'N')
  .replace(/^SUPER RARE$/,'SR').replace(/^ULTRA RARE$/,'UR').replace(/^RARE$/,'R');
 const n=means['MD '+g];
 if(!positive(n))return 100/8;
 const premium=g==='SR'||g==='UR',glossy=premium?.09:.10,royal=premium?.01:0;
 const ratio=/royal/i.test(finish)&&royal?Math.sqrt(.9/royal):/glossy/i.test(finish)?Math.sqrt(.9/glossy):1;
 const weight=.90+Math.sqrt(.90*glossy)+Math.sqrt(.90*royal);
 return 25/n*ratio/weight;
}
export function acquisition(gems,method,unitPrice=gemEUR){
 return {kind:'acquisition',method,source:'MD',gems,eur:gems*unitPrice};
}

export function sealedSignal(model,key,estimate){
 const signal=model.signals?.[key];
 if(!signal||!positive(estimate?.eur))return estimate;
 const [indicative,level,peers,id]=signal;
 if(!positive(indicative))return estimate;
 // Log-space pooling with a tighter cap on unconfirmed asking lows.
 const [limit,weight]=level==='supported'?[40,.90]:level==='trend'?[25,.78]:[8,.44];
 const ratio=clamp(indicative/estimate.eur,1/limit,limit);
 return {eur:estimate.eur*ratio**weight,source:'CM:'+id,method:'calibrated-'+level,reference:key,peers};
}
// Fit a dated sealed-price reference independently of individual cards.
// Subgroups are deliberately broad. Small families shrink towards the
// physical format, issue year, region and the global sealed market.
export function sealedFamily(name){
 const n=title(name);
 if(/tin\b/.test(n))return 'tin';
 if(/structure deck|structure pack/.test(n))return 'structure';
 if(/starter deck|starter box/.test(n))return 'starter';
 if(/duelist pack\b/.test(n))return 'duelist';
 if(/speed duel/.test(n))return 'speed';
 if(/premium pack/.test(n))return 'premium';
 if(/quarter century|rarity collection|legendary collection|gold series|premium gold|maximum gold/.test(n))return 'collectible';
 if(/tournament pack|turbo pack|champion pack|ots pack|prize|world championship|sneak peek|league pack|participation/.test(n))return 'event';
 if(/special edition|super edition|advance edition|deluxe edition|power-up/.test(n))return 'special';
 if(/legendary|box set|collection box|collector|duel set/.test(n))return 'collection';
 if(/anniversary|25th|reprint/.test(n))return 'reprint';
 if(/movie|theater|animation|anime|dragon of legend/.test(n))return 'screen';
 if(/battle pack|hidden arsenal|duel terminal|deck build|theme pack/.test(n))return 'side';
 return 'regular';
}
export const unitPenalty=[0,5,1.5,4,3,7,9,10,5,8,7,9,12,10,10,15,20];
export function unitFeatures(region,kind,name,year,now){
 const category=sealedFamily(name),a=vintage(year,now);
 const y=a==='?'?'?':Number.parseInt(year);
 const span=a==='?'?'?':Math.floor((now-y)/3);
 const premium=label(name).includes('1st edition')?'first':'standard';
 const letter=kind==='pack'||kind==='box'?'booster':kind;
 const band=y>=2023?'recent':y>=2015?'modern':y>=2008?'mid':y>=1996?'early':'?';
 return ['base','region:'+region,'unit:'+kind,'format:'+region+kind,
   'age:'+a,'date:'+y,'stage:'+span,'countryAge:'+region+a,
   'series:'+category,'group:'+letter+category,'origin:'+region+category,
   'unitAge:'+kind+a,'shape:'+kind+region+a,'seriesAge:'+category+band,
   'formatYear:'+letter+y,'era:'+region+letter+band,'edition:'+premium];
}
export function sealedPrior(model,region,kind,name,year){
 const beta=model.packBeta;
 if(!beta||!['pack','box','bundle','deck'].includes(kind))return;
 const y=year||label(name).match(/\b(?:19[89]\d|20\d\d)\b/)?.[0];
 const x=unitFeatures(region,kind,name,y,model.year);
 return Math.exp(clamp(x.reduce((s,k)=>s+(beta[k]||0),0),-4,9));
}
// Geometric pooling limits the impact of a single chase card.
export function referenceUnit(model,region,kind,year,count,contents,packPrice,boxSize,name=''){
 const a=vintage(year,model.year),type=region+'|'+kind;
 const own=model.units?.[type+'|'+a],all=model.units?.[type],jp=region==='OCG';
 const anchor=jp?((parseInt(year)>=2026?198:parseInt(year)<=2022?165:176)/model.jpy):4.49/model.usd;
 const shelf=kind==='deck'?(jp?1320/model.jpy:11.99/model.usd):anchor;
 if(kind==='box'&&positive(packPrice)&&positive(boxSize)){
  const scale=model.display?.[region]||1;
  return {eur:packPrice*boxSize*scale,method:'sealed-display',peers:model.displayCount?.[region]||0};
 }
 if(kind==='promo'||kind==='prize'){
  if(positive(contents))return {eur:contents,method:'contents',peers:0};
 }
 let retail=shelf;
 if(kind==='pack'&&positive(count))retail*=clamp((count/(jp?5:9))**.45,.5,2);
 if(kind==='bundle')retail=positive(contents)?contents:anchor*Math.max(1,(count||24)/(jp?5:9));
 if(kind==='box')retail=anchor*(boxSize||(jp?30:24));
 const base=all?Math.sqrt(all[0]*retail):retail;
 const w=own?own[1]/(own[1]+4):0;
 const broad=w?Math.exp(w*Math.log(own[0])+(1-w)*Math.log(base)):base;
 const fitted=name&&sealedPrior(model,region,kind,name,year);
 const share=kind==='pack'||kind==='box'?.75:1;
 const prior=positive(fitted)?fitted**share*broad**(1-share):broad;
 const weight=!positive(contents)?0:kind==='bundle'?.78:kind==='deck'?.46:kind==='pack'?.28:.65;
 const ratio=kind==='bundle'?[.15,8]:kind==='deck'?[.25,4]:[.2,5];
 return {eur:weight?prior*clamp(contents/prior,...ratio)**weight:prior,
  method:weight?'composition+cohort':own||all?'sealed-cohort':'retail-analogue',peers:(own||all)?.[1]||0};
}
