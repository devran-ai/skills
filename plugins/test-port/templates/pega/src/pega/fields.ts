// Constellation form fields. Test ids are label-derived: "<Label>:<control>:control" for inputs and
// "<Label>:field-value-item:value" for read-only values (proven on Infinity '26.1.1). A label change changes the
// test id; the rendering-contract test catches that first.
import { expect, type Locator, type Page } from '@playwright/test';

export type ControlKind = 'input' | 'currency-input' | 'number-input' | 'combo-box' | 'text-area' | 'email-input' | 'phone-input' | 'url-input';

export class BindingError extends Error {
  override name = 'BindingError';
}

export class Fields {
  constructor(private readonly scope: Page | Locator) {}

  control(label: string, kind: ControlKind = 'input'): Locator {
    return this.scope.getByTestId(`${label}:${kind}:control`);
  }

  input(label: string): Locator {
    return this.control(label, 'input');
  }

  currency(label: string): Locator {
    return this.control(label, 'currency-input');
  }

  number(label: string): Locator {
    return this.control(label, 'number-input');
  }

  // Read-only value (dd). Its text includes hidden screen-reader text for empty and currency values.
  value(label: string): Locator {
    return this.scope.getByTestId(`${label}:field-value-item:value`);
  }

  // Editable combobox (data reference): type the display text, choose the option, verify the input shows it.
  async choose(label: string, displayText: string, page: Page): Promise<void> {
    const box = this.control(label, 'combo-box');
    await box.pressSequentially(displayText);
    await page.getByRole('option', { name: displayText, exact: true }).click();
    await expect(box, `option "${displayText}" was not selected`).toHaveValue(displayText);
  }

  // Segmented date: a group named after the label with month, day and year spinbuttons. The part test ids
  // (:date-input:control-day) are unique only per page, so the group's accessible name is used.
  async date(label: string, value: { year: number; month: number; day: number }): Promise<void> {
    const group = this.scope.getByRole('group', { name: label, exact: true });
    await group.getByRole('spinbutton', { name: 'month' }).fill(String(value.month).padStart(2, '0'));
    await group.getByRole('spinbutton', { name: 'day' }).fill(String(value.day).padStart(2, '0'));
    await group.getByRole('spinbutton', { name: 'year' }).fill(String(value.year));
  }

  async check(label: string, checked: boolean): Promise<void> {
    await this.scope.getByRole('checkbox', { name: label, exact: true }).setChecked(checked);
  }

  async radio(group: string, option: string): Promise<void> {
    await this.scope.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name: option, exact: true }).check();
  }
}

// Reads one element's text. Not found or ambiguous is a binding defect of the framework, never a product result.
export async function readText(locator: Locator, description: string, timeout = 10_000): Promise<string> {
  try {
    await expect(locator).toHaveCount(1, { timeout });
  } catch (error) {
    const count = await locator.count();
    if (count === 1) throw error;
    throw new BindingError(count === 0 ? `${description}: element not found` : `${description}: ambiguous, ${count} elements match`);
  }
  return ((await locator.textContent()) ?? '').trim();
}
