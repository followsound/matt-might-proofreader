export type Kind = 'passive' | 'weasel' | 'duplicate' | 'oxford-comma' | 'semicolon-list';
export interface Finding { kind: Kind; from: number; to: number; message: string; }
export interface Options { passive: boolean; weasel: boolean; duplicate: boolean; oxfordComma: boolean; semicolonList: boolean; }
export const defaults: Options = { passive: true, weasel: true, duplicate: true, oxfordComma: true, semicolonList: true };

// Deliberately an attention marker, not a grammatical verdict. Preserve Matt Might's list.
const weasels = /\b(?:many|various|very|fairly|several|extremely|exceedingly|quite|remarkably|few|surprisingly|mostly|largely|huge|tiny|(?:are|is) a number of|excellent|interestingly|significantly|substantially|clearly|vast|relatively|completely)\b/gi;
const participles = 'awoken|born|beat|become|begun|bent|beset|bet|bidden|bound|bitten|bled|blown|broken|bred|brought|broadcast|built|burnt|burst|bought|cast|caught|chosen|clung|come|cost|crept|cut|dealt|dug|dived|done|drawn|dreamt|driven|drunk|eaten|fallen|fed|felt|fought|found|fit|fled|flung|flown|forbidden|forgotten|foregone|forgiven|forsaken|frozen|gotten|given|gone|ground|grown|hung|heard|hidden|hit|held|hurt|kept|knelt|knit|known|laid|led|leapt|learnt|left|lent|let|lain|lighted|lost|made|meant|met|misspelt|mistaken|mown|overcome|overdone|overtaken|overthrown|paid|pled|proven|put|quit|read|rid|ridden|rung|risen|run|sawn|said|seen|sought|sold|sent|set|sewn|shaken|shaven|shorn|shed|shone|shod|shot|shown|shrunk|shut|sung|sunk|sat|slept|slain|slid|slung|slit|smitten|sown|spoken|sped|spent|spilt|spun|spit|split|spread|sprung|stood|stolen|stuck|stung|stunk|stridden|struck|strung|striven|sworn|swept|swollen|swum|swung|taken|taught|torn|told|thought|thrived|thrown|thrust|trodden|understood|upheld|upset|woken|worn|woven|wed|wept|wound|won|withheld|withstood|wrung|written';
const passive = new RegExp('\\b(?:am|are|were|being|is|been|was|be|has been|have been|had been|will be)\\s+(?:\\w+ed|(?:' + participles + '))\\b', 'gi');
const duplicated = /\b([a-z][a-z'-]*)\s+\1\b/gi;
// Conservative: only unambiguous simple enumerations. Doesn't attempt to parse all English syntax.
const oxford = /\b([A-Za-z][\w'-]*),\s+([A-Za-z][\w'-]*)\s+(and|or)\s+([A-Za-z][\w'-]*)\b/g;
const likelyVerbs = /^(?:is|was|are|were|be|been|being|went|go|bought|buy|left|leave|made|make|saw|see|said|say|wrote|write|read|ate|eat|drank|drink|came|come|did|do|had|have|has|took|take|got|get|ran|run|found|find|gave|give|put|set|used|use|felt|feel|thought|think|tried|try)$/i;
const complexList = /\b([A-Z][a-z]+),\s+([A-Z][a-z]+),\s+([A-Z][a-z]+),\s+([A-Z][a-z]+),\s+(?:and|or)\s+([A-Z][a-z]+),\s+([A-Z][a-z]+)\b/g;

interface Span { from: number; to: number }
function protectedSpans(text: string): Span[] {
  const spans: Span[] = [];
  const add = (from: number, to: number) => spans.push({ from, to });
  const lines = text.split('\n');
  let offset = 0, fence: { char: string; width: number; start: number } | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line.trim() === '---') {
      const end = lines.findIndex((s, n) => n > 0 && (s.trim() === '---' || s.trim() === '...'));
      if (end > 0) add(0, lines.slice(0, end + 1).join('\n').length);
    }
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (marker) {
      if (!fence) fence = { char: marker[1][0], width: marker[1].length, start: offset };
      else if (marker[1][0] === fence.char && marker[1].length >= fence.width) { add(fence.start, offset + line.length); fence = null; }
    }
    if (/^(?:\s{4,}|\t|\s{0,3}#{1,6}\s|\s{0,3}>|\s{0,3}\|)/.test(line)) add(offset, offset + line.length);
    offset += line.length + 1;
  }
  if (fence) add(fence.start, text.length);
  for (const re of [/`+[^`\n]+`+/g, /!?\[\[[^\]\n]+\]\]/g, /!?\[[^\]\n]+\]\([^\n)]*\)/g, /\bhttps?:\/\/[^\s)]+/g, /\$[^$\n]+\$/g, /<[^>\n]+>/g]) {
    for (const m of text.matchAll(re)) add(m.index, m.index + m[0].length);
  }
  return spans;
}

export function scan(text: string, options: Options = defaults): Finding[] {
  const blocked = protectedSpans(text), out: Finding[] = [];
  function add(kind: Kind, from: number, to: number, message: string): void {
    if (!blocked.some(s => from < s.to && to > s.from)) out.push({kind, from, to, message});
  }
  function each(re: RegExp, fn: (m: RegExpExecArray) => void): void {
    re.lastIndex = 0; let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) fn(m);
  }
  if (options.passive) each(passive, m => add('passive', m.index, m.index + m[0].length, 'Possible passive voice: is the actor relevant? Consider active voice if clearer.'));
  if (options.weasel) each(weasels, m => add('weasel', m.index, m.index + m[0].length, 'Might-style vague or intensifying word: remove, qualify, or quantify if appropriate.'));
  if (options.duplicate) each(duplicated, m => add('duplicate', m.index, m.index + m[0].length, 'Adjacent repeated word; check for an accidental duplicate.'));
  if (options.oxfordComma) each(oxford, m => {
    const preceding = text.slice(Math.max(0, m.index - 40), m.index);
    const plural = (w: string) => /s$/i.test(w) && !/ss$/i.test(w);
    // Only short, parallel noun-like lists; grammar is ambiguous, so this is a suggestion.
    if (plural(m[1]) && plural(m[2]) && plural(m[4]) && ![m[1],m[2],m[4]].some(w => likelyVerbs.test(w)) && !/\b(?:which|that|who)\s*$/i.test(preceding))
      add('oxford-comma', m.index, m.index + m[0].length, 'Consider an Oxford comma before the final conjunction.');
  });
  if (options.semicolonList) each(complexList, m => add('semicolon-list', m.index, m.index + m[0].length, 'This may be a list whose items contain commas. Consider separating the items with semicolons.'));
  return out.sort((a,b) => a.from - b.from || a.to - b.to);
}
