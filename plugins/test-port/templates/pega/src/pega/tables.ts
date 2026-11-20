// Tables and repeating grids, by role. Replaces Tosca table steering:
//   row by business key  -> Tosca Constraint / $-steering on a column ("header-relative")
//   row by position      -> Tosca #n (absolute, 1-based; header row not counted)
//   cell by column name  -> Tosca $Column
// Columns are found by their header text, never by a fixed index, so a reordered column does not break a test.
import { expect, type Locator } from '@playwright/test';
import { BindingError, readText } from './fields';

export class Table {
  constructor(private readonly table: Locator) {}

  // Index of the column whose header has exactly this text (0-based), or a BindingError.
  async columnIndex(header: string): Promise<number> {
    const headers = this.table.getByRole('columnheader');
    await expect(headers.first(), 'table has no column headers').toBeVisible();
    const texts = (await headers.allTextContents()).map((t) => t.trim());
    const hits = texts.flatMap((t, i) => (t === header ? [i] : []));
    if (hits.length !== 1) throw new BindingError(`column "${header}": ${hits.length === 0 ? 'not found' : 'ambiguous'} (headers: ${texts.join(' | ')})`);
    return hits[0] as number;
  }

  // Rows that hold data cells. Locators inside filter() are matched relative to each row, so they start from the page.
  dataRows(): Locator {
    const page = this.table.page();
    return this.table.getByRole('row').filter({ has: page.getByRole('cell').or(page.getByRole('gridcell')) });
  }

  // The one data row whose cell in `column` has exactly `value`.
  async rowWhere(column: string, value: string): Promise<Locator> {
    const index = await this.columnIndex(column);
    const rows = this.dataRows();
    const count = await rows.count();
    const matches: number[] = [];
    for (let i = 0; i < count; i++) {
      const cell = rows.nth(i).getByRole('cell').or(rows.nth(i).getByRole('gridcell')).nth(index);
      if (((await cell.textContent()) ?? '').trim() === value) matches.push(i);
    }
    if (matches.length !== 1) throw new BindingError(`row with ${column} = "${value}": ${matches.length === 0 ? 'not found' : `${matches.length} rows match`}`);
    return rows.nth(matches[0] as number);
  }

  // Tosca #n: absolute 1-based data row.
  rowAt(position: number): Locator {
    if (!Number.isInteger(position) || position < 1) throw new Error(`row position must be 1 or more, got ${position}`);
    return this.dataRows().nth(position - 1);
  }

  async cell(row: Locator, column: string): Promise<Locator> {
    const index = await this.columnIndex(column);
    return row.getByRole('cell').or(row.getByRole('gridcell')).nth(index);
  }

  async cellText(row: Locator, column: string): Promise<string> {
    return readText(await this.cell(row, column), `cell "${column}"`);
  }
}
