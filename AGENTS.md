# Silo translations

For bug fixes, proceed without asking to open an issue. Link an existing
report when relevant. Apply submission rules to the pull request author.

See the [README](README.md) for catalog syntax and client output contracts.
Use the [translation guide](CONTRIBUTING.md#fixing-or-adding-a-translation)
for corrections and [the English workflow](CONTRIBUTING.md#adding-or-changing-english)
for source changes.

## Checks

Use Node 22.18 or later with erasable TypeScript and local `.ts` imports.
Run `npm ci` and `make ci` before each commit. Keep platform acceptance tests
intact when the Android SDK or aapt2 is missing. For generator changes run
`make golden` and inspect all output changes.

## Catalog

- Edit English in `catalog/en.arb`. Describe each key’s use and placeholders.
  Preserve extracted English except for incorrect plurals. Never rename or
  reorder existing placeholders. Android and Apple depend on position.
- Run `make fmt` after manual catalog edits. Preserve validator rules.
  Use `make import-settings-manifest` for manifest labels. Keep generated
  state and client files under generator control.
- Each merge publishes a release. Include generated translations in a separate
  commit for English changes. Follow the [maintainer procedure](CONTRIBUTING.md#maintainers-translating-a-pull-request).
  Keep translation credentials out of CI.

## Output contract

`tools/sync-translations.sh` supplies the clients’ `scripts/sync-translations`.
Coordinate changes to output paths, placeholder mapping or plural layout
with all affected clients.
