// Self-tests of the table helper (Tosca table steering) on a static grid.
import { expect, test } from '@playwright/test';
import { BindingError } from '../../src/pega/fields';
import { Table } from '../../src/pega/tables';

const html = `<table aria-label="Cases"><thead><tr><th>Case ID</th><th>Status</th><th>Owner</th></tr></thead>
<tbody><tr><td>PLR-1</td><td>New</td><td>Ann</td></tr><tr><td>PLR-2</td><td>Resolved</td><td>Bob</td></tr></tbody></table>`;

test('row by business key, cell by column header, row by absolute position', async ({ page }) => {
  await page.setContent(html);
  const t = new Table(page.getByRole('table', { name: 'Cases' }));
  const row = await t.rowWhere('Case ID', 'PLR-2');
  expect(await t.cellText(row, 'Status')).toBe('Resolved');
  expect(await t.cellText(t.rowAt(1), 'Owner')).toBe('Ann');
});

test('an unknown column or a missing key is a binding error', async ({ page }) => {
  await page.setContent(html);
  const t = new Table(page.getByRole('table', { name: 'Cases' }));
  await expect(t.columnIndex('Priority')).rejects.toThrow(BindingError);
  await expect(t.rowWhere('Case ID', 'PLR-9')).rejects.toThrow(/not found/);
});
