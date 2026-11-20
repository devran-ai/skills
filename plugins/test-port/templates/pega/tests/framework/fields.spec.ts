// Self-tests of the Pega field helpers on a static page shaped like Constellation markup (test ids from '26.1.1).
import { expect, test } from '@playwright/test';
import { BindingError, Fields, readText } from '../../src/pega/fields';

const html = `
<label>Full name<input data-testid="Full name:input:control"></label>
<label>Requested amount<input data-testid="Requested amount:currency-input:control"></label>
<label>Loan term<input data-testid="Loan term (months):number-input:control"></label>
<dl><dt>Eligibility status</dt><dd data-testid="Eligibility status:field-value-item:value">Eligible</dd></dl>
<dd data-testid="Twice:field-value-item:value">a</dd><dd data-testid="Twice:field-value-item:value">b</dd>
<fieldset role="group" aria-label="Date of birth"><input role="spinbutton" aria-label="month"><input role="spinbutton" aria-label="day"><input role="spinbutton" aria-label="year"></fieldset>`;

test('inputs, currency, number and read-only values resolve by label-derived test id', async ({ page }) => {
  await page.setContent(html);
  const f = new Fields(page);
  await f.input('Full name').fill('Ann');
  await f.currency('Requested amount').fill('5000');
  await f.number('Loan term (months)').fill('12');
  await expect(f.input('Full name')).toHaveValue('Ann');
  await expect(f.currency('Requested amount')).toHaveValue('5000');
  expect(await readText(f.value('Eligibility status'), 'Eligibility status')).toBe('Eligible');
});

test('segmented date fills month, day and year inside the labelled group', async ({ page }) => {
  await page.setContent(html);
  await new Fields(page).date('Date of birth', { year: 1990, month: 3, day: 7 });
  const group = page.getByRole('group', { name: 'Date of birth' });
  await expect(group.getByRole('spinbutton', { name: 'month' })).toHaveValue('03');
  await expect(group.getByRole('spinbutton', { name: 'year' })).toHaveValue('1990');
});

test('a missing or ambiguous field is a binding error, not a product result', async ({ page }) => {
  await page.setContent(html);
  const f = new Fields(page);
  await expect(readText(f.value('Nope'), 'Nope', 500)).rejects.toThrow(BindingError);
  await expect(readText(f.value('Twice'), 'Twice', 500)).rejects.toThrow(/ambiguous, 2 elements/);
});
