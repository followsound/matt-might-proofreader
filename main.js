"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => MightWritingChecks
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");
var import_lint = require("@codemirror/lint");

// src/scanner.ts
var defaults = { passive: true, weasel: true, duplicate: true, oxfordComma: true, semicolonList: true };
var weasels = /\b(?:many|various|very|fairly|several|extremely|exceedingly|quite|remarkably|few|surprisingly|mostly|largely|huge|tiny|(?:are|is) a number of|excellent|interestingly|significantly|substantially|clearly|vast|relatively|completely)\b/gi;
var participles = "awoken|born|beat|become|begun|bent|beset|bet|bidden|bound|bitten|bled|blown|broken|bred|brought|broadcast|built|burnt|burst|bought|cast|caught|chosen|clung|come|cost|crept|cut|dealt|dug|dived|done|drawn|dreamt|driven|drunk|eaten|fallen|fed|felt|fought|found|fit|fled|flung|flown|forbidden|forgotten|foregone|forgiven|forsaken|frozen|gotten|given|gone|ground|grown|hung|heard|hidden|hit|held|hurt|kept|knelt|knit|known|laid|led|leapt|learnt|left|lent|let|lain|lighted|lost|made|meant|met|misspelt|mistaken|mown|overcome|overdone|overtaken|overthrown|paid|pled|proven|put|quit|read|rid|ridden|rung|risen|run|sawn|said|seen|sought|sold|sent|set|sewn|shaken|shaven|shorn|shed|shone|shod|shot|shown|shrunk|shut|sung|sunk|sat|slept|slain|slid|slung|slit|smitten|sown|spoken|sped|spent|spilt|spun|spit|split|spread|sprung|stood|stolen|stuck|stung|stunk|stridden|struck|strung|striven|sworn|swept|swollen|swum|swung|taken|taught|torn|told|thought|thrived|thrown|thrust|trodden|understood|upheld|upset|woken|worn|woven|wed|wept|wound|won|withheld|withstood|wrung|written";
var passive = new RegExp("\\b(?:am|are|were|being|is|been|was|be|has been|have been|had been|will be)\\s+(?:\\w+ed|(?:" + participles + "))\\b", "gi");
var duplicated = /\b([a-z][a-z'-]*)\s+\1\b/gi;
var oxford = /\b([A-Za-z][\w'-]*),\s+([A-Za-z][\w'-]*)\s+(and|or)\s+([A-Za-z][\w'-]*)\b/g;
var likelyVerbs = /^(?:is|was|are|were|be|been|being|went|go|bought|buy|left|leave|made|make|saw|see|said|say|wrote|write|read|ate|eat|drank|drink|came|come|did|do|had|have|has|took|take|got|get|ran|run|found|find|gave|give|put|set|used|use|felt|feel|thought|think|tried|try)$/i;
var complexList = /\b([A-Z][a-z]+),\s+([A-Z][a-z]+),\s+([A-Z][a-z]+),\s+([A-Z][a-z]+),\s+(?:and|or)\s+([A-Z][a-z]+),\s+([A-Z][a-z]+)\b/g;
function protectedSpans(text) {
  const spans = [];
  const add = (from, to) => spans.push({ from, to });
  const lines = text.split("\n");
  let offset = 0, fence = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line.trim() === "---") {
      const end = lines.findIndex((s, n) => n > 0 && (s.trim() === "---" || s.trim() === "..."));
      if (end > 0) add(0, lines.slice(0, end + 1).join("\n").length);
    }
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (marker) {
      if (!fence) fence = { char: marker[1][0], width: marker[1].length, start: offset };
      else if (marker[1][0] === fence.char && marker[1].length >= fence.width) {
        add(fence.start, offset + line.length);
        fence = null;
      }
    }
    if (/^(?:\s{4,}|\t|\s{0,3}#{1,6}\s|\s{0,3}>|\s{0,3}\|)/.test(line)) add(offset, offset + line.length);
    offset += line.length + 1;
  }
  if (fence) add(fence.start, text.length);
  for (const re of [/`+[^`\n]+`+/g, /!?\[\[[^\]\n]+\]\]/g, /!?\[[^\]\n]+\]\([^\n)]*\)/g, /\bhttps?:\/\/[^\s)]+/g, /\$[^$\n]+\$/g, /<[^>\n]+>/g]) {
    for (const m of text.matchAll(re)) add(m.index, m.index + m[0].length);
  }
  return spans;
}
function scan(text, options = defaults) {
  const blocked = protectedSpans(text), out = [];
  function add(kind, from, to, message) {
    if (!blocked.some((s) => from < s.to && to > s.from)) out.push({ kind, from, to, message });
  }
  function each(re, fn) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) fn(m);
  }
  if (options.passive) each(passive, (m) => add("passive", m.index, m.index + m[0].length, "Possible passive voice: is the actor relevant? Consider active voice if clearer."));
  if (options.weasel) each(weasels, (m) => add("weasel", m.index, m.index + m[0].length, "Might-style vague or intensifying word: remove, qualify, or quantify if appropriate."));
  if (options.duplicate) each(duplicated, (m) => add("duplicate", m.index, m.index + m[0].length, "Adjacent repeated word; check for an accidental duplicate."));
  if (options.oxfordComma) each(oxford, (m) => {
    const preceding = text.slice(Math.max(0, m.index - 40), m.index);
    const plural = (w) => /s$/i.test(w) && !/ss$/i.test(w);
    if (plural(m[1]) && plural(m[2]) && plural(m[4]) && ![m[1], m[2], m[4]].some((w) => likelyVerbs.test(w)) && !/\b(?:which|that|who)\s*$/i.test(preceding))
      add("oxford-comma", m.index, m.index + m[0].length, "Consider an Oxford comma before the final conjunction.");
  });
  if (options.semicolonList) each(complexList, (m) => add("semicolon-list", m.index, m.index + m[0].length, "This may be a list whose items contain commas. Consider separating the items with semicolons."));
  return out.sort((a, b) => a.from - b.from || a.to - b.to);
}

// src/main.ts
var initial = { ...defaults, live: false };
var MightWritingChecks = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = initial;
    this.views = /* @__PURE__ */ new Set();
  }
  async onload() {
    this.settings = { ...initial, ...await this.loadData() ?? {} };
    this.addSettingTab(new ChecksSettings(this.app, this));
    this.addCommand({ id: "check-current-note", name: "Check current note for writing issues", editorCallback: (editor) => this.check(editor) });
    this.addCommand({ id: "toggle-live-checks", name: "Toggle live writing checks", callback: async () => {
      this.settings.live = !this.settings.live;
      await this.persist();
      new import_obsidian.Notice(`Might Writing Checks: live checks ${this.settings.live ? "on" : "off"}`);
    } });
    this.addRibbonIcon("scan-text", "Check note for writing issues", () => {
      const view = this.app.workspace.getActiveViewOfType(import_obsidian.MarkdownView);
      if (view) this.check(view.editor);
      else new import_obsidian.Notice("Open a Markdown note first.");
    });
    this.registerEditorExtension([
      (0, import_lint.lintGutter)(),
      (0, import_lint.linter)((view) => {
        this.views.add(view);
        if (!this.settings.live) return [];
        return scan(view.state.doc.toString(), this.settings).map((f) => ({ from: f.from, to: f.to, severity: "warning", message: f.message, source: `Might: ${f.kind}` }));
      }, { delay: 650 })
    ]);
  }
  async persist() {
    await this.saveData(this.settings);
    for (const view of this.views) {
      try {
        (0, import_lint.forceLinting)(view);
      } catch {
        this.views.delete(view);
      }
    }
  }
  check(editor) {
    const selected = editor.getSelection();
    const text = selected || editor.getValue();
    const findings = scan(text, this.settings);
    if (findings.length === 0) {
      new import_obsidian.Notice("No writing issues found in the selected text or note.");
      return;
    }
    const lines = text.split("\n");
    const description = findings.slice(0, 12).map((f) => {
      const line = text.slice(0, f.from).split("\n").length;
      return `Line ${line}: ${f.kind} \u2014 ${lines[line - 1]?.trim().slice(0, 70) || ""}`;
    }).join("\n");
    new import_obsidian.Notice(`${findings.length} possible writing issue(s):
${description}${findings.length > 12 ? "\n\u2026" : ""}`, 14e3);
  }
};
var ChecksSettings = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  // Rendered and indexed by Obsidian's declarative settings API (1.13+).
  getSettingDefinitions() {
    const entries = [
      ["passive", "Possible passive voice", "Heuristic based on be + past participle; expect false positives."],
      ["weasel", "Weasel words", "Matt Might's list of vague and intensifying words."],
      ["duplicate", "Duplicate words", "Catch adjacent repeated words."],
      ["oxfordComma", "Oxford commas", "Conservative examples of simple lists missing the final comma."],
      ["semicolonList", "Semicolons in complex lists", "Suggest semicolons for a narrow pattern of comma-containing list items."],
      ["live", "Live editor warnings", "Underline possible issues while typing; manual check works without it."]
    ];
    return [{
      type: "group",
      heading: "Might Writing Checks",
      items: [
        { name: "About these checks", desc: "All checks run locally. Suggestions are review prompts, not automatic corrections. Manual checks work on the current note or selection; live lint is off by default." },
        ...entries.map(([key, name, desc]) => ({
          name,
          desc,
          // Render preserves the existing side effect: refresh open lints on change.
          render: (setting) => {
            setting.addToggle((toggle) => toggle.setValue(this.plugin.settings[key]).onChange(async (value) => {
              this.plugin.settings[key] = value;
              await this.plugin.persist();
            }));
          }
        }))
      ]
    }];
  }
};
