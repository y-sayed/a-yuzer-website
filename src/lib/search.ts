// Search helpers, used by the search box in VideoGrid.astro.
// A card matches when EVERY word typed matches one of the card's words, in any of these ways:
//   1. The start of a word:  "quad" finds "quadratics"
//   2. A small typo:         "diferentiation" finds "differentiation" (long words only)
//   3. A synonym:            "matrix" finds "matrices" (groups in src/data/search-synonyms.json)
import synonyms from '../data/search-synonyms.json';

const synonymGroups = synonyms.groups;   // the lists of words that should find each other

// The typed text, ready to search with: each word plus its synonyms.
export interface SearchWord {
  typed: string;
  synonyms: string[];
}

// Split text into lowercase words, keeping only letters and numbers.
// The regex [^a-z0-9]+ means "one or more characters that are NOT a letter or digit",
// so "A-Level, Maths!" becomes ["a", "level", "maths"].
export function toWords(text: string) {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word !== '');
}

// How many typos to forgive. Short words get none, otherwise "sine" would find "line".
function typosAllowed(word: string) {
  if (word.length >= 9) return 2;
  if (word.length >= 6) return 1;
  return 0;
}

// How many single-letter changes (add, remove or swap a letter) turn word a into word b?
// e.g. "matrx" to "matrix" is 1 (add an i). This is the "edit distance".
// It fills in a table row by row: each cell is the cheapest way to turn
// the first i letters of a into the first j letters of b.
function editDistance(a: string, b: string) {
  let previousRow = Array.from({ length: b.length + 1 }, (_, j) => j);

  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swapCost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(
        previousRow[j] + 1,              // remove a letter
        row[j - 1] + 1,                  // add a letter
        previousRow[j - 1] + swapCost,   // swap a letter (free if they're the same)
      );
    }
    previousRow = row;
  }

  return previousRow[b.length];
}

// Is 'typed' a near miss for 'word'?
function isTypoOf(typed: string, word: string) {
  const allowed = typosAllowed(typed);
  if (allowed === 0) return false;
  if (Math.abs(typed.length - word.length) > allowed) return false;   // too different in length: skip the work
  return editDistance(typed, word) <= allowed;
}

// Find every synonym of a typed word: all the words in any group it belongs to.
function synonymsOf(typed: string) {
  let found: string[] = [];
  for (const group of synonymGroups) {
    const inGroup = group.some(
      (word) => word === typed || (typed.length >= 4 && word.startsWith(typed)) || isTypoOf(typed, word),
    );
    if (inGroup) found = found.concat(group);
  }
  return found;
}

// Read the search box once per keystroke (synonyms are looked up here, not once per card).
export function readSearch(text: string): SearchWord[] {
  return toWords(text).map((typed) => ({ typed: typed, synonyms: synonymsOf(typed) }));
}

// Does a card (given as its list of words) match the search?
export function matchesSearch(search: SearchWord[], cardWords: string[]) {
  return search.every(({ typed, synonyms }) =>
    cardWords.some(
      (word) =>
        word.startsWith(typed) ||
        isTypoOf(typed, word) ||
        // Synonyms are stricter: short ones like "exp" must match exactly, so they don't find "expand".
        synonyms.some((synonym) => word === synonym || (synonym.length >= 4 && word.startsWith(synonym))),
    ),
  );
}
