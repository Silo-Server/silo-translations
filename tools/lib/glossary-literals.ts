import { TYPE, type MessageFormatElement } from "./icu.ts";

/** A literal ASCII identifier. An English prefix can distinguish an example from ordinary prose. */
export type GlossaryLiteral = string | { text: string; after: string };

/** Text a user can actually read. Keep chunks apart so words in different branches or on
 * either side of a runtime argument cannot accidentally form a single identifier. */
export function visibleGlossaryText(ast: MessageFormatElement[]): string {
  const chunks: string[] = [];
  for (const element of ast) {
    if (element.type === TYPE.literal) chunks.push(element.value);
    else if (element.type === TYPE.tag) chunks.push(visibleGlossaryText(element.children));
    else if (element.type === TYPE.select || element.type === TYPE.plural) {
      for (const option of Object.values(element.options)) chunks.push(visibleGlossaryText(option.value));
    }
  }
  return chunks.join("\n");
}

// Include accents and combining marks when finding token boundaries: éuser isn't the
// identifier user. Japanese text, on the other hand, can touch an identifier directly.
const identifier = /[\p{Script=Latin}\p{M}0-9_]+(?:[.-]+[\p{Script=Latin}\p{M}0-9_]+)*/gu;

/** Leave other occurrences alone when only a particular example is marked as literal. */
export function maskGlossarySource(english: string, literals: readonly GlossaryLiteral[]): string {
  if (!literals.length) return english;
  return english.replace(identifier, (word: string, offset: number) => {
    const literal = literals.some((spec) => typeof spec === "string"
      ? word === spec
      : word === spec.text && english.slice(0, offset).endsWith(spec.after));
    return literal ? " ".repeat(word.length) : word;
  });
}

/** Check the exact spelling independently of the glossary's case- and accent-insensitive prose. */
export function checkGlossaryLiterals(
  translation: string, literals: readonly GlossaryLiteral[], locale?: string,
): { prose: string; missing: string[] } {
  if (!literals.length) return { prose: translation, missing: [] };
  const expected = new Set(literals.map((spec) => typeof spec === "string" ? spec : spec.text));
  const missing = new Set(expected);
  const prose = translation.replace(identifier, (word: string) => {
    let token = word;
    // Danish and Bokmål attach the noun "folder" to the directory name with a hyphen.
    if (!expected.has(token) && (locale === "da" || locale === "nb") && word.endsWith("-mappe")) {
      const directory = word.slice(0, -"-mappe".length);
      if (directory.includes("-")) token = directory;
    }
    if (!expected.has(token)) return word;
    missing.delete(token);
    return " ".repeat(token.length) + word.slice(token.length);
  });
  return { prose, missing: [...missing] };
}
