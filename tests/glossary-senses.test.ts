import { test } from "node:test";
import assert from "node:assert/strict";
import { isOtherSense } from "../tools/lib/glossary-senses.ts";

// Expected decisions for successive occurrences of the same glossary term, in source order.
const cases: [string, string, boolean[], string?][] = [
  ["Row", "Pick a row where episodes play in a row.", [false, true]],
  ["Row", "Display titles in a row.", [false]],
  ["Row", "Press Play in a row to start a title.", [false]],
  ["Account", "Only delete files no record accounts for.", [true]],
  ["Account", "Turn on Break-glass account for another admin.", [false]],
  ["Account", "List accounts for children.", [false]],
  ["Add", "Add the values to see what they add up to.", [false, true]],
  ["Add", "Add up to five profiles.", [false]],
  ["Discover", "Go to Discover to discover your servers.", [false, true]],
  ["Discover", "Manually discovers and caches missing provider artwork across the catalog", [true]],
  ["Discover", "The Discover screen lists titles from your servers.", [false]],
  ["Season", "<w>In season</w>", [true], "Date range of a holiday."],
  ["Season", "The row shows whichever holiday is in season and hides itself when none is.", [true], "Holiday row settings."],
  ["Season", 'Name in season (defaults to "{title}")', [true], "The holiday row's name."],
  ["Season", "Changes with the season", [true], "Row that follows the holidays."],
  ["Season", "Shows episodes in season 2 when the holiday is in season.", [false, true], "Holiday row."],
  ["Season", "Watch in season {number}", [false], "Holiday row."],
  ["Season", "Play the holiday episodes in season and episode order.", [false], "Holiday row."],
  ["Season", "Changes with the season", [false], "The selected show's episode list."],
];

for (const [term, source, expected, description] of cases) {
  test(`glossary sense: ${source} (${description ?? term})`, () => {
    const matches = [...source.matchAll(new RegExp(`\\b${term}s?\\b`, "gi"))];
    assert.deepEqual(matches.map(m => isOtherSense(term, source, m.index, m.index + m[0].length, description)), expected);
  });
}
