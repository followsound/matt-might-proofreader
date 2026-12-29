# Might Writing Checks

A local, opt-in proofreader inspired by [Matt Might's three checks](https://matt.might.net/articles/shell-scripts-for-passive-voice-weasel-words-duplicates/). It reviews possible passive voice, Matt's vague/intensifying words and adjacent duplicate words. Also includes two optional preferences: Oxford commas and semicolons separating comma-containing list items. No text leaves Obsidian; no network requests; no automatic edits.

**Use:** open a Markdown note, run the `Check current note for writing issues` command or click the ribbon icon. Select text first to limit the check to the selection. For inline warnings, enable *Live editor warnings* in plugin settings (off by default). Each of the five checks can be switched independently.

**Limits:** These are intentionally approximate heuristics, not a grammar engine. Passive voice may be useful; passive pattern matching yields false positives. Oxford-comma hints target short parallel plural-word lists, not every possible list; semicolon hints recognise only a narrow pattern such as `Paris, France, Berlin, Germany, and Rome, Italy`. The plugin does not parse Markdown as a full syntax tree: it skips common frontmatter, code, headings, links and embeds, but might still flag quoted or nested Markdown. Read every suggestion in context. It does not replace LanguageTool.

## Build and install

```sh
npm install
npm run check
```

**Install from GitHub via BRAT:** install the BRAT community plugin, run **Plugins: Add a beta plugin for testing**, paste `https://github.com/followsound/matt-might-proofreader` and select version `0.1.3`. BRAT installs the `main.js` and `manifest.json` release assets. Enable **Might Writing Checks** in Settings → Community plugins. GitHub releases, not the source branch, are the installation source; this is not yet in Obsidian's official Community Plugins catalogue.

**Manual install:** copy `manifest.json` and the built `main.js` into `<your-vault>/.obsidian/plugins/matt-might-proofreader/`; enable it in **Settings → Community plugins**. If Obsidian is already open, reload the app or restart it.

Tests use Node 22's TypeScript stripping. `npm run check` runs TypeScript type-checking, scanner tests and an esbuild production build. Tagged releases are built and tested in GitHub Actions, which [attests the release assets](https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations) before publishing. To verify a downloaded asset, run `gh attestation verify main.js --repo followsound/matt-might-proofreader` (or replace `main.js` with `manifest.json`). The earlier `0.1.0` and `0.1.1` releases were built manually and do not have attestations.

## Privacy and licence

All scanning happens locally in the open note or selected text. The plugin does not make network requests, collect telemetry, require an account or payment, or access files outside the vault. Source code is licensed under the [MIT licence](./LICENSE). The writing checks are inspired by [Matt Might's published article](https://matt.might.net/articles/shell-scripts-for-passive-voice-weasel-words-duplicates/); this is independent code, not a fork.
