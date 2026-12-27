// Public facts only. See HISTORY.md and LIST-REFERENCES.md for source attribution.
import { readFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
import assert from 'node:assert/strict';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url)));
export const reviewed = read('reviewed-lists.json');
export const texts = read('card-versions.json');
export const regulationUrl = (region, when = 'current') =>
  'https://dawnbrandbots.github.io/yaml-yugi-limit-regulation/' + region.toLowerCase() + '/' + when + '.vector.json';
const number = n => Number.isSafeInteger(n) && n > 0;
const day = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
const first = (a, b) => (!day(a) || (day(b) && b < a)) ? b : a;
const name = s => s?.normalize('NFKC').toLowerCase().replace(/ \(card\)$/, '').replace(/[’‘]/g, "'");
const older = { TCG: '2002-03-08', OCG: '1999-02-04' };

// A first printing is not always a first tournament release. In particular a
// Duel Terminal printing did not confer eligibility in a TCG tournament.
export function releaseDates(cards, archive, cardSets) {
  const members = unzipSync(archive, {
    filter: f => /^(cards|sets)\.json$/.test(f.name) && f.originalSize < 260000000
  });
  const extract = key => JSON.parse(Buffer.from(members[key + '.json']).toString());
  const byCid = new Map(), byPasscode = new Map(), byName = new Map(), byKey = new Map();
  const records = {};
  for (const card of cards) {
    if (!number(card.id) || ['Skill Card', 'Token'].includes(card.type)) continue;
    const meta = card.misc_info?.[0] || {};
    if (number(meta.konami_id)) byCid.set(meta.konami_id, card.id);
    byPasscode.set(card.id, card.id);
    byName.set(name(card.name), card.id);
  }
  for (const c of extract('cards')) {
    if (c.cardType === 'token' || c.cardType === 'skill') continue;
    const cid = c.externalIDs?.dbID;
    const id = byCid.get(cid) || byPasscode.get(+c.passwords?.[0]) || byName.get(name(c.text?.en?.name));
    if (!id) continue;
    if (number(cid) && !byCid.has(cid)) byCid.set(cid, id);
    byKey.set(c.id, id);
  }
  const setDates = new Map(), previewDates = new Map(), terminal = new Set();
  for (const s of cardSets) {
    if (!day(s.tcg_date)) continue;
    if (/^Duel Terminal \d/.test(s.set_name)) terminal.add(s.tcg_date);
    else if (/sneak (?:preview|peek)|premiere!/i.test(s.set_name)) {
      if (!previewDates.has(s.set_code)) previewDates.set(s.set_code, new Set());
      previewDates.get(s.set_code).add(s.tcg_date);
    } else if (!/terminal|shonen jump|judge|promo|tournament prize|championship|advent calendar/i.test(s.set_name)
        && !/^(?:JUMP|SJM|YCSW|HL\d)/.test(s.set_code)) {
      setDates.set(s.set_name, s);
    }
  }
  for (const set of extract('sets')) {
    if (/sneak (?:preview|peek)|duel terminal|premiere!/i.test(set.name.en)) continue;
    for (const printing of set.contents) {
      let tcg, ocg;
      for (const l of printing.locales || []) {
        const d = set.locales?.[l]?.date;
        if (!day(d)) continue;
        if (l === 'jp' && printing.formats.includes('ocg') && d >= older.OCG) ocg = first(ocg, d);
        if (['na','en','eu','it','fr','pt','fc','oc','sp','de'].includes(l) &&
            printing.formats.includes('tcg') && d >= older.TCG) tcg = first(tcg, d);
      }
      if (!tcg && !ocg) continue;
      for (const printed of printing.cards) {
        const id = byKey.get(printed.card);
        if (!id) continue;
        const row = records[id] ??= [];
        if (tcg) row[0] = first(row[0], tcg);
        if (ocg) row[1] = first(row[1], ocg);
      }
    }
  }
  const result = {};
  for (const card of cards) {
    if (!byPasscode.has(card.id)) continue;
    const meta = card.misc_info?.[0] || {};
    let [t, o] = records[card.id] || [];
    let terminalFirst = false, participation = false;
    for (const p of card.card_sets || []) {
      if (!p.set_code) continue;
      const prefix = p.set_code.split('-')[0];
      if (/^(?:DT\d|DTP)/.test(prefix)) {
        terminalFirst ||= terminal.has(meta.tcg_date);
        continue;
      }
      const s = setDates.get(p.set_name);
      if (s?.set_code !== prefix || s.tcg_date < older.TCG) continue;
      t = first(t, s.tcg_date);
      if (previewDates.get(prefix)?.has(meta.tcg_date)) participation = true;
    }
    const ignorePreview = participation && t > meta.tcg_date && Date.parse(t) - Date.parse(meta.tcg_date) <= 21 * 86400000;
    if (day(meta.tcg_date) && meta.tcg_date >= older.TCG && !terminalFirst && !ignorePreview) t = first(t, meta.tcg_date);
    if (day(meta.ocg_date) && meta.ocg_date >= older.OCG) o = first(o, meta.ocg_date);
    if (t || o) result['release|' + card.id] = [t || null, o || null];
  }
  return { byCid, result };
}

export function asList(record, byCid) {
  assert(day(record.date));
  const rows = [[],[],[]];
  for (const [cid, limit] of Object.entries(record.regulation)) {
    const id = byCid.get(+cid);
    assert(number(id) && Number.isInteger(limit) && limit >= 0 && limit < 3, 'Unresolved or invalid limitation for CID ' + cid);
    rows[limit].push(id);
  }
  const ids = rows.flat();
  assert(ids.length >= 100 && ids.length < 2000 && ids.length === new Set(ids).size);
  return rows.map(a => a.sort((a,b) => a-b));
}

// A failed upstream read must not undo the other region or roll back an
// already signed effective date. Baseline revisions are edited after review.
export function mergePrevious(previous, current) {
  const result = {...previous};
  for (const [key, value] of Object.entries(current)) {
    if (key.startsWith('release|') && previous[key]) {
      result[key] = value.map((d,i) => d ?? previous[key][i]);
    } else result[key] = value;
  }
  return result;
}

export function checked(data) {
  for (const [key, bands] of Object.entries(data)) {
    if (!key.startsWith('list|')) continue;
    const index = key.startsWith('list|TCG|') ? 0 : 1;
    for (const id of bands.flat()) {
      assert(day(data['release|' + id]?.[index]), 'Missing regional release for ' + key + ' ' + id);
    }
  }
  return data;
}

export async function history(cards, archive, sets, json, now = Date.now()) {
  const {byCid, result} = releaseDates(cards, archive, sets);
  assert(Object.keys(result).length >= 13800);
  Object.assign(result, reviewed);
  for (const [id, text] of Object.entries(texts)) result['version|' + id] = text;
  for (const region of ['TCG','OCG']) {
    const last = Object.keys(reviewed).filter(k => k.startsWith('list|' + region + '|')).sort().at(-1);
    try {
      const incoming = await json(regulationUrl(region));
      const key = 'list|' + region + '|' + incoming.date;
      if (key > last && day(incoming.date) && Date.parse(incoming.date) <= now + 86400000) {
        result[key] = asList(incoming, byCid);
      }
    } catch (e) {
      console.warn('Retaining reviewed ' + region + ' chronology:', e.message);
    }
  }
  return result;
}
