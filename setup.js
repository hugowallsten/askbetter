#!/usr/bin/env node
/* One-shot setup: registers the "at" MCP server in Claude Desktop and Claude Code (whichever exist),
 * creates a desktop/start-menu shortcut with the logo, and starts the app.
 * All messages come from locales/*.json ("setup" section); language = system language, or --lang=xx. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const E = require('./engine.js');
const server = path.join(__dirname, 'server.js');
const argLang = (process.argv.find((a) => a.startsWith('--lang=')) || '').slice(7);
const sys = (process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || 'en').toLowerCase().replace('_', '-').split(/[-.]/)[0];
const L = E.codes().includes(argLang) ? argLang : (E.codes().includes(sys) ? sys : 'en');
const S = (k, v) => E.tSetup(L, k, v);
const say = (m) => console.log(m);

const major = +process.versions.node.split('.')[0];
if (major < 18) { say(S('nodeTooOld', { v: process.versions.node })); process.exit(1); }
say(S('nodeOk', { v: process.versions.node }));
say(S('server', { path: server }) + '\n');

const onlyC = (process.argv.find((a) => a.startsWith('--client=')) || '').slice(9).split(',').filter(Boolean);
const wantC = (id) => !onlyC.length || onlyC.includes(id);

// --- Claude Desktop ---
if (wantC('claude-desktop')) try {
  const base = process.env.APPDATA || (process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Application Support') : path.join(os.homedir(), '.config'));
  const dir = path.join(base, 'Claude');
  if (fs.existsSync(dir)) {
    const file = path.join(dir, 'claude_desktop_config.json');
    let cfg = {};
    if (fs.existsSync(file)) { fs.copyFileSync(file, file + '.bak'); cfg = JSON.parse(fs.readFileSync(file, 'utf8') || '{}'); }
    cfg.mcpServers = cfg.mcpServers || {};
    cfg.mcpServers.at = { command: process.execPath, args: [server, '--mcp'] };
    fs.writeFileSync(file, JSON.stringify(cfg, null, 2));
    say(S('desktopOk', { file }));
  } else say(S('desktopMissing'));
} catch (e) { say(S('desktopErr', { msg: e.message })); }

// --- Claude Code ---
if (wantC('claude-code')) try {
  const run = (c) => cp.execSync(c, { stdio: 'pipe', shell: true }).toString();
  run('claude --version');
  try { run('claude mcp remove at --scope user'); } catch (e) { /* not registered yet */ }
  run(`claude mcp add --scope user at -- "${process.execPath}" "${server}" --mcp`);
  say(S('codeOk'));
} catch (e) { say(S('codeMissing')); }

// --- Other MCP clients (any model): Cursor, Windsurf, VS Code, Gemini CLI, LM Studio, Codex CLI ---
const home = os.homedir();
const appData = process.env.APPDATA || (process.platform === 'darwin' ? path.join(home, 'Library', 'Application Support') : path.join(home, '.config'));
const JSON_CLIENTS = [
  { id: 'cursor', name: 'Cursor', file: path.join(home, '.cursor', 'mcp.json'), key: 'mcpServers' },
  { id: 'windsurf', name: 'Windsurf', file: path.join(home, '.codeium', 'windsurf', 'mcp_config.json'), key: 'mcpServers' },
  { id: 'vscode', name: 'VS Code', file: path.join(appData, 'Code', 'User', 'mcp.json'), key: 'servers', stdio: true },
  { id: 'gemini', name: 'Gemini CLI', file: path.join(home, '.gemini', 'settings.json'), key: 'mcpServers' },
  { id: 'lmstudio', name: 'LM Studio', file: path.join(home, '.lmstudio', 'mcp.json'), key: 'mcpServers' },
];
const wanted = wantC;
for (const c of JSON_CLIENTS) {
  if (!wanted(c.id)) continue;
  try {
    if (!fs.existsSync(path.dirname(c.file))) { say(S('clientMissing', { name: c.name })); continue; }
    let cfg = {};
    if (fs.existsSync(c.file)) { fs.copyFileSync(c.file, c.file + '.bak'); cfg = JSON.parse(fs.readFileSync(c.file, 'utf8') || '{}'); }
    cfg[c.key] = cfg[c.key] || {};
    cfg[c.key].at = Object.assign(c.stdio ? { type: 'stdio' } : {}, { command: process.execPath, args: [server, '--mcp'] });
    fs.writeFileSync(c.file, JSON.stringify(cfg, null, 2));
    say(S('clientOk', { name: c.name, file: c.file }));
  } catch (e) { say(S('clientErr', { name: c.name, msg: e.message })); }
}
if (wanted('codex')) {
  try {
    const run = (cmd) => cp.execSync(cmd, { stdio: 'pipe', shell: true }).toString();
    run('codex --version');
    try { run('codex mcp remove at'); } catch (e) { /* not registered yet */ }
    run(`codex mcp add at -- "${process.execPath}" "${server}" --mcp`);
    say(S('clientOkCli', { name: 'Codex CLI' }));
  } catch (e) { say(S('clientMissing', { name: 'Codex CLI' })); }
}
say('\n' + S('urlHint'));

// --- App launcher (no console window) + desktop/start-menu shortcut with logo ---
try {
  const q = '"';
  const vbs = [
    "' Starts Promptmeister without a console window",
    'Set fso = CreateObject("Scripting.FileSystemObject")',
    'Set sh = CreateObject("WScript.Shell")',
    'sh.CurrentDirectory = fso.GetParentFolderName(WScript.ScriptFullName)',
    'sh.Run ' + q + q + q + process.execPath + q + q + ' ' + q + q + 'server.js' + q + q + ' --app' + q + ', 0, False',
    '',
  ].join('\r\n');
  fs.writeFileSync(path.join(__dirname, 'launch.vbs'), vbs);
  if (process.platform === 'win32') {
    const ps = [
      "$ErrorActionPreference='Stop'",
      "$dir='" + __dirname.replace(/'/g, "''") + "'",
      '$sh=New-Object -ComObject WScript.Shell',
      "foreach($folder in @('Desktop','Programs')){",
      '  $d=[Environment]::GetFolderPath($folder)',
      "  $l=$sh.CreateShortcut((Join-Path $d 'Promptmeister.lnk'))",
      "  $l.TargetPath='wscript.exe'",
      "  $l.Arguments='\"'+(Join-Path $dir 'launch.vbs')+'\"'",
      '  $l.WorkingDirectory=$dir',
      "  $l.IconLocation=(Join-Path $dir 'assets\\logo.ico')+',0'",
      "  $l.Description='Promptmeister @'",
      '  $l.Save()',
      "  Write-Output ('OK '+$folder+': '+$l.FullName)",
      '}',
    ].join('\r\n');
    const tmp = path.join(os.tmpdir(), 'pm-shortcut.ps1');
    fs.writeFileSync(tmp, '\ufeff' + ps);
    const out = cp.execSync('powershell -NoProfile -ExecutionPolicy Bypass -File "' + tmp + '"', { stdio: 'pipe' }).toString().trim();
    say(S('shortcutOk') + '\n  ' + out.split(/\r?\n/).join('\n  '));
  } else say(S('shortcutOnlyWin'));
} catch (e) { say(S('shortcutErr', { msg: e.message })); }

say('\n' + S('done'));
if (process.platform === 'win32' && !process.argv.includes('--no-launch')) {
  say(S('launching') + '\n' + S('appHint'));
  cp.spawn('wscript', [path.join(__dirname, 'launch.vbs')], { detached: true, stdio: 'ignore' }).unref();
}
