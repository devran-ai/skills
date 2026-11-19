// Self-tests of the configuration loader: no application needed.
import { expect, test } from '@playwright/test';
import { ConfigurationError, accountIndex, maxWorkers, parseEnvironment, parseShard } from '../../src/config/settings';

const base = {
  name: 't', origin: 'https://pega.example.com', paths: { login: '/prweb/', portal: '/prweb/app/x', ping: '/ping' },
  gate: { intervalSeconds: 1, boundSeconds: 5 }, browser: { locale: 'en-US', timezoneId: 'UTC' },
  personas: { A: [{ userVariable: 'U1', passwordVariable: 'P1', label: 'a1' }, { userVariable: 'U2', passwordVariable: 'P2', label: 'a2' }], B: { userVariable: 'U3', passwordVariable: 'P3', label: 'b' } },
};

test('a valid environment loads, a single account becomes a pool of one, workers follow the smallest pool', () => {
  const env = parseEnvironment(base, 'x.json');
  expect(env.personas.B).toHaveLength(1);
  expect(env.session).toBe('login-per-test');
  expect(maxWorkers(env)).toBe(1);
});

test('errors name the file and the key, never a value', () => {
  expect(() => parseEnvironment({ ...base, origin: 'https://pega.example.com/prweb' }, 'x.json')).toThrow(/x\.json: "origin" must be scheme and host only/);
  expect(() => parseEnvironment({ ...base, paths: { ...base.paths, ping: 'ping' } }, 'x.json')).toThrow(/paths\.ping/);
  expect(() => parseEnvironment({ ...base, personas: { A: [] } }, 'x.json')).toThrow(ConfigurationError);
  expect(() => parseEnvironment({ ...base, session: 'cookies' }, 'x.json')).toThrow(/session/);
  expect(() => parseEnvironment({ ...base, personas: { A: { userVariable: 'U', passwordVariable: 'P' } } }, 'x.json')).toThrow(/personas\.A\[0\]\.label/);
});

test('CI shards take separate slices of every account pool', () => {
  const env = parseEnvironment({ ...base, personas: { A: [1, 2, 3, 4].map((i) => ({ userVariable: `U${i}`, passwordVariable: `P${i}`, label: `a${i}` })) } }, 'x.json');
  expect(parseShard(undefined)).toEqual({ index: 0, total: 1 });
  expect(maxWorkers(env, parseShard('1/2'))).toBe(2);
  expect([0, 1].map((w) => accountIndex(env, w, parseShard('1/2')))).toEqual([0, 1]);
  expect([0, 1].map((w) => accountIndex(env, w, parseShard('2/2')))).toEqual([2, 3]);
  expect(() => maxWorkers(env, parseShard('1/5'))).toThrow(/5 CI shards need at least 5 accounts per persona/);
  expect(() => parseShard('0/2')).toThrow(ConfigurationError);
});
