// GPL-3.0-only. US commercial units with a separate product-group label.
// Choose a key only when BOTH the whole item and its enclosing release agree.
import {label,unitId,version} from './valuation.mjs';

const exact=[
 // product id, release, commercial unit, Veylpack title, type
 [262135,'Structure Deck: Realm of the Sea Emperor','Realm of the Sea Dragon Structure Deck','Structure Deck: Realm of the Sea Emperor','deck'],
 [149407,"Collector's Boxes","Kaiba's Collector Box","Kaiba's Collector Box",'bundle'],
 [70754,'Judgment of the Light','Judgment of the Light - Deluxe Edition Monster Box','Judgment of the Light: Deluxe Edition','bundle'],
 [83370,'Primal Origin','Primal Origin Deluxe Edition','Primal Origin: Deluxe Edition','bundle'],
 [96141,'Secrets of Eternity','Secrets of Eternity: Super Edition Box','Secrets of Eternity: Super Edition','bundle'],
 [631893,'2025 Mega-Pack','2025 Mega-Pack Bundle','2025 Mega-Pack Bundle','bundle']
];
const exceptional=new Map(exact.map(([id,g,n,key,kind])=>[id,[label(g),label(n),unitId('TCG',key,kind)]]));

export function usSealed(row){
 if(row.code||row.rarity||!row.label||!row.group)return;
 const full=label(row.label),group=label(row.group);
 if(/\b(?:case|display|sleeved|random|blisters?|lots? of|set of \d+|\d+ (?:packs|boosters|boxes|decks))\b/.test(full))return;
 const parts=full.match(/^(.+?)(?:\s*\[(1st|unlimited)(?: edition)?\]| - (1st|unlimited) edition)$/);
 const name=parts?.[1]||full;
 const suffix=parts?'|edition:'+version(parts[2]||parts[3]):'';
 const key=(n,k)=>unitId('TCG',n,k)+suffix;
 const fixed=exceptional.get(row.id);
 if(fixed&&fixed[0]===group&&fixed[1]===name)return fixed[2]+suffix;

 // Reverse the word order only for the matching deck. Exclude displays,
 // deck cases, separate promos and starter/structure name collisions.
 const deck=name.match(/^(.+?) (super starter|speed duel|starter|structure) deck$/);
 if(deck){
  const [,subject,style]=deck;
  // These two single-deck retail issues are catalogued under the printed
  // order, separate from the two-player set with related cards.
  if(style==='starter'&&/^(dark legion|saber force)$/.test(subject)&&group==='starter deck: '+subject)return key(name,'deck');
  if(group===style+' deck: '+subject&&/^(starter|structure)$/.test(style))return key(group,'deck');
  if((style==='super starter'||style==='starter'&&subject==='space-time showdown')&&group==='super starter: '+subject)return key(group,'deck');
  if(style==='speed duel'&&group==='speed duel decks: '+subject)return key('speed duel starter decks: '+subject,'deck');
 }
 const five=name.match(/^5d's (2008|2009) starter deck$/);
 if(five&&(name===group||group==="5d's starter deck "+five[1]))return key("5d's starter deck "+five[1],'deck');
 if(name===group+' deck'&&/^(the chronicles deck: .+ \(all-foil edition\)|structure deck: hero force \(all foil edition\))$/.test(group))
  return key(group,'deck');
 if(name==='2-player starter set'&&name===group)return key(name,'deck');

 // A Special Edition is one release box, not a booster box, a case,
 // or any of the loose boosters sold under the same expansion title.
 const special=name.match(/^(.+?)(?:: | - | )special edition(?: (?:individual )?box)?$/);
 if(special&&(group===special[1]||group===special[1]+' special edition'||group===special[1]+': special edition'))
  return key(special[1]+': special edition','bundle');
 if(name===group+' box'&&group==='the dark side of dimensions movie pack: secret edition')return key(group,'bundle');
 if(name===group+" collector's set"&&/^legendary (dragon|hero) decks$/.test(group))return key(group,'bundle');
 if((name===group&&/^(?:25th anniversary tin: dueling (?:heroes|mirrors)|2020 tin of lost memories|2021 tin of ancient battles|2022 tin of the pharaoh's gods|noble knights of the round table box set)$/.test(name))||
  (group==='the pot collection'&&name===group+' box set'))return key(group,'bundle');
 if(name===group+' mini-booster pack'&&/^maximum gold(?:: el dorado)?$/.test(group))return key(group,'pack');
 if(name===group+' pack'&&/^(?:hidden arsenal: chapter 1|ghosts from the past: the 2nd haunting|the dark side of dimensions movie pack: secret edition)$/.test(group))
  return key(group,'pack');
}
