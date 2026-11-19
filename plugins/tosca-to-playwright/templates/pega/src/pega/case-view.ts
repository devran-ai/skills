// Constellation case view: case ID, current stage, assignments and assignment actions.
import { expect, type Locator, type Page } from '@playwright/test';
import { readText } from './fields';

const CASE_ID = /^[A-Z]+-\d+$/;

export class CaseView {
  constructor(private readonly page: Page) {}

  caseIdItem(): Locator {
    return this.page.getByTestId(':case-view:subheading').getByRole('listitem').filter({ hasText: CASE_ID });
  }

  // Locale pinned: the stage list names the current stage "Stage <name>, Current".
  currentStage(): Locator {
    return this.page.getByRole('list', { name: 'Case stages' }).getByRole('button', { name: /, Current$/ });
  }

  // Ready marker: case ID and current stage rendered. Returns the case ID.
  async ready(): Promise<string> {
    await expect(this.caseIdItem(), 'case view did not open').toBeVisible({ timeout: 30_000 });
    await expect(this.currentStage(), 'case stages did not render').toBeVisible();
    const caseId = await readText(this.caseIdItem(), 'Case ID');
    expect(caseId, 'case ID').toMatch(CASE_ID);
    return caseId;
  }

  async stage(): Promise<string> {
    return readText(this.currentStage(), 'Current stage');
  }

  // Idempotent: clicks only when collapsed.
  async expandAssignments(): Promise<void> {
    const toggle = this.page.getByTestId(':hierarchical-assignments:toggle-action');
    if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  }

  async assignmentLabel(): Promise<string> {
    return readText(this.page.getByTestId(':hierarchical-assignments:').getByTestId(':assignment:label'), 'Assignment label', 5_000);
  }

  // The assignee test id sits on a container and on the button inside it; the button carries the routing target.
  async assignee(): Promise<string> {
    const panel = this.page.getByTestId(':hierarchical-assignments:');
    return readText(panel.getByRole('button').and(panel.getByTestId(':assignment:assignee')), 'Assignee', 5_000);
  }

  submit(): Locator {
    return this.page.getByTestId(':assignment-action-buttons:submit');
  }

  cancel(): Locator {
    return this.page.getByTestId(':assignment-action-buttons:cancel');
  }
}
// Attachments are not in this layer yet: they are added and proven when a client inventory uses them.
