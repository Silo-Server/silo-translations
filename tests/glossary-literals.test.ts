import assert from "node:assert/strict";
import { test } from "node:test";
import { checkRepository } from "../tools/lib/check.ts";
import { checkGlossaryLiterals, maskGlossarySource, visibleGlossaryText } from "../tools/lib/glossary-literals.ts";
import { parseMessage } from "../tools/lib/icu.ts";
import { entry, makeRepo } from "./helpers.ts";

test("a directory name and a log identifier keep their exact spelling", () => {
  const names = ["download-artifacts", "user.updated"];
  const { missing, prose } = checkGlossaryLiterals("Mapp: ”download-artifacts”. Händelse: user.updated.", names, "sv");
  assert.deepEqual(missing, []);
  assert.doesNotMatch(prose, /download|user/);
  assert.deepEqual(checkGlossaryLiterals("Download-artifacts; user_updated", names, "sv").missing, names);
  assert.deepEqual(checkGlossaryLiterals("download-artifacts-old, user.updated.extra", names, "sv").missing, names);
  assert.deepEqual(checkGlossaryLiterals("download–artifacts; User.Updated", names, "sv").missing, names);
});

test("the node directory must appear separately from the server directory", () => {
  const names = ["silo-download-artifacts", "download-artifacts"];
  assert.deepEqual(checkGlossaryLiterals("silo-download-artifacts", names, "sv").missing, ["download-artifacts"]);
  assert.deepEqual(checkGlossaryLiterals("download-artifacts", names, "sv").missing, ["silo-download-artifacts"]);
  assert.deepEqual(checkGlossaryLiterals("「silo-download-artifacts」とdownload-artifactsです。", names, "ja").missing, []);
  for (const tag of ["da", "nb"]) {
    assert.deepEqual(checkGlossaryLiterals("en silo-download-artifacts-mappe / download-artifacts", names, tag).missing, []);
    assert.deepEqual(checkGlossaryLiterals("en silo-download-artifacts-mappe", names, tag).missing, ["download-artifacts"]);
    assert.deepEqual(checkGlossaryLiterals("silo-download-artifacts-backup", names, tag).missing, names);
  }
});

test("a literal example leaves the same ordinary word available to the glossary", () => {
  const example = [{ text: "user", after: "e.g. " }];
  const masked = maskGlossarySource("Choose a user type, e.g. user", example);
  assert.equal(masked.trimEnd(), "Choose a user type, e.g.");
  assert.equal(maskGlossarySource("Choose a user type", example), "Choose a user type");
  const result = checkGlossaryLiterals("Välj användartyp, t.ex. user", example, "sv");
  assert.equal(result.prose.trimEnd(), "Välj användartyp, t.ex.");
  assert.deepEqual(result.missing, []);
  assert.deepEqual(checkGlossaryLiterals("Måltyp, t.ex. användare", example, "sv").missing, ["user"]);
  assert.deepEqual(checkGlossaryLiterals("Måltyp, t.ex. user.updated", example, "sv").missing, ["user"]);
  for (const word of ["överuser", "caféuser", "cafe\u0301user", "useré", "user\u0301"]) {
    assert.deepEqual(checkGlossaryLiterals(word, example, "sv").missing, ["user"]);
  }
  assert.deepEqual(checkGlossaryLiterals("Måltype, f.eks. user-mappe", example, "da").missing, ["user"]);
});

test("the English catalog must name a visible identifier rather than ICU syntax", () => {
  const base = { "x-literals": ["user"], "x-platforms": ["web"] };
  const root = makeRepo({ en: {
    ...entry("test.argument", "Signed in as {user}", { ...base, placeholders: { user: { type: "String" } } }),
    ...entry("test.tag", "<user>signed in</user>", base),
    ...entry("test.selector", "{kind, select, user {signed in} other {signed out}}", {
      ...base, placeholders: { kind: { type: "String" } },
    }),
  } });
  const { issues } = checkRepository(root);
  assert.deepEqual(issues.filter((i) => i.level === "error" && i.message.includes("x-literals")).map((i) => i.key).sort(),
    ["test.argument", "test.selector", "test.tag"]);
});

test("Swedish literals must remain visible even if the spelling also occurs in ICU syntax", () => {
  const kind = { kind: { type: "String" } };
  const user = { user: { type: "String" } };
  const base = { "x-literals": ["user"], "x-platforms": ["web"] };
  const en = {
    ...entry("test.argument", "{user}: e.g. user", { ...base, placeholders: user }),
    ...entry("test.tag", "<user>user</user>", base),
    ...entry("test.selector", "{kind, select, user {e.g. user} other {another type}}", { ...base, placeholders: kind }),
  };
  const correct = {
    "test.argument": "{user}: t.ex. user", "test.tag": "<user>user</user>",
    "test.selector": "{kind, select, user {t.ex. user} other {annan typ}}",
  };
  assert.deepEqual(checkRepository(makeRepo({ en, sv: correct })).issues, []);
  const wrong = {
    "test.argument": "{user}: t.ex. användare", "test.tag": "<user>användare</user>",
    "test.selector": "{kind, select, user {t.ex. användare} other {annan typ}}",
  };
  const { issues } = checkRepository(makeRepo({ en, sv: wrong }));
  assert.equal(issues.length, 3);
  assert.ok(issues.every((i) => i.level === "warning" && i.message.includes('exact identifier "user"')));
});

test("visible text includes nested plural and select branches without joining their words", () => {
  const parsed = parseMessage("{n, plural, one {us} other {{kind, select, x {er} other {<code>user.updated</code>}}}}");
  assert.ok(parsed.ast);
  const visible = visibleGlossaryText(parsed.ast);
  assert.deepEqual(checkGlossaryLiterals(visible, ["user", "user.updated"], "sv").missing, ["user"]);
});
