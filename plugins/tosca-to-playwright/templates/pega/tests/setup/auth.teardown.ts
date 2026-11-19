// No live session cookie stays on disk after a run.
import { rmSync } from 'node:fs';
import { test } from '@playwright/test';
import { authDirectory } from '../../src/pega/session';

test('delete storage states', () => {
  rmSync(authDirectory, { recursive: true, force: true });
});
