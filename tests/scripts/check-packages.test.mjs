import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildFromTree } from '../../scripts/lib/build.mjs';
import { writeZip } from '../../scripts/lib/zip.mjs';
import {
  EXPECTED_FAIL, RULE_IDS, UsageError, WINDOWS_PATH_PREFIX_TEMPLATE, applyExpectedFailures, expectedRoot, invalidRegexLines, isBinary, parseTerms, scanText, ruleZipRoot, scanBuffer, ruleLicenseInZips, ruleNoAiddSkillZip, ruleNoCarriageReturns, ruleNoticeInZips,
  rulePathBudget, rulePrivacyTerms, ruleSkillFrontmatter, runAllRules, windowsPathLength,
} from '../../scripts/lib/checks.mjs';
import { FIXED_DATE, cleanup, makeTree, put, skillMd, tempDir } from './fixtures.mjs';

function scenario(fn, treeOpts) {
  const dir = tempDir();
  try {
    const tree = makeTree(join(dir, 'tree'), treeOpts);
    const dist = join(dir, 'dist');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    return fn({ dir, tree, dist, ctx: { treeRoot: tree, distDir: dist, env: {} } });
  } finally { cleanup(dir); }
}

test('a clean synthetic package passes every rule except privacy (UNCHECKED without a term file)', () => {
  scenario(({ ctx }) => {
    const byId = Object.fromEntries(runAllRules(ctx).map((r) => [r.id, r.status]));
    assert.deepEqual(byId, {
      'skill-frontmatter': 'PASS', 'no-aidd-skill-zip': 'PASS', 'zip-root': 'PASS', 'license-in-zips': 'PASS', 'notice-in-zips': 'PASS',
      'no-cr': 'PASS', 'path-budget': 'PASS', 'privacy-terms': 'UNCHECKED',
    });
  });
});

test('skill-frontmatter: extra key in an upload-capable skill fails (tree and ZIP); aidd keys are exempt', () => {
  scenario(({ tree, ctx }) => {
    assert.equal(ruleSkillFrontmatter(ctx).status, 'PASS'); // aidd has argument-hint but is not upload-capable
    put(tree, 'plugins/alpha-companion/skills/model-testing/SKILL.md', skillMd('model-testing', '2.0.0', 'argument-hint: "x"\n'));
    const r = ruleSkillFrontmatter({ treeRoot: tree, distDir: null });
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details.some((d) => d.includes('plugins/alpha-companion/skills/model-testing/SKILL.md') && d.includes('argument-hint')));
  });
  scenario(({ tree, dir, dist, ctx }) => {
    put(tree, 'plugins/alpha-companion/skills/model-testing/SKILL.md', skillMd('model-testing', '2.0.0', 'bogus: 1\n'));
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    // Tree now fails too; check that the ZIP is reported separately.
    const r = ruleSkillFrontmatter(ctx);
    assert.ok(r.details.some((d) => d.startsWith('model-testing-v2.0.0-lts.zip!model-testing/SKILL.md')));
  });
});

test('no-aidd-skill-zip: fails on a skill-style aidd ZIP name or layout, passes for the plugin ZIP', () => {
  scenario(({ dist, ctx }) => {
    assert.equal(ruleNoAiddSkillZip(ctx).status, 'PASS');
    writeFileSync(join(dist, 'aidd-orchestrator-v1.3.1-lts.zip'), writeZip([{ name: 'aidd-orchestrator/', dir: true }], { mtime: FIXED_DATE }));
    const r = ruleNoAiddSkillZip(ctx);
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details[0].startsWith('aidd-orchestrator-v1.3.1-lts.zip'));
  });
  scenario(({ dist, ctx }) => {
    writeFileSync(join(dist, 'renamed.zip'), writeZip([
      { name: 'aidd-orchestrator/', dir: true }, { name: 'aidd-orchestrator/SKILL.md', data: Buffer.from('x') },
    ], { mtime: FIXED_DATE }));
    const r = ruleNoAiddSkillZip(ctx);
    assert.equal(r.status, 'FAIL');
    assert.match(r.details[0], /renamed\.zip.*SKILL\.md/);
  });
});

test('license-in-zips and notice-in-zips: pass when present, fail naming the ZIP when absent', () => {
  scenario(({ ctx }) => {
    assert.equal(ruleLicenseInZips(ctx).status, 'PASS');
    assert.equal(ruleNoticeInZips(ctx).status, 'PASS');
  });
  scenario(({ ctx }) => {
    const r = ruleNoticeInZips(ctx);
    assert.equal(r.status, 'FAIL');
    assert.deepEqual(r.details, [
      'aidd-orchestrator-1.0.0.zip: missing aidd-orchestrator/NOTICE.txt',
      'alpha-companion-1.2.3.zip: missing alpha-companion/NOTICE.txt',
      'beta-content-0.1.0.zip: missing beta-content/NOTICE.txt',
    ]);
    assert.equal(ruleLicenseInZips(ctx).status, 'PASS');
  }, { notice: false });
});

test('license rule fails on a ZIP whose LICENSE.txt is nested instead of at the root folder', () => {
  scenario(({ dist, ctx }) => {
    writeFileSync(join(dist, 'odd-1.0.0.zip'), writeZip([
      { name: 'odd/', dir: true }, { name: 'odd/sub/LICENSE.txt', data: Buffer.from('x') },
    ], { mtime: FIXED_DATE }));
    const r = ruleLicenseInZips(ctx);
    assert.equal(r.status, 'FAIL');
    assert.deepEqual(r.details, ['odd-1.0.0.zip: missing odd/LICENSE.txt']);
  });
});

test('no-cr: fails on a CR byte in the tree and in a ZIP entry, listing the path', () => {
  scenario(({ tree, dist, ctx }) => {
    assert.equal(ruleNoCarriageReturns(ctx).status, 'PASS');
    put(tree, 'plugins/alpha-companion/README.md', 'line\r\nline\r\n');
    const r = ruleNoCarriageReturns({ treeRoot: tree, distDir: null });
    assert.equal(r.status, 'FAIL');
    assert.deepEqual(r.details, ['plugins/alpha-companion/README.md']);
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    assert.ok(ruleNoCarriageReturns(ctx).details.includes('alpha-companion-1.2.3.zip!alpha-companion/README.md'));
  });
});

test('path-budget: passes normally; fails for a file whose estimated Windows path + 40 reaches 260', () => {
  scenario(({ tree, ctx }) => {
    const ok = rulePathBudget(ctx);
    assert.equal(ok.status, 'PASS');
    assert.match(ok.note, /longest estimated path/);
    // Boundary: len + 40 < 260 passes, len + 40 === 260 fails.
    const prefix = windowsPathLength('alpha-companion', '1.2.3', '');
    const passLen = 259 - 40; // 219 is the longest passing total length
    const relOk = 'd/' + 'a'.repeat(passLen - prefix - 2);
    put(tree, `plugins/alpha-companion/${relOk}`);
    assert.equal(windowsPathLength('alpha-companion', '1.2.3', relOk), passLen);
    assert.equal(rulePathBudget(ctx).status, 'PASS');
    put(tree, `plugins/alpha-companion/${relOk}b`);
    const bad = rulePathBudget(ctx);
    assert.equal(bad.status, 'FAIL');
    assert.equal(bad.details.length, 1);
    assert.ok(bad.details[0].startsWith(`plugins/alpha-companion/${relOk}b:`));
  });
});

test('path-budget prefix template is the documented estimate', () => {
  assert.equal(WINDOWS_PATH_PREFIX_TEMPLATE, 'C:\\Users\\' + 'u'.repeat(20) + '\\.claude\\plugins\\cache\\devran\\');
});

test('privacy-terms: UNCHECKED without a term file, never a failure', () => {
  scenario(({ ctx }) => {
    const r = rulePrivacyTerms(ctx);
    assert.equal(r.status, 'UNCHECKED');
    assert.deepEqual(r.details, ['UNCHECKED privacy terms: no term file']);
  });
});

test('privacy-terms: finds a term in the tree and in ZIPs, reports file:line:term and never the line', () => {
  scenario(({ dir, tree, dist, ctx }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, '# comment\n\nSecretCorp\nother-term\n');
    const env = { PRIVACY_TERMS_FILE: termFile };
    const clean = rulePrivacyTerms({ ...ctx, env });
    assert.equal(clean.status, 'PASS');
    assert.equal(clean.note, '2 terms checked');

    put(tree, 'plugins/alpha-companion/README.md', '# title\nthe line mentions secretcorp here\n');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    const hit = rulePrivacyTerms({ ...ctx, env });
    assert.equal(hit.status, 'FAIL');
    assert.ok(hit.details.includes('plugins/alpha-companion/README.md:2:SecretCorp'));
    assert.ok(hit.details.includes('alpha-companion-1.2.3.zip!alpha-companion/README.md:2:SecretCorp'));
    assert.ok(hit.details.every((d) => !d.includes('the line mentions')), 'never prints the line');
  });
});

test('privacy-terms: a term in a file path is found; unreadable or empty term file fails', () => {
  scenario(({ dir, tree, ctx }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, 'clientname\n');
    put(tree, 'plugins/alpha-companion/clientname-notes.md', 'fine\n');
    const r = rulePrivacyTerms({ treeRoot: tree, distDir: null, env: { PRIVACY_TERMS_FILE: termFile } });
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details.some((d) => d.includes('(path)') && d.endsWith(':clientname')));
    assert.equal(rulePrivacyTerms({ ...ctx, env: { PRIVACY_TERMS_FILE: join(dir, 'missing.txt') } }).status, 'FAIL');
    writeFileSync(termFile, '# only comments\n');
    assert.equal(rulePrivacyTerms({ ...ctx, env: { PRIVACY_TERMS_FILE: termFile } }).status, 'FAIL');
  });
});

test('parseTerms ignores blanks, comments and surrounding whitespace', () => {
  assert.deepEqual(parseTerms('# c\n  a b  \n\r\nc\n'), ['a b', 'c']);
});

test('missing dist dir makes the ZIP rules fail instead of being skipped', () => {
  scenario(({ tree }) => {
    const res = runAllRules({ treeRoot: tree, distDir: join(tree, 'no-such-dist'), env: {} });
    for (const id of ['no-aidd-skill-zip', 'zip-root', 'license-in-zips', 'notice-in-zips']) {
      assert.equal(res.find((r) => r.id === id).status, 'FAIL');
    }
  });
});

test('the checks never modify the ZIPs they inspect', () => {
  scenario(({ dist, ctx }) => {
    const before = readFileSync(join(dist, 'alpha-companion-1.2.3.zip'));
    runAllRules(ctx);
    assert.ok(before.equals(readFileSync(join(dist, 'alpha-companion-1.2.3.zip'))));
  });
});

test('expectedRoot derives the root folder from the ZIP name', () => {
  assert.equal(expectedRoot('model-testing-v2.1.2-lts.zip'), 'model-testing');
  assert.equal(expectedRoot('author-voice-v2.0.1-lts.zip'), 'author-voice');
  assert.equal(expectedRoot('model-testing-1.0.4.zip'), 'model-testing');
  assert.equal(expectedRoot('aidd-orchestrator-1.0.0.zip'), 'aidd-orchestrator');
  assert.equal(expectedRoot('renamed.zip'), null);
});

test('zip-root: passes for built ZIPs; fails when ANY entry (not just the first) is outside the root folder', () => {
  scenario(({ dist, ctx }) => {
    assert.equal(ruleZipRoot(ctx).status, 'PASS');
    writeFileSync(join(dist, 'gamma-1.0.0.zip'), writeZip([
      { name: 'gamma/', dir: true }, { name: 'gamma/LICENSE.txt', data: Buffer.from('x') }, { name: 'stray.txt', data: Buffer.from('x') },
    ], { mtime: FIXED_DATE }));
    const r = ruleZipRoot(ctx);
    assert.equal(r.status, 'FAIL');
    assert.deepEqual(r.details, ['gamma-1.0.0.zip: stray.txt is outside gamma/']);
  });
  scenario(({ dist, ctx }) => {
    // Right first entry, wrong folder name for the package.
    writeFileSync(join(dist, 'delta-1.0.0.zip'), writeZip([{ name: 'other/', dir: true }, { name: 'other/a', data: Buffer.from('x') }], { mtime: FIXED_DATE }));
    const r = ruleZipRoot(ctx);
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details.includes('delta-1.0.0.zip: no delta/ directory entry'));
    assert.ok(r.details.includes('delta-1.0.0.zip: other/a is outside delta/'));
    // An unrecognised ZIP name is a failure too.
    writeFileSync(join(dist, 'weird.zip'), writeZip([{ name: 'weird/', dir: true }], { mtime: FIXED_DATE }));
    assert.ok(ruleZipRoot(ctx).details.some((d) => d.startsWith('weird.zip: file name matches neither')));
  });
});

test('license rule uses the root named after the package, so a wrong-root ZIP does not pass', () => {
  scenario(({ dist, ctx }) => {
    writeFileSync(join(dist, 'eps-1.0.0.zip'), writeZip([{ name: 'wrong/', dir: true }, { name: 'wrong/LICENSE.txt', data: Buffer.from('x') }], { mtime: FIXED_DATE }));
    assert.deepEqual(ruleLicenseInZips(ctx).details, ['eps-1.0.0.zip: missing eps/LICENSE.txt']);
  });
});

test('privacy-terms: non-ASCII terms (u-umlaut, s-cedilla) are found in tree files and inside ZIPs', () => {
  scenario(({ dir, tree, dist, ctx }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, '\uFEFFM\u00fcller-Test\n\u015Eirket Ornek\n');
    const env = { PRIVACY_TERMS_FILE: termFile };
    assert.equal(rulePrivacyTerms({ ...ctx, env }).status, 'PASS');
    put(tree, 'plugins/alpha-companion/README.md', '# t\nBy M\u00fcller-Test here\n\u015eirket ornek too\n');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    const hit = rulePrivacyTerms({ ...ctx, env });
    assert.equal(hit.status, 'FAIL');
    for (const where of ['plugins/alpha-companion/README.md', 'alpha-companion-1.2.3.zip!alpha-companion/README.md']) {
      assert.ok(hit.details.includes(`${where}:2:M\u00fcller-Test`), `${where} umlaut term`);
      assert.ok(hit.details.includes(`${where}:3:\u015Eirket Ornek`), `${where} cedilla term (case-insensitive)`);
    }
    assert.ok(hit.details.every((d) => !d.includes('By M')), 'never prints the line');
  });
});

test('privacy-terms: decomposed (NFD) text matches a composed term and vice versa; non-ASCII file names are scanned', () => {
  scenario(({ dir, tree, ctx }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, 'm\u00fcller\n');
    put(tree, 'plugins/alpha-companion/nfd.md', 'mu\u0308ller\n');
    put(tree, 'plugins/alpha-companion/m\u00fcller-notes.md', 'fine\n');
    const r = rulePrivacyTerms({ treeRoot: tree, distDir: null, env: { PRIVACY_TERMS_FILE: termFile } });
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details.includes('plugins/alpha-companion/nfd.md:1:m\u00fcller'));
    assert.ok(r.details.some((d) => d.includes('m\u00fcller-notes.md (path)')));
  });
});

test('scanBuffer: raw UTF-8 bytes are matched even when the file does not decode cleanly', () => {
  const details = [];
  const buf = Buffer.concat([Buffer.from([0xff, 0xfe, 0x0a]), Buffer.from('\u015Eirket', 'utf8'), Buffer.from([0x0a, 0xc3])]);
  scanBuffer('bin.dat', buf, ['\u015Eirket'], details);
  assert.ok(details.length >= 1 && details.every((d) => d.endsWith(':\u015Eirket')));
  const none = [];
  scanBuffer('bin.dat', Buffer.from([0xff, 0xfe]), ['\u015Eirket'], none);
  assert.deepEqual(none, []);
});

const hits = (terms, text, label = 'f') => { const d = []; scanText(label, text, terms, d); return d; };

test('privacy-terms: "re:" lines are case-sensitive regular expressions; other lines stay literal and case-insensitive', () => {
  assert.deepEqual(hits(['re:local_[0-9a-f]{8}'], 'x\nid local_0a1b2c3d here\n'), ['f:2:re:local_[0-9a-f]{8}']);
  assert.deepEqual(hits(['re:local_[0-9a-f]{8}'], 'LOCAL_0A1B2C3D\nlocal_xyz\n'), []); // case-sensitive, no match
  assert.deepEqual(hits(['re:^Secret'], 'a Secret\nSecret b\n'), ['f:2:re:^Secret']);
  assert.deepEqual(hits(['LiTeRaL'], 'a literal b'), ['f:1:LiTeRaL']);
  // A literal is not interpreted as a regex.
  assert.deepEqual(hits(['a.c'], 'abc'), []);
});

test('privacy-terms: regex findings in files and ZIPs are reported as file:line:re:pattern, never the line', () => {
  scenario(({ dir, tree, dist, ctx }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, 're:local_[0-9a-f]{8}\nzz-synthetic-term-zz\n');
    const env = { PRIVACY_TERMS_FILE: termFile };
    assert.equal(rulePrivacyTerms({ ...ctx, env }).status, 'PASS');
    put(tree, 'plugins/alpha-companion/README.md', '# t\nsession local_0a1b2c3d was here\n');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    const r = rulePrivacyTerms({ ...ctx, env });
    assert.equal(r.status, 'FAIL');
    assert.ok(r.details.includes('plugins/alpha-companion/README.md:2:re:local_[0-9a-f]{8}'));
    assert.ok(r.details.includes('alpha-companion-1.2.3.zip!alpha-companion/README.md:2:re:local_[0-9a-f]{8}'));
    assert.ok(r.details.every((d) => !d.includes('was here')));
  });
});

test('privacy-terms: an invalid regex is a usage error naming the line but not the pattern', () => {
  scenario(({ dir, ctx }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, 'ok\nre:([unclosed\n');
    assert.throws(() => rulePrivacyTerms({ ...ctx, env: { PRIVACY_TERMS_FILE: termFile } }),
      (e) => e instanceof UsageError && /line 2: invalid regular expression/.test(e.message) && !e.message.includes('unclosed'));
    writeFileSync(termFile, 're:\n');
    assert.throws(() => rulePrivacyTerms({ ...ctx, env: { PRIVACY_TERMS_FILE: termFile } }), UsageError);
    assert.deepEqual(invalidRegexLines('# c\nre:a+\nre:(\n\nre:[\n'), ['line 3: invalid regular expression', 'line 5: invalid regular expression']);
  });
});

test('check-packages CLI: invalid regex in the term file exits 2', () => {
  scenario(({ dir, tree, dist }) => {
    const termFile = join(dir, 'terms.txt');
    writeFileSync(termFile, 're:(\n');
    const script = fileURLToPath(new URL('../../scripts/check-packages.mjs', import.meta.url));
    const r = spawnSync(process.execPath, [script, '--tree', tree, '--dist', dist], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, PRIVACY_TERMS_FILE: termFile } });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /invalid regular expression/);
  });
});

test('privacy-terms: literal matching folds Turkish dotted/dotless I in both directions', () => {
  const dotted = '\u0130stanbul';
  assert.equal(hits([dotted], 'ISTANBUL').length, 1);
  assert.equal(hits([dotted], 'istanbul').length, 1);
  assert.equal(hits(['ISTANBUL'], `visit ${dotted}`).length, 1);
  assert.equal(hits(['istanbul'], `visit ${dotted}`).length, 1);
  assert.equal(hits(['\u0131sparta'], 'ISPARTA').length, 1); // dotless i
  assert.equal(hits(['ISPARTA'], '\u0131sparta').length, 1);
  assert.equal(hits([dotted], 'ankara').length, 0);
});

test('no-cr: binary files (NUL in the first 8 KiB) are skipped and listed; text files keep the strict rule', () => {
  scenario(({ tree, dist, ctx }) => {
    put(tree, 'plugins/alpha-companion/img.bin', Buffer.from([0x89, 0x50, 0x00, 0x0d, 0x0a, 0x1a]));
    put(tree, 'plugins/alpha-companion/late.bin', Buffer.concat([Buffer.alloc(9000, 0x61), Buffer.from([0x00, 0x0d])]));
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    const r = ruleNoCarriageReturns(ctx);
    // late.bin has its first NUL after 8 KiB, so it counts as text and its CR fails.
    assert.equal(r.status, 'FAIL');
    assert.deepEqual(r.details.filter((d) => d.startsWith('plugins/')), ['plugins/alpha-companion/late.bin']);
    assert.ok(r.skippedBinary.includes('plugins/alpha-companion/img.bin'));
    assert.ok(r.skippedBinary.includes('alpha-companion-1.2.3.zip!alpha-companion/img.bin'));
    assert.match(r.note, /skipped \d+ binary file\(s\): .*img\.bin/);
    put(tree, 'plugins/alpha-companion/late.bin', 'ok\n');
    buildFromTree(tree, dist, { mtime: FIXED_DATE });
    const ok = ruleNoCarriageReturns(ctx);
    assert.equal(ok.status, 'PASS');
    assert.ok(ok.skippedBinary.length >= 2);
    put(tree, 'plugins/alpha-companion/README.md', 'a\r\n');
    assert.equal(ruleNoCarriageReturns({ treeRoot: tree, distDir: null }).status, 'FAIL');
  });
});

test('isBinary looks only at the first 8 KiB', () => {
  assert.equal(isBinary(Buffer.from([1, 0, 2])), true);
  assert.equal(isBinary(Buffer.concat([Buffer.alloc(8192, 0x41), Buffer.from([0])])), false);
  assert.equal(isBinary(Buffer.from('plain text\r\n')), false);
});

test('parseTerms does not trim "re:" patterns (only the line ending); literals are trimmed', () => {
  assert.deepEqual(parseTerms('re:foo \r\n  lit  \n  re:bar \n'), ['re:foo ', 'lit', 're:bar ']);
  assert.deepEqual(hits(['re:foo '], 'a foo b\nfoo'), ['f:1:re:foo ']);
  assert.deepEqual(invalidRegexLines('re:ok \nre:(\n'), ['line 2: invalid regular expression']);
});

// --expect-fail: documented allow-list for rules that are known to FAIL (notice-in-zips until T-07).

const cli = (tree, dist, extra = [], env = {}) => {
  const script = fileURLToPath(new URL('../../scripts/check-packages.mjs', import.meta.url));
  return spawnSync(process.execPath, [script, '--tree', tree, '--dist', dist, ...extra], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, ...env } });
};

test('RULE_IDS lists exactly the ids runAllRules reports, in order (also when dist is missing)', () => {
  scenario(({ ctx }) => {
    assert.deepEqual(runAllRules(ctx).map((r) => r.id), RULE_IDS);
    assert.deepEqual(runAllRules({ ...ctx, distDir: join(ctx.distDir, 'nope') }).map((r) => r.id), RULE_IDS);
  });
});

test('applyExpectedFailures: a failing listed rule becomes EXPECTED FAIL, others are untouched', () => {
  scenario(({ ctx }) => {
    const all = runAllRules(ctx);
    const { results, problems } = applyExpectedFailures(all, ['notice-in-zips', 'notice-in-zips']);
    assert.deepEqual(problems, []);
    assert.equal(results.find((r) => r.id === 'notice-in-zips').status, EXPECTED_FAIL);
    assert.deepEqual(results.find((r) => r.id === 'notice-in-zips').details, all.find((r) => r.id === 'notice-in-zips').details);
    assert.deepEqual(results.filter((r) => r.id !== 'notice-in-zips'), all.filter((r) => r.id !== 'notice-in-zips'));
  }, { notice: false });
});

test('applyExpectedFailures: a listed rule that passes (or is unchecked) is a problem naming the flag to remove', () => {
  scenario(({ ctx }) => {
    const { results, problems } = applyExpectedFailures(runAllRules(ctx), ['notice-in-zips', 'privacy-terms']);
    assert.equal(problems.length, 2);
    assert.match(problems[0], /notice-in-zips: expected FAIL .* but the rule is PASS; remove --expect-fail notice-in-zips/);
    assert.match(problems[1], /privacy-terms: .* UNCHECKED; remove --expect-fail privacy-terms/);
    assert.equal(results.find((r) => r.id === 'notice-in-zips').status, 'PASS');
  });
});

test('applyExpectedFailures: an unknown rule id is a UsageError', () => {
  assert.throws(() => applyExpectedFailures([], ['notice-in-zip']), (e) => e instanceof UsageError && /unknown rule for --expect-fail: notice-in-zip/.test(e.message));
});

test('check-packages CLI: the expected rule fails -> EXPECTED FAIL line, exit 0', () => {
  scenario(({ tree, dist }) => {
    const bare = cli(tree, dist);
    assert.equal(bare.status, 1);
    const r = cli(tree, dist, ['--expect-fail', 'notice-in-zips']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^EXPECTED FAIL notice-in-zips: /m);
    assert.match(r.stdout, /missing alpha-companion\/NOTICE\.txt/);
    assert.match(r.stdout, /summary: 6 PASS, 0 FAIL, 1 EXPECTED FAIL \(notice-in-zips\), 1 UNCHECKED \(privacy-terms\)/);
  }, { notice: false });
});

test('check-packages CLI: another rule that fails still exits 1, the expected one stays EXPECTED FAIL', () => {
  scenario(({ tree, dist }) => {
    put(tree, 'plugins/alpha-companion/README.md', '# a\r\nb\r\n');
    const r = cli(tree, dist, ['--expect-fail', 'notice-in-zips']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^EXPECTED FAIL notice-in-zips: /m);
    assert.match(r.stdout, /^FAIL\s+no-cr: /m);
    assert.match(r.stdout, /1 FAIL \(no-cr\), 1 EXPECTED FAIL \(notice-in-zips\)/);
  }, { notice: false });
});

test('check-packages CLI: the expected rule passes -> exit 1 with a message to remove the flag', () => {
  scenario(({ tree, dist }) => {
    const r = cli(tree, dist, ['--expect-fail', 'notice-in-zips']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /^ERROR\s+notice-in-zips: expected FAIL .* but the rule is PASS; remove --expect-fail notice-in-zips/m);
    assert.match(r.stdout, /^PASS\s+notice-in-zips: /m);
  });
});

test('check-packages CLI: an unknown rule name exits 2 before any check runs', () => {
  scenario(({ tree, dist }) => {
    const r = cli(tree, dist, ['--expect-fail', 'no-such-rule']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /unknown rule for --expect-fail: no-such-rule/);
    assert.equal(r.stdout, '');
  });
});
