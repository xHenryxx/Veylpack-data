import test from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { reviewed, texts, releaseDates, asList, mergePrevious } from './history.mjs';

const validDay = d => new Date(d).toISOString().slice(0,10) === d;
const lists = Object.keys(reviewed);
const at = (region,date,id) => {
  const bands = reviewed['list|' + region + '|' + date];
  const index = bands.findIndex(a => a.includes(id));
  return index < 0 ? 3 : index;
};
const edition = (id,region,date) => texts[id][region].find(([until]) => until > date)?.[1] ?? id;

test('Every reviewed limit belongs to exactly one band in its dated snapshot', () => {
  assert(lists.filter(k => k.startsWith('list|TCG|')).length >= 85);
  assert(lists.filter(k => k.startsWith('list|OCG|')).length >= 89);
  let rows = 0;
  for (const key of lists) {
    assert.match(key,/^list\|(TCG|OCG)\|\d{4}-\d\d-\d\d$/);
    assert(validDay(key.slice(-10)));
    const bands = reviewed[key], ids = bands.flat();
    rows += ids.length;
    assert.equal(bands.length,3);
    assert(ids.length && ids.length === new Set(ids).size);
    for (const a of bands) assert(a.every((id,i) => Number.isSafeInteger(id) && id > 0 && (!i || id > a[i-1])));
  }
  assert(rows >= 24455);
  assert.equal(at('TCG','2006-09-01',69015963),3);
  assert.equal(at('TCG','2006-12-21',69015963),0);
  assert.equal(at('TCG','2010-03-01',7391448),1);
  assert.equal(at('OCG','2021-01-01',62472614),3);
  assert.equal(at('OCG','2021-02-20',62472614),0);
  assert.equal(at('OCG','2021-04-01',62472614),3);
});

test('Edition IDs, translations and exclusive boundaries are consistent across both regions', () => {
  const used = new Set();
  for (const [id,v] of Object.entries(texts)) {
    const linked = new Set();
    for (const region of ['tcg','ocg']) {
      let last = '';
      for (const [until,alias] of v[region]) {
        assert(last < until && (until === 'current' || validDay(until)));
        assert(v.text[alias]);
        if (until !== 'current') {
          const priorDay = new Date(Date.parse(until)-86400000).toISOString().slice(0,10);
          assert.equal(edition(+id, region, priorDay),alias);
          assert.notEqual(edition(+id, region, until),alias);
        }
        linked.add(alias);
        last = until;
      }
    }
    for (const [old,alias] of Object.entries(v.legacy||{})) {
      assert(old === 'GOAT' || /^\d+$/.test(old));
      assert(v.text[alias]);
      linked.add(alias);
    }
    for (const [alias,languages] of Object.entries(v.text)) {
      assert(linked.has(+alias) && !used.has(alias));
      used.add(alias);
      assert.equal(languages.length,5);
      assert(languages.every(t => typeof t === 'string' && t.trim().length > 11 && !/[{}�]/u.test(t)));
    }
  }
  assert(used.size >= 81);
  assert.equal(edition(3040496,'ocg','2026-12-31'),3040496);
  assert.equal(edition(3040496,'ocg','2027-01-01'),703040496);
  assert.equal(edition(3040496,'tcg','2027-01-01'),3040496);
  assert.equal(edition(50321796,'ocg','2017-02-11'),50321796);
  assert.equal(edition(50321796,'tcg','2017-02-11'),511002993);
  assert.equal(edition(47355498,'tcg','2010-04-24'),511002998);
});

test('Tournament release is regional and does not backdate an early TCG sample or Duel Terminal printing', () => {
  const cards = [
    {id: 1,name:'First',misc_info:[{konami_id: 101,tcg_date:'2010-02-01'}],card_sets:[
      {set_name:'Duel Terminal 1',set_code:'DT01-EN001'},{set_name:'First pack',set_code:'PACK-EN001'}]},
    {id: 2,name:'Second',misc_info:[{tcg_date:'2010-03-12'}],card_sets:[{set_name:'Pack',set_code:'NEW-001'}]},
    {id: 3,name:'Third',type:'Token'},
    {id: 4,name:'Fourth',misc_info:[{ocg_date:'2021-02-29'}]}
  ];
  const archive = zipSync({
    'cards.json':strToU8(JSON.stringify([{id:'k',externalIDs:{dbID:101}}])),
    'sets.json':strToU8(JSON.stringify([{name:{en:'First pack'},locales:{jp:{date:'2009-10-12'}},
      contents:[{locales:['jp'],formats:['ocg'],cards:[{card:'k'}]}]}]))
  });
  const {result} = releaseDates(cards,archive,[
    {set_name:'Duel Terminal 1',tcg_date:'2010-02-01',set_code:'DT01'},
    {set_name:'First pack',tcg_date:'2010-08-03',set_code:'PACK'},
    {set_name:'Sneak Peek',tcg_date:'2010-03-12',set_code:'NEW'},
    {set_name:'Pack',tcg_date:'2010-03-20',set_code:'NEW'}]);
  assert.deepEqual(result,{'release|1':['2010-08-03','2009-10-12'],'release|2':['2010-03-20',null]});
});

test('Partial source responses preserve dated records and incoming CID lists fail closed', () => {
  const previous = {'release|1':['2010-08-03','2009-10-12'],'list|OCG|2000-04-01':[[],[1],[]]};
  const next = mergePrevious(previous,{'release|1':[null,'2009-10-01']});
  assert.deepEqual(next['release|1'],['2010-08-03','2009-10-01']);
  assert.deepEqual(next['list|OCG|2000-04-01'],[[],[1],[]]);
  const ids = new Map(Array.from({length:120},(_,i) => [i+1, 200000-i]));
  const record = {date:'2027-04-01',regulation:Object.fromEntries([...ids].map(([k])=>[k,k%3]))};
  assert.deepEqual(asList(record,ids).map(a=>a.length),[40,40,40]);
  assert.throws(()=>asList({...record,date:'2027-02-30'},ids));
  record.regulation[1] = 3;
  assert.throws(()=>asList(record,ids));
  delete record.regulation[1];
  ids.delete(4);
  assert.throws(()=>asList(record,ids));
});

test('Promo titles, Japanese machine releases and licensed issues missing from the single-card source', () => {
  const cards = [
    {id: 20,name:'Promotional',misc_info:[{tcg_date:'2011-06-21'}],
      card_sets:[{set_name:'Shonen Jump March 2010 subscription bonus',set_code:'JUMP-EN034'}]},
    {id: 21,name:'Machine'}, {id: 22,name:'Prize'}, {id:23,name:'Imported'},
    {id: 33574806,name:'Manga 9',misc_info:[{tcg_date:'2011-08-07'}]}
  ];
  const archive = zipSync({
    'cards.json':strToU8(JSON.stringify(cards.map(c=>({id:'c'+c.id,illegal:c.id===22,passwords:[String(c.id)]})))),
    'sets.json':strToU8(JSON.stringify([
      {name:{en:'Duel Terminal 1'},locales:{jp:{date:'2008-03-12'},en:{date:'2010-01-29'}},
        contents:[{locales:['jp','en'],formats:['ocg','tcg'],cards:[{card:'c21'}]}]},
      {name:{en:"Duelist's Advance"},locales:{fr:{date:'2025-07-03'}},
        contents:[{locales:['fr'],formats:['tcg'],cards:[{card:'c23'}]}]}
    ]))
  });
  const {result} = releaseDates(cards,archive,[
    {set_name:'Shonen Jump March 2010 subscription bonus',tcg_date:'2010-03-01',set_code:'JUMP'},
    {set_name:'Shonen Jump May 2006 subscription bonus',tcg_date:'2006-05-01',set_code:'JUMP'}]);
  assert.deepEqual(result['release|20'],['2010-03-01',null]);
  assert.deepEqual(result['release|21'],[null,'2008-03-12']);
  assert.equal(result['unplayable|22'],true);
  assert.deepEqual(result['release|23'],['2025-07-03',null]);
  assert.deepEqual(result['release|33574806'],['2012-08-07',null]);
});
