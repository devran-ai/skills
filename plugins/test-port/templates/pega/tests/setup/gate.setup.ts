// Environment gate: when it fails, no dependent test runs.
import { test } from '@playwright/test';
import { loadEnvironment } from '../../src/config/settings';
import { gateWithAnnotations } from '../../src/pega/environment-gate';

const environment = loadEnvironment();

test('environment is available', async ({ request }) => {
  test.setTimeout((environment.gate.boundSeconds + 60) * 1000);
  await gateWithAnnotations(request, environment, (type, description) => test.info().annotations.push({ type, description }));
});
