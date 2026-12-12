import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { SourceEntry } from "./catalog.ts";
import { maskGlossarySource, visibleGlossaryText } from "./glossary-literals.ts";
import { isOtherSense } from "./glossary-senses.ts";
import type { Analysis } from "./icu.ts";

export interface GlossaryTerm {
  term: string;
  note: string;
  sourcePattern: RegExp;
  /** Language tag -> required rendering; absent or empty means no fixed rendering. */
  renderings: Map<string, string>;
}

/** RFC 4180 CSV: quoted fields may hold commas, quotes ("") and newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f !== ""));
}

export function loadGlossary(root: string): GlossaryTerm[] {
  const file = join(root, "glossary.csv");
  if (!existsSync(file)) return [];
  const [header, ...rows] = parseCsv(readFileSync(file, "utf8").replace(/^﻿/, ""));
  if (!header || header[0] !== "term" || header[1] !== "note") {
    throw new Error("glossary.csv must start with the columns term,note");
  }
  return rows.map((r) => ({
    term: r[0]!,
    note: r[1] ?? "",
    sourcePattern: sourcePattern(r[0]!),
    renderings: new Map(header.slice(2).map((tag, i) => [tag, r[i + 2] ?? ""] as const).filter(([, v]) => v !== "")),
  }));
}

/** Lower case without accents, for comparing a translation with a glossary rendering. */
function fold(s: string, tag: string): string {
  return s.toLocaleLowerCase(tag).normalize("NFD").replace(/\p{M}/gu, "");
}

/**
 * Whether a translation uses a glossary rendering. A rendering may list accepted forms separated
 * by "|" (singular and plural, "colección|colecciones"); comparison ignores case and accents.
 * Text is also compared with language-neutral case folding, so an ASCII identifier such as
 * SILO_URL still matches "Silo" in Turkish, where I lowercases to dotless ı.
 */
export function usesRendering(message: string, rendering: string, tag: string): boolean {
  const forms = rendering.split("|").map((form) => form.trim()).filter((form) => form !== "");
  return [tag, "und"].some((t) => {
    const text = fold(message, t);
    return forms.some((form) => text.includes(fold(form, t)));
  });
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The English text without placeholder and tag names, which are code rather than prose. */
function prose(english: string): string {
  return english.replace(/\{\s*[A-Za-z_][\w]*/g, "{").replace(/<\/?[A-Za-z][\w-]*/g, "<");
}

// Exact English spellings of labels that also occur as ordinary phrases.
const labelForms = new Map<string, string[]>([
  ["For You", ["For You", "for You", "FOR YOU"]],
]);

function sourcePattern(term: string): RegExp {
  const label = labelForms.get(term);
  const acronym = /\p{Lu}/u.test(term) && term === term.toUpperCase();
  const form = label ? `(?:${label.map(escapeRegExp).join("|")})` : `${escapeRegExp(term)}(?:s|es)?`;
  return new RegExp(`(?<![\\p{L}\\p{N}])${form}(?![\\p{L}\\p{N}])`, label || acronym ? "gu" : "giu");
}

/** Glossary terms in English prose, in glossary order. A longer term covers its component
 * words at that occurrence: “Plex Home user” names Plex Home and a user, but “Home” elsewhere
 * in the same message still counts. */
export function termsIn(glossary: GlossaryTerm[], entry: SourceEntry, analysis?: Analysis): GlossaryTerm[] {
  const text = entry.literals && analysis
    ? maskGlossarySource(visibleGlossaryText(analysis.ast), entry.literals)
    : prose(entry.message);
  const matches: { term: GlossaryTerm; start: number; end: number }[] = [];
  for (const term of glossary) {
    for (const match of text.matchAll(term.sourcePattern)) {
      const end = match.index + match[0].length;
      if (!isOtherSense(term.term, text, match.index, end, entry.description)) {
        matches.push({ term, start: match.index, end });
      }
    }
  }

  // Sort outer matches before inner ones so a contained match cannot add a second requirement.
  matches.sort((a, b) => a.start - b.start || b.end - a.end);
  const found = new Set<GlossaryTerm>();
  let furthestEnd = -1;
  for (const match of matches) {
    if (match.end <= furthestEnd) continue;
    found.add(match.term);
    furthestEnd = match.end;
  }
  return glossary.filter((term) => found.has(term));
}
