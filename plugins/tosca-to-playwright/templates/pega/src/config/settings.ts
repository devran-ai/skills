// The only module that reads process.env and the configuration files. It names missing keys, never values.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// The project root: the nearest folder with a package.json, from where Playwright runs. Independent of where this
// file lives (a new project's src/config or an existing project's src/tosca/config) and of ESM or CommonJS.
function findRoot(start: string): string {
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    if (dirname(dir) === dir) return start;
  }
}
export const projectRoot = findRoot(process.cwd());
// The folder with the environment files and the contract, relative to the project root (an existing project keeps
// them inside the migration's folder).
export const configFolder = 'config';

export class ConfigurationError extends Error {
  override name = 'ConfigurationError';
}

export interface Account {
  userVariable: string;
  passwordVariable: string;
  // The name the portal shows for this operator ("Account - <label>"): sign-in verifies it is the right operator.
  label: string;
}

export type SessionMode = 'login-per-test' | 'storage-state';

export interface EnvironmentConfig {
  name: string;
  origin: string;
  paths: { login: string; portal: string; ping: string };
  gate: { intervalSeconds: number; boundSeconds: number };
  browser: { locale: string; timezoneId: string };
  session: SessionMode;
  // Persona name -> account pool. Worker i uses accounts[i]; a pool of one allows one worker.
  personas: Record<string, Account[]>;
}

let dotEnvLoaded = false;

// Values already in the process environment win. DOTENV_PATH points to another file (for example a shared lab .env).
export function loadDotEnv(): void {
  if (dotEnvLoaded) return;
  const file = process.env.DOTENV_PATH ?? join(projectRoot, '.env');
  if (existsSync(file)) process.loadEnvFile(file);
  dotEnvLoaded = true;
}

export function readEnvVariable(name: string): string | undefined {
  loadDotEnv();
  const value = process.env[name];
  return value === undefined || value === '' ? undefined : value;
}

const fail = (source: string, message: string): never => {
  throw new ConfigurationError(`${source}: ${message}`);
};
const str = (source: string, value: unknown, key: string): string =>
  typeof value === 'string' && value.trim() !== '' ? value : fail(source, `"${key}" must be a non-empty string`);
const num = (source: string, value: unknown, key: string): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fail(source, `"${key}" must be a positive number`);
const obj = (source: string, value: unknown, key: string): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : fail(source, `"${key}" must be an object`);

export function environmentName(): string {
  const name = readEnvVariable('TEST_ENV') ?? 'test';
  if (!/^[a-z0-9-]+$/.test(name)) throw new ConfigurationError('TEST_ENV must match [a-z0-9-]+');
  return name;
}

export function parseEnvironment(raw: unknown, source: string): EnvironmentConfig {
  const root = obj(source, raw, '(root)');
  const origin = str(source, root.origin, 'origin');
  if (new URL(origin).origin !== origin) fail(source, '"origin" must be scheme and host only, without path or trailing slash');
  const paths = obj(source, root.paths, 'paths');
  const pathValues = { login: str(source, paths.login, 'paths.login'), portal: str(source, paths.portal, 'paths.portal'), ping: str(source, paths.ping, 'paths.ping') };
  for (const [key, value] of Object.entries(pathValues)) if (!value.startsWith('/')) fail(source, `"paths.${key}" must start with "/"`);
  const gate = obj(source, root.gate, 'gate');
  const browser = obj(source, root.browser, 'browser');
  const session = root.session ?? 'login-per-test';
  if (session !== 'login-per-test' && session !== 'storage-state') fail(source, '"session" must be "login-per-test" or "storage-state"');
  const personas: Record<string, Account[]> = {};
  for (const [persona, value] of Object.entries(obj(source, root.personas, 'personas'))) {
    if (!/^[A-Za-z0-9]+$/.test(persona)) fail(source, `persona "${persona}" must be letters and digits only`);
    const list = Array.isArray(value) ? value : [value];
    if (list.length === 0) fail(source, `personas.${persona} needs at least one account`);
    personas[persona] = list.map((entry, i) => {
      const account = obj(source, entry, `personas.${persona}[${i}]`);
      return { userVariable: str(source, account.userVariable, `personas.${persona}[${i}].userVariable`), passwordVariable: str(source, account.passwordVariable, `personas.${persona}[${i}].passwordVariable`), label: str(source, account.label, `personas.${persona}[${i}].label`) };
    });
  }
  return {
    name: str(source, root.name, 'name'),
    origin,
    paths: pathValues,
    gate: { intervalSeconds: num(source, gate.intervalSeconds, 'gate.intervalSeconds'), boundSeconds: num(source, gate.boundSeconds, 'gate.boundSeconds') },
    browser: { locale: str(source, browser.locale, 'browser.locale'), timezoneId: str(source, browser.timezoneId, 'browser.timezoneId') },
    session: session as SessionMode,
    personas,
  };
}

export function loadEnvironment(name = environmentName()): EnvironmentConfig {
  const source = `${configFolder}/environments/${name}.json`;
  const file = join(projectRoot, source);
  if (!existsSync(file)) throw new ConfigurationError(`Configuration file missing: ${source} (set TEST_ENV to one of: ${environmentNames().join(', ') || 'none'})`);
  return parseEnvironment(JSON.parse(readFileSync(file, 'utf8')) as unknown, source);
}

export function environmentNames(): string[] {
  const dir = join(projectRoot, configFolder, 'environments');
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
}

export function environmentUrl(environment: EnvironmentConfig, path: keyof EnvironmentConfig['paths']): string {
  return new URL(environment.paths[path], environment.origin).href;
}

// The environment when TEST_ENV names one, else undefined: a Playwright config that only lists the migrated projects
// must load without it (an existing project's own tests run without the migration's environment).
export function tryLoadEnvironment(): EnvironmentConfig | undefined {
  try {
    return loadEnvironment();
  } catch (e) {
    if (e instanceof ConfigurationError) return undefined;
    throw e;
  }
}

// CI shards are separate machines. Each shard takes its own slice of every account pool, so no account is used by two
// shards at once. The pipeline sets T2P_SHARD to "<index>/<total>" (1-based, as in --shard).
export function parseShard(value: string | undefined): { index: number; total: number } {
  if (value === undefined || value === '') return { index: 0, total: 1 };
  const m = /^(\d+)\/(\d+)$/.exec(value);
  const index = Number(m?.[1]), total = Number(m?.[2]);
  if (!m || total < 1 || index < 1 || index > total) throw new ConfigurationError(`T2P_SHARD must be "<index>/<total>" with 1 <= index <= total (got "${value}")`);
  return { index: index - 1, total };
}

// Smallest account pool, divided by the shards: the highest worker count that keeps one account per worker and persona.
export function maxWorkers(environment: EnvironmentConfig, shard = parseShard(readEnvVariable('T2P_SHARD'))): number {
  const smallest = Math.min(...Object.values(environment.personas).map((pool) => pool.length));
  const perShard = Math.floor(smallest / shard.total);
  if (perShard < 1) throw new ConfigurationError(`${shard.total} CI shards need at least ${shard.total} accounts per persona; the smallest pool in ${configFolder}/environments/${environment.name}.json has ${smallest}`);
  return perShard;
}

// The account of a worker: the shard's slice of the pool, then the worker's place in it.
export function accountIndex(environment: EnvironmentConfig, workerIndex: number, shard = parseShard(readEnvVariable('T2P_SHARD'))): number {
  return shard.index * maxWorkers(environment, shard) + workerIndex;
}

// Every password variable name of every environment (used by the secret scan; values never leave secrets.ts).
export function passwordVariableNames(): string[] {
  return environmentNames().flatMap((name) => Object.values(loadEnvironment(name).personas).flat().map((account) => account.passwordVariable));
}
