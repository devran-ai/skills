// Ways to reach page states that the rendering contract checks beyond the portal and the first create screen.
// Generated flows add entries here, for example: 'case-view': (page) => submitNewCase(page).
import type { Page } from '@playwright/test';

export const contractStates: Record<string, (page: Page) => Promise<void>> = {};
