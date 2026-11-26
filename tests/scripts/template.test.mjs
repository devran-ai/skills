import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderTemplate } from '../../scripts/lib/template.mjs';

const values = { name: () => 'casework', version: (a) => (a ? `v-${a}` : 'v-own'), empty: () => undefined };
const render = (text, flags = []) => renderTemplate(text, { flags: new Set(flags), values, source: 't' });

test('tokens: plain, with an argument, repeated on one line', () => {
  assert.equal(render('{{name}} {{version}} {{version:wiki-pages}} {{name}}'), 'casework v-own v-wiki-pages casework');
});

test('if blocks: a flag keeps the block, no flag drops it, a comma means any of them, ! negates', () => {
  const t = 'a\n{{#if x}}\nonly x\n{{/if}}\n{{#if y,z}}\ny or z\n{{/if}}\n{{#if !x}}\nnot x\n{{/if}}\nb';
  assert.equal(render(t, ['x']), 'a\nonly x\nb');
  assert.equal(render(t, ['z']), 'a\ny or z\nnot x\nb');
  assert.equal(render(t, []), 'a\nnot x\nb');
});

test('if blocks nest, and a dropped outer block drops the inner one whatever its flag', () => {
  const t = '{{#if a}}\nA\n{{#if b}}\nAB\n{{/if}}\n{{/if}}\nend';
  assert.equal(render(t, ['a', 'b']), 'A\nAB\nend');
  assert.equal(render(t, ['a']), 'A\nend');
  assert.equal(render(t, ['b']), 'end');
});

test('a token inside a dropped block is not looked up, so a block can guard a value that does not exist', () => {
  assert.equal(render('{{#if x}}\n{{empty}}\n{{/if}}\nok'), 'ok');
});

test('errors name the source and the line: unknown token, missing value, unbalanced blocks, stray braces', () => {
  assert.throws(() => render('a\n{{nope}}'), /t:2: unknown token \{\{nope\}\}/);
  assert.throws(() => render('{{empty}}'), /t:1: token \{\{empty\}\} has no value/);
  assert.throws(() => render('x\n{{/if}}'), /t:2: \{\{\/if\}\} without/);
  assert.throws(() => render('{{#if x}}\nnever closed'), /not closed/);
  assert.throws(() => render('a {{ b'), /t:1: stray/);
  assert.throws(() => render('a }} b'), /t:1: stray/);
  assert.throws(() => render('{{Name}}'), /stray/, 'upper-case names are not tokens');
});

test('a value that contains braces is an error too, so no marker can reach the output through a value', () => {
  assert.throws(() => renderTemplate('{{a}}', { values: { a: () => '{{b}}' }, source: 't' }), /stray/);
});
