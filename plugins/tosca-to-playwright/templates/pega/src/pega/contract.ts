// Rendering contract: each test id must resolve to exactly one element in a page state.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { configFolder, projectRoot } from '../config/settings';
import { contractStates } from '../contract-states';
import { startCase } from './portal';

export interface ContractState {
  name: string;
  persona: string;
  caseType?: string;
  reach?: string;
  testIds: string[];
}

export function loadContract(): ContractState[] {
  return (JSON.parse(readFileSync(join(projectRoot, configFolder, 'contract.json'), 'utf8')) as { states: ContractState[] }).states;
}

export async function reachState(page: Page, state: ContractState): Promise<void> {
  if (state.caseType !== undefined) await startCase(page, state.caseType);
  if (state.reach === undefined) return;
  const reach = contractStates[state.reach];
  if (reach === undefined) throw new Error(`contract state "${state.reach}" is not defined in src/contract-states.ts`);
  await reach(page);
}

// Test ids that do not resolve to exactly one element, with their count. Each id gets up to `timeout` ms to
// render (widgets appear after the page's ready marker), then the count at that moment is reported.
export async function contractProblems(page: Page, testIds: string[], timeout = 15_000): Promise<string[]> {
  const problems: string[] = [];
  for (const id of testIds) {
    const locator = page.getByTestId(id);
    try {
      await expect(locator).toHaveCount(1, { timeout });
    } catch {
      problems.push(`${id}: ${await locator.count()} elements`);
    }
  }
  return problems;
}
