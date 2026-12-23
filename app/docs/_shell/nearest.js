/* The page someone most likely meant, from an address that isn't one: a letter or two out, or only part of the name.
   Nothing close enough gives nothing, since a wild guess is worse than none. */

/** how many letters have to change to get from one word to the other */
function slips(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/**
 * @template {{ slug: string }} P
 * @param {string} path
 * @param {P[]} pages
 * @returns {P | undefined}
 */
export function nearest(path, pages) {
  const word = path.split("/").filter(Boolean).pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
  if (word.length < 3) return undefined;
  let best, least = Infinity;
  for (const page of pages) {
    const name = page.slug.replaceAll("-", ""), part = word.length >= 4 && (name.startsWith(word) || word.startsWith(name));
    const off = part ? 0.5 : slips(word, name);
    if (off < least && off <= Math.min(2, name.length / 3)) { best = page; least = off; }
  }
  return best;
}
