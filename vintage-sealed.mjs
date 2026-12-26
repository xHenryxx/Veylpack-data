// GPL-3.0-only. Loose packs, factory-sealed displays and blisters have
// different markets. Editorial ranges and supporting links in EVIDENCE.md.
import {unitId,positive} from './valuation.mjs';

export const reviewedSeals=new Map();
function line(region,name,kind,currency,lo,hi){
 const key=unitId(region,name,kind);
 if(reviewedSeals.has(key)||!positive(lo)||!positive(hi)||hi<lo)throw Error('Invalid sealed interval '+key);
 reviewedSeals.set(key,[lo,hi,currency]);
}

for(const [year,subject,lo,hi] of [
 [2002,'Summoned Skull',475,790],[2002,'Blue-Eyes White Dragon',515,930],
 [2002,'Lord of D.',300,680],[2002,'Black Skull Dragon',520,890],
 [2002,'Dark Magician',530,975],[2002,'Red-Eyes Black Dragon',615,1090],
 [2003,'Buster Blader',295,620],
 [2005,'Dark Magician Girl',345,690],[2006,'Hamon, Lord of Striking Thunder',190,390],
 [2007,'Destiny HERO - Plasma',200,330]
])line('TCG','Collectible Tins '+year+' - '+subject,'bundle','USD',lo,hi);
line('TCG','Champion Pack: Game Two','pack','USD',31,77);
line('OCG','Booster Pack Collectors Tin 2005','bundle','JPY',13700,35500);

// Japanese core sets, in yen. Shop bids inform the lower scenario,
// Japanese retail and comparable unopened sales the upper. A sealed
// display premium is not transferable to a loose or a searched pack.
const japanese=(name,kind,[lo,hi])=>line('OCG',name,kind,'JPY',lo,hi);
for(const [name,box,pack,twin] of [
 ['Soul of the Duelist',[92000,192000],[2350,5500]],
 ['Rise of Destiny',[74000,134000],[1450,3800]],
 ['Flaming Eternity',[52000,143000],[1220,3550]],
 ['The Lost Millennium',[82000,169000],[1960,4800]],
 ['Cybernetic Revolution',[161000,355000],[1950,4650]],
 ['Elemental Energy',[46000,115000],[1220,3400]],
 ['Shadow of Infinity',[88000,192000],[1610,4300]],
 ['Enemy of Justice',[23500,81000],[590,1960]],
 ['Power of the Duelist',[36500,78000],[680,1950]],
 ['Cyberdark Impact',[29500,68000],[650,1670]],
 ['Strike of Neos',[34000,79000],[650,1950]],
 ['Force of the Breaker',[33000,70000],[880,1740]],
 ['Tactical Evolution',[61000,141000],[1290,2700]],
 ["Gladiator's Assault",[35000,69000],[720,2100],[1280,4050]],
 ['Phantom Darkness',[31000,76000],[890,2580],[2020,5150]],
 ['Light of Destruction',[31000,79000],[1150,2650],[1440,4540]],
 ['The Duelist Genesis',[93000,224000],[1580,4880],[2880,8100]],
 ['Crossroads of Chaos',[82000,203000],[1550,4450],[2750,7950]],
 ['Crimson Crisis',[28900,59000],[690,1660],[1240,3470]],
 ['Raging Battle',[24800,51000],[550,1510],[1210,3510]],
 ['Ancient Prophecy',[23800,55600],[480,1590],[1080,3300]],
 ['Stardust Overdrive',[32000,62000],[590,1650],[1100,3640]],
 ['Absolute Powerforce',[11900,38200],[370,1230],[1170,3350]],
 ['The Shining Darkness',[26500,69900],[690,1830],[1220,3740]],
 ['Duelist Revolution',[15800,46200],[320,1270],[1040,3150]],
 ['Starstrike Blast',[21800,60700],[440,1510],[1130,3180]],
 ['Storm of Ragnarok',[18300,59300],[390,1390],[1090,3090]],
 ['Extreme Victory',[6700,23400],[220,980],[590,1700]],
 ['Generation Force',[6100,25800],[290,1050],[750,2170]],
 ['Photon Shockwave',[17400,49000],[430,1420],[910,2610]],
 ['Order of Chaos',[6700,21200],[180,930],[640,2250]],
 ['Galactic Overlord',[19800,52100],[320,1160]],
 ['Return of the Duelist',[4150,9400],[145,590]],
 ['Abyss Rising',[3820,7480],[145,520]],
 ['Cosmo Blazer',[3780,7100],[145,575]],
 ['Lord of the Tachyon Galaxy',[7450,21100],[210,720]],
 ['Judgment of the Light',[4650,9950],[160,670]],
 ['Shadow Specters',[4830,9700],[159,685]],
 ['Legacy of the Valiant',[7750,23400],[220,790]],
 ['Primal Origin',[21400,87000],[450,2150]],
 ['Ignition Assault',[8700,39500],[230,730]]
]){
 if(box)japanese(name,'box',box);
 if(pack)japanese(name,'pack',pack);
 if(twin)japanese(name+' 2-Pack Set','bundle',twin);
}

export function acceptsUnit(key,eur,guide,fx){
 const limit=reviewedSeals.get(key);
 if(!limit||positive(guide?.avg30)||positive(guide?.avg7))return true;
 const [low,,currency]=limit,rate=fx?.[currency];
 // An unwindowed average can include very old prices and ambiguous
 // regional releases. Only reject a large, independently supported
 // shortfall. No ceiling on high sales of scarce sealed material.
 return !positive(rate)||eur*rate>=low*.6;
}
