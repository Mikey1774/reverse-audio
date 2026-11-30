// Checks whether a word is likely to survive being copied backwards.
// Research on reversed speech: hard "popping" sounds (p t k b d g, ch, j) fall
// apart when reversed, especially at word edges and in clusters, while smooth
// sounds (s sh f v m n l r, vowels) survive. Short words do best.
// This works from spelling, so it is a rough filter, not a pronunciation guide.

const VOWELS = 'aeiouy';
const isVowel = (ch) => ch !== undefined && VOWELS.includes(ch);
const isLetter = (ch) => ch !== undefined && /[a-z]/.test(ch);

/** Rough syllable count for one word (vowel groups, minus a silent final e). */
export function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  const groups = w.match(/[aeiouy]+/g) || [];
  let n = groups.length;
  if (n > 1 && w.endsWith('e') && !w.endsWith('le') && !isVowel(w[w.length - 2])) n -= 1;
  return Math.max(1, n);
}

/** The hard sounds in one word: [{ sound, start, end, final, cluster }]. */
export function hardSounds(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  const found = [];
  let i = 0;
  const add = (sound, len) => { found.push({ sound, start: i, end: i + len }); i += len; };
  while (i < w.length) {
    const c = w[i];
    const next = w[i + 1];
    const two = w.slice(i, i + 2);
    if (w.slice(i, i + 3) === 'tch') add('ch', 3);
    else if (two === 'ch') add('ch', 2);
    else if (['ph', 'sh', 'th', 'wh'].includes(two)) i += 2;
    else if (two === 'gh') { if (i === 0) add('g', 2); else i += 2; }
    else if (two === 'ck' || two === 'cc' || two === 'qu') add('k', 2);
    else if (i === 0 && (two === 'kn' || two === 'pn' || two === 'ps')) i += 1; // silent first letter
    else if (two === 'mb' && i + 2 === w.length) i += 2; // lamb
    else if (two === 'ng' && i + 2 === w.length) i += 2; // sing
    else if (c === 'c') { if ('eiy'.includes(next)) i += 1; else add('k', next === 'k' ? 2 : 1); }
    else if (c === 'g') { if ('eiy'.includes(next)) i += 1; else add('g', next === 'g' ? 2 : 1); }
    else if (c === 'x' || c === 'q') add('k', 1);
    else if (c === 'j') add('j', 1);
    else if ('ptkbd'.includes(c)) add(c, next === c ? 2 : 1);
    else i += 1;
  }
  for (const h of found) {
    h.final = /^e?$/.test(w.slice(h.end));
    h.initial = /^[^aeiouy]*$/.test(w.slice(0, h.start));
    const before = w[h.start - 1];
    const after = w[h.end];
    h.cluster = (isLetter(before) && !isVowel(before)) || (isLetter(after) && !isVowel(after) && !h.final);
  }
  return found;
}

/** { ok, problems } for a word or short phrase. */
export function checkWord(text) {
  const words = text.trim().split(/\s+/);
  const problems = [];
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  const hard = words.flatMap(hardSounds);
  const clusters = hard.filter((h) => h.cluster).length;
  const finals = hard.filter((h) => h.final).length;
  if (words.length > 2) problems.push('more than 2 words');
  if (syl > 3) problems.push(`${syl} syllables`);
  if (hard.length > 2) problems.push(`${hard.length} hard sounds`);
  if (clusters > 1) problems.push(`${clusters} hard clusters`);
  if (hard.some((h) => h.cluster && (h.initial || h.final))) problems.push('hard cluster at the start or end of a word');
  if (hard.length === 2 && (finals > 0 || clusters > 0)) problems.push('2 hard sounds with one at an end or in a cluster');
  return { ok: problems.length === 0, problems, syllables: syl, hard: hard.length };
}

// Run directly to check every word list: node scripts/backwards-friendly.mjs
if (process.argv[1] && process.argv[1].endsWith('backwards-friendly.mjs')) {
  const { readFileSync } = await import('node:fs');
  const dir = new URL('../words/', import.meta.url);
  const index = JSON.parse(readFileSync(new URL('index.json', dir), 'utf8'));
  let bad = 0;
  for (const cat of index) {
    const file = JSON.parse(readFileSync(new URL(`${cat.id}.json`, dir), 'utf8'));
    const fails = file.words.filter((w) => !checkWord(w.text).ok);
    bad += fails.length;
    console.log(`${cat.id}: ${file.words.length - fails.length}/${file.words.length} pass`);
    for (const w of fails) console.log(`   ✗ ${w.text} (${checkWord(w.text).problems.join(', ')})`);
  }
  process.exitCode = bad ? 1 : 0;
}
