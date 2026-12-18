import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { checkRepository } from "../tools/lib/check.ts";
import { entry, makeRepo } from "./helpers.ts";

const glossary = readFileSync(new URL("../glossary.csv", import.meta.url), "utf8");

function termWarnings(english: string, swedish: string, maxLength?: number): string[] {
  const en = entry("a.b", english, maxLength === undefined ? {} : { "x-maxLength": maxLength });
  const root = makeRepo({ en, sv: { "a.b": swedish } }, glossary);
  return checkRepository(root).issues.filter((i) => i.message.startsWith("glossary:")).map((i) => i.message);
}

test("Swedish library statuses have distinct compact forms on short chips", () => {
  assert.deepEqual(termWarnings("Adding to library", "Läggs till", 12), []);
  assert.deepEqual(termWarnings("Partly in library", "Finns delvis", 12), []);
  assert.match(termWarnings("Partly in library", "Delvis klar", 12).join("\n"), /use "Finns delvis"/);
  for (const [source, wrong] of [
    ["Adding to library", "Finns delvis"], ["Partly in library", "Läggs till"],
    ["Partly in library", "Delvis klar"], ["Library", "Finns delvis"],
  ] as const) {
    assert.ok(termWarnings(source, wrong, 12).some((w) => w.includes('"Library"')));
  }
});

test("a full-size library status still needs the Swedish library term", () => {
  assert.ok(termWarnings("Partly in library", "Finns delvis").some((w) => w.includes('"Library"')));
  assert.ok(termWarnings("Partly in library", "Finns delvis", 30).some((w) => w.includes('"Library"')));
  assert.deepEqual(termWarnings("Partly in library", "Delvis i biblioteket"), []);
});

test("Swedish download passive may enclose its episode subject, but still needs the right particle", () => {
  const source = "Otherwise new episodes download again.";
  assert.deepEqual(termWarnings(source, "Annars laddas nya avsnitt ned igen."), []);
  assert.deepEqual(termWarnings(source, "Annars laddas de nya avsnitten ner igen."), []);
  for (const wrong of [
    "Annars laddas nya avsnitt upp igen.", "Annars laddas nya avsnitt igen.",
    "Annars flyttas nya avsnitt ned igen.", "Annars laddas nya avsnitt upp när priset går ned.",
    "Annars laddas nya avsnitt. Ned igen!",
  ]) {
    assert.ok(termWarnings(source, wrong).some((w) => w.includes('"Download"')), wrong);
  }
  assert.ok(termWarnings("Download the poster", "Annars laddas nya avsnitt ned.").some((w) => w.includes('"Download"')));
  assert.ok(termWarnings("New episodes download again. Click Download.", "Nya avsnitt? Då laddas nya avsnitt ned igen. Klicka.").some((w) => w.includes('"Download"')));
});
