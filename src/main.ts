import { App, Editor, MarkdownView, Notice, Plugin, PluginSettingTab, SettingDefinitionItem } from 'obsidian';
import { Diagnostic, forceLinting, linter, lintGutter } from '@codemirror/lint';
import { EditorView } from '@codemirror/view';
import { defaults, Options, scan } from './scanner';

type Settings = Options & { live: boolean };
const initial: Settings = { ...defaults, live: false };

export default class MightWritingChecks extends Plugin {
  settings: Settings = initial;
  private views = new Set<EditorView>();

  async onload(): Promise<void> {
    this.settings = { ...initial, ...(await this.loadData() as Partial<Settings> | null ?? {}) };
    this.addSettingTab(new ChecksSettings(this.app, this));
    this.addCommand({ id: 'check-current-note', name: 'Check current note for writing issues', editorCallback: (editor) => this.check(editor) });
    this.addCommand({ id: 'toggle-live-checks', name: 'Toggle live writing checks', callback: async () => {
      this.settings.live = !this.settings.live;
      await this.persist();
      new Notice(`Might Writing Checks: live checks ${this.settings.live ? 'on' : 'off'}`);
    }});
    this.addRibbonIcon('scan-text', 'Check note for writing issues', () => {
      const view = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (view) this.check(view.editor);
      else new Notice('Open a Markdown note first.');
    });
    this.registerEditorExtension([
      lintGutter(),
      linter((view) => {
        this.views.add(view);
        if (!this.settings.live) return [];
        return scan(view.state.doc.toString(), this.settings).map((f): Diagnostic => ({from: f.from, to: f.to, severity: 'warning', message: f.message, source: `Might: ${f.kind}`}));
      }, {delay: 650})
    ]);
  }
  async persist(): Promise<void> {
    await this.saveData(this.settings);
    for (const view of this.views) {
      try { forceLinting(view); } catch { this.views.delete(view); }
    }
  }
  private check(editor: Editor): void {
    const selected = editor.getSelection();
    const text = selected || editor.getValue();
    const findings = scan(text, this.settings);
    if (findings.length === 0) { new Notice('No writing issues found in the selected text or note.'); return; }
    const lines = text.split('\n');
    const description = findings.slice(0, 12).map(f => {
      const line = text.slice(0, f.from).split('\n').length;
      return `Line ${line}: ${f.kind} — ${lines[line - 1]?.trim().slice(0, 70) || ''}`;
    }).join('\n');
    new Notice(`${findings.length} possible writing issue(s):\n${description}${findings.length > 12 ? '\n…' : ''}`, 14000);
  }
}

class ChecksSettings extends PluginSettingTab {
  constructor(app: App, private plugin: MightWritingChecks) { super(app, plugin); }

  // Rendered and indexed by Obsidian's declarative settings API (1.13+).
  getSettingDefinitions(): SettingDefinitionItem<keyof Settings>[] {
    const entries: Array<[keyof Settings, string, string]> = [
      ['passive', 'Possible passive voice', 'Heuristic based on be + past participle; expect false positives.'],
      ['weasel', 'Weasel words', "Matt Might's list of vague and intensifying words."],
      ['duplicate', 'Duplicate words', 'Catch adjacent repeated words.'],
      ['oxfordComma', 'Oxford commas', 'Conservative examples of simple lists missing the final comma.'],
      ['semicolonList', 'Semicolons in complex lists', 'Suggest semicolons for a narrow pattern of comma-containing list items.'],
      ['live', 'Live editor warnings', 'Underline possible issues while typing; manual check works without it.']
    ];
    return [{
      type: 'group',
      heading: 'Might Writing Checks',
      items: [
        { name: 'About these checks', desc: 'All checks run locally. Suggestions are review prompts, not automatic corrections. Manual checks work on the current note or selection; live lint is off by default.' },
        ...entries.map(([key, name, desc]) => ({
          name,
          desc,
          // Render preserves the existing side effect: refresh open lints on change.
          render: (setting: import('obsidian').Setting) => {
            setting.addToggle(toggle => toggle.setValue(this.plugin.settings[key]).onChange(async value => {
              this.plugin.settings[key] = value;
              await this.plugin.persist();
            }));
          }
        }))
      ]
    }];
  }
}
