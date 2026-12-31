import type { SourceEntry } from "./catalog.ts";

type SourceLabel = Pick<SourceEntry, "message" | "maxLength">;

const libraryStatuses = new Map([
  ["Adding to library", { full: "Läggs till i biblioteket", short: "Läggs till" }],
  ["Partly in library", { full: "Delvis i biblioteket", short: "Finns delvis" }],
]);

/** Some status chips have room for the status alone. The same English can also appear on a
 * full-size screen, where the normal Swedish library term still applies. */
export function swedishShortLibraryStatus(entry: SourceLabel): string | undefined {
  const status = libraryStatuses.get(entry.message);
  if (status && entry.maxLength !== undefined && status.short.length <= entry.maxLength && entry.maxLength < status.full.length) {
    return status.short;
  }
  return undefined;
}

/** Additional Swedish renderings that apply only to a particular English construction. */
export function usesSwedishGlossaryForm(term: string, entry: SourceLabel, translation: string): boolean {
  if (term === "Library") {
    return swedishShortLibraryStatus(entry)?.toLocaleLowerCase("sv") === translation.toLocaleLowerCase("sv");
  }
  // Inverted Swedish word order puts the subject between the passive verb and its particle.
  // Match that subject in both languages; "laddas upp ... ned" describes a different action.
  if (term !== "Download") return false;
  const remaining = entry.message.replace(/\bnew episodes download\b/gi, "");
  return remaining !== entry.message && !/\bdownloads?\b/i.test(remaining)
    && /(?<![\p{L}\p{N}])laddas\s+(?:de\s+)?nya\s+avsnitt(?:en)?\s+ne[dr](?![\p{L}\p{N}])/iu.test(translation);
}
