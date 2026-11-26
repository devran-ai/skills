// Tiny template renderer for the install-package texts (Node stdlib only).
//
//   {{#if a,b}} ... {{/if}}   a line of its own; kept when any listed flag is set; "!a" negates. Blocks may nest.
//   {{token}} / {{token:arg}} replaced by values[token] (a string, or a function of arg)
//
// An unknown token, an unbalanced block or a leftover "{{" or "}}" is an error that names the source and line,
// so a text can never ship with a raw marker in it.

const TOKEN = /\{\{([a-z_]+)(?::([a-z0-9-]+))?\}\}/g;
const IF_OPEN = /^\{\{#if ([^}]+)\}\}$/;
const IF_CLOSE = '{{/if}}';

const flagTrue = (spec, flags) => spec.split(',').map((s) => s.trim()).some((n) => (n.startsWith('!') ? !flags.has(n.slice(1)) : flags.has(n)));

/** Renders text. `flags` is a Set of names, `values` maps token names to a string or a function of the argument. */
export function renderTemplate(text, { flags = new Set(), values = {}, source = 'template' } = {}) {
  const out = [];
  const stack = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const where = `${source}:${i + 1}`;
    const open = IF_OPEN.exec(line);
    if (open) { stack.push(flagTrue(open[1], flags)); return; }
    if (line === IF_CLOSE) {
      if (!stack.length) throw new Error(`${where}: {{/if}} without {{#if}}`);
      stack.pop();
      return;
    }
    if (stack.some((on) => !on)) return;
    const rendered = line.replace(TOKEN, (m, name, arg) => {
      const v = values[name];
      if (v === undefined) throw new Error(`${where}: unknown token ${m}`);
      const r = typeof v === 'function' ? v(arg) : v;
      if (r === undefined || r === null) throw new Error(`${where}: token ${m} has no value${arg ? ` for "${arg}"` : ''}`);
      return String(r);
    });
    if (rendered.includes('{{') || rendered.includes('}}')) throw new Error(`${where}: stray {{ or }} in "${rendered.slice(0, 60)}"`);
    out.push(rendered);
  });
  if (stack.length) throw new Error(`${source}: {{#if}} block is not closed`);
  return out.join('\n');
}
