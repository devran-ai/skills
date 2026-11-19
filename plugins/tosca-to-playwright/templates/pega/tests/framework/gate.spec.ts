// Self-tests of the environment gate with a fake ping and clock.
import { expect, test } from '@playwright/test';
import { parseEnvironment } from '../../src/config/settings';
import { EnvironmentUnavailableError, waitForEnvironment } from '../../src/pega/environment-gate';

const env = parseEnvironment({ name: 't', origin: 'https://pega.example.com', paths: { login: '/l', portal: '/p', ping: '/ping' }, gate: { intervalSeconds: 10, boundSeconds: 60 }, browser: { locale: 'en-US', timezoneId: 'UTC' }, personas: { A: { userVariable: 'U', passwordVariable: 'P', label: 'a' } } }, 'x.json');

function fake(statuses: number[]) {
  let t = 0;
  const clock = { now: () => t, sleep: async (ms: number) => { t += ms; } };
  const request = { get: async () => ({ status: () => statuses.shift() ?? 200 }) };
  return { clock, request: request as unknown as Parameters<typeof waitForEnvironment>[0] };
}

test('503 is polled until 200', async () => {
  const { clock, request } = fake([503, 503, 200]);
  const seen: number[] = [];
  await waitForEnvironment(request, env, (_a, s) => seen.push(s), clock);
  expect(seen).toEqual([503, 503, 200]);
});

test('another status fails at once with a structured outcome', async () => {
  const { clock, request } = fake([500]);
  const error = await waitForEnvironment(request, env, () => {}, clock).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(EnvironmentUnavailableError);
  expect((error as EnvironmentUnavailableError).gateOutcome).toBe('http-status');
});
