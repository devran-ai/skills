// "Standalone" install packages: the per-plugin packages of a chosen subset of the plugins, whose installers,
// README and guide name none of the other plugins and do not point to the combined package. Used for a
// distribution that must not show the rest of the set (build-installers.mjs --only a,b). Node stdlib only.
//
// The shared installers keep working as before: the lists in install.sh and install.ps1 shrink to the chosen
// plugins, while the catalogue folder is still read from disk, so a catalogue that holds other plugins is kept
// whole and `--uninstall` still removes everything in it.
//
// Every output text is checked at the end: if a plugin name outside the subset, `devran-install` or a count of
// "seven" is still there, the build stops. A new sentence in a source text therefore cannot leak a name silently.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Plugins whose own text must be removed when they are not in the subset (their installer notes and so on). */
const CROSS_MARKETPLACE = 'casework';

function shScript(text, keep, others) {
  let s = text;
  s = s.replace(/ \(all \w+ in the combined package\)/g, '');
  s = s.replace(/^#   bash install\.sh \S+ \S+\s+installs \(or updates\) only those;.*$/m,
    `#   bash install.sh ${keep[0]}${' '.repeat(Math.max(1, 26 - keep[0].length))}installs (or updates) only that plugin; other plugins in the devran catalogue stay as they are`);
  s = s.replace(/^ALL="[^"]*"/m, `ALL="${keep.join(' ')}"`);
  for (const n of others) {
    s = s.replace(new RegExp(`^\\s+${esc(n)}\\) echo "[^\\n]*";;\\n`, 'gm'), '');
    s = s.replace(new RegExp(`^warn_old "[^"]*" "[^"]*" "${esc(n)}"\\n`, 'm'), '');
    s = s.replace(new RegExp(`^if in_list ${esc(n)} "\\$SEL" [^\\n]*\\n`, 'm'), '');
  }
  s = s.replace(/ \(for example the [\w-]+ posted log\)/g, '');
  s = s.replace(/("description": ")Independent Claude Code plugins for [^"]*(")/, '$1Independent Claude Code plugins.$2');
  if (!keep.includes(CROSS_MARKETPLACE)) {
    s = s.replace(/^\s+echo '  "allowCrossMarketplaceDependenciesOn": \[[^\n]*\n/m, '');
    const i = s.indexOf(`if in_list ${CROSS_MARKETPLACE} `);
    if (i >= 0) { const j = s.indexOf('\nfi\n', i); if (j > i) s = s.slice(0, i) + s.slice(j + 4); }
  }
  return s;
}

function psScript(text, keep, others) {
  let s = text;
  s = s.replace(/ \(all \w+ in the combined package\)/g, '');
  s = s.replace(/^#   powershell -ExecutionPolicy Bypass -File install\.ps1 \S+ \S+\s+installs \(or updates\) only those;.*$/m,
    `#   powershell -ExecutionPolicy Bypass -File install.ps1 ${keep[0]}${' '.repeat(Math.max(1, 26 - keep[0].length))}installs (or updates) only that plugin; other plugins in the devran catalogue stay as they are`);
  s = s.replace(/^\$all = @\([^)]*\)/m, `$all = @(${keep.map((n) => `'${n}'`).join(', ')})`);
  for (const n of others) {
    s = s.replace(new RegExp(`^\\s+'${esc(n)}'\\s+= [^\\n]*\\n`, 'm'), '');
    s = s.replace(new RegExp(`^\\s+@\\{ Id = '[^']*'; Folder = '[^']*'; New = '${esc(n)}' \\},?\\n`, 'm'), '');
    s = s.replace(new RegExp(`^if \\(\\(\\$sel -contains '${esc(n)}'\\)[^\\n]*\\n`, 'm'), '');
    s = s.replace(new RegExp(`if \\(\\$p -eq '${esc(n)}'\\) \\{ return '[^']*' \\} else \\{ (return "[^"]*") \\}`), '$1');
  }
  // Removing the last entry of the array of earlier plugins leaves a comma behind the one before it.
  s = s.replace(/(New = '[^']*' \}),(\n\))/, '$1$2');
  s = s.replace(/ \(for example the [\w-]+ posted log\)/g, '');
  s = s.replace(/(description = ')Independent Claude Code plugins for [^']*(')/, '$1Independent Claude Code plugins.$2');
  if (!keep.includes(CROSS_MARKETPLACE)) {
    s = s.replace(/^\s+allowCrossMarketplaceDependenciesOn = [^\n]*\n/m, '');
    const i = s.indexOf(`if (((Get-InstalledNames) -contains '${CROSS_MARKETPLACE}')`);
    if (i >= 0) { const j = s.indexOf('\n}\n', i); if (j > i) s = s.slice(0, i) + s.slice(j + 3); }
  }
  return s;
}

function launcher(text, keep) {
  return text.replace(/(install(?:\.sh|\.ps1)) \S+ \S+(\s*)$/m, `$1 ${keep[0]}$2`);
}

/** The four installer files for a standalone package: names not in `keep` removed. `all` is the full plugin list. */
export function standaloneScripts(scripts, keep, all) {
  const others = all.filter((n) => !keep.includes(n));
  const out = { ...scripts };
  out['install.sh'] = shScript(scripts['install.sh'], keep, others);
  out['install.ps1'] = psScript(scripts['install.ps1'], keep, others);
  out['install-mac.command'] = launcher(scripts['install-mac.command'], keep);
  out['install-windows.cmd'] = launcher(scripts['install-windows.cmd'], keep);
  return out;
}

/** Guide or README text of a single-plugin package, without the sentences about the rest of the set. */
export function standaloneText(text, keep, all) {
  const others = all.filter((n) => !keep.includes(n));
  let s = text;
  s = s.replace(/ The combined guide `devran-user-guide\.md` is in the combined package `devran-install`, not in this folder\./g, '');
  s = s.replace(/; the combined guide `devran-user-guide\.md` is in the combined package `devran-install`, not in this folder\./g, '.');
  s = s.replace(/ The combined package `devran-install` installs all \w+ Devran plugins\./g, '');
  s = s.split('\n').filter((l) => !l.startsWith('- [ ] To get all ') || !l.includes('`devran-install`')).join('\n');
  s = s.replace(/leaves the other Devran plugins as they are/g, 'leaves the other plugins in the catalogue as they are');
  s = s.replace(/all Devran plugins/g, 'all plugins installed through it');
  s = s.replace(/The `devran-install` installer only warns/g, 'The installer only warns');
  if (others.includes('wiki-pages')) s = s.replace(/, Atlassian Pty Ltd/g, '').replace(/Atlassian Pty Ltd, /g, '');
  return s;
}

/** A CHANGELOG copy without the lines that name a plugin outside the subset. */
export function standaloneChangelog(text, keep, all) {
  const others = all.filter((n) => !keep.includes(n));
  return text.split('\n').filter((l) => !others.some((n) => l.includes(n))).join('\n');
}

/** Throws when a text still names a plugin outside the subset, the combined package or a count of the whole set. */
export function assertStandalone(files, keep, all) {
  const others = all.filter((n) => !keep.includes(n));
  const problems = [];
  for (const [rel, f] of files) {
    if (rel.endsWith('.zip')) continue;
    const text = f.data.toString('utf8');
    for (const n of others) if (text.includes(n)) problems.push(`${rel}: names ${n}`);
    if (text.includes('devran-install')) problems.push(`${rel}: names devran-install`);
    if (/\ball (seven|six|eight)\b/i.test(text)) problems.push(`${rel}: counts the whole set`);
  }
  if (problems.length) throw new Error(`standalone package still names the rest of the set:\n  ${problems.join('\n  ')}`);
}
