# Silo translations

The [README](README.md) defines key syntax, ordered placeholders, platform
outputs and Roku plurals. Follow [CONTRIBUTING](CONTRIBUTING.md) for the
workflow that matches the edit.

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
- Each merge publishes a release. PRs changing English include a separate
  generated translation commit for all languages. Follow the maintainer
  procedure for `make translate-pr PR=<number>` from main. Keep translation
  credentials out of CI. Submit corrections to existing translations separately.

## Output contract

`tools/sync-translations.sh` supplies the clients’ `scripts/sync-translations`.
Coordinate changes to output paths, placeholder mapping or plural layout
with all affected clients. Describe the impact in the PR and use a
Conventional Commit title.
