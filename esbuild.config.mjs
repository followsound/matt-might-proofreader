import esbuild from 'esbuild';
await esbuild.build({entryPoints: ['src/main.ts'], bundle: true, platform: 'browser', format: 'cjs', target: 'es2020', outfile: 'main.js', external: ['obsidian', '@codemirror/state', '@codemirror/view', '@codemirror/lint'], sourcemap: false, logLevel: 'info'});
