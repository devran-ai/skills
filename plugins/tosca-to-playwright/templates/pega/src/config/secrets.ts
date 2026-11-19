// Persona credentials. A password never leaves this module: callers can only have it entered into a field
// or ask whether a text contains it. Playwright writes `Fill "<value>"` into report step titles, so a
// password is set through the input's native setter instead (the step then reads "Evaluate", without the value).
import type { Locator } from '@playwright/test';
import { type Account, ConfigurationError, type EnvironmentConfig, accountIndex, configFolder, passwordVariableNames, readEnvVariable } from './settings';

export function account(environment: EnvironmentConfig, persona: string, workerIndex = 0): Account {
  const pool = environment.personas[persona];
  if (pool === undefined) throw new ConfigurationError(`Persona "${persona}" is not defined in ${configFolder}/environments/${environment.name}.json`);
  const index = accountIndex(environment, workerIndex);
  const entry = pool[index];
  if (entry === undefined) {
    throw new ConfigurationError(`Persona "${persona}" has ${pool.length} account(s) but worker ${workerIndex}${index !== workerIndex ? ` of CI shard ${readEnvVariable('T2P_SHARD')}` : ''} needs account ${index + 1}: add accounts or lower the worker or shard count`);
  }
  return entry;
}

// Fails before any browser starts and names the missing variables, never their values.
export function assertConfigured(environment: EnvironmentConfig, persona: string, workerIndex = 0): void {
  const a = account(environment, persona, workerIndex);
  const missing = [a.userVariable, a.passwordVariable].filter((name) => readEnvVariable(name) === undefined);
  if (missing.length > 0) throw new ConfigurationError(`Persona "${persona}" is not configured: set ${missing.join(', ')} in .env or the CI secret store`);
  // One Pega requestor per operator: a second login of the same operator ends the first session, so two pool entries
  // with the same user name would make parallel workers sign each other out.
  const user = readEnvVariable(a.userVariable) as string;
  const pool = environment.personas[persona] ?? [];
  const twin = pool.find((other) => other !== a && readEnvVariable(other.userVariable)?.toLowerCase() === user.toLowerCase());
  if (twin !== undefined) throw new ConfigurationError(`Persona "${persona}" is not configured: set a different user in ${twin.userVariable}; accounts ${pool.indexOf(a) + 1} and ${pool.indexOf(twin) + 1} have the same user name, and parallel workers would sign each other out`);
}

// The password of the configured persona account with this user name (a Tosca sign-in that types a literal
// password next to that user). Used only to enter it into a field (t2p.fillSecret); undefined when no account matches.
// Only the account this worker owns (its slot in this CI shard's slice): another worker's account would end that
// worker's session (one Pega requestor per operator).
export function passwordForUser(environment: EnvironmentConfig, user: string, workerIndex = 0): string | undefined {
  const index = accountIndex(environment, workerIndex);
  for (const pool of Object.values(environment.personas)) {
    const a = pool[index];
    const u = a === undefined ? undefined : readEnvVariable(a.userVariable);
    if (a !== undefined && u !== undefined && u.toLowerCase() === user.toLowerCase()) return readEnvVariable(a.passwordVariable);
  }
  return undefined;
}

export function userName(environment: EnvironmentConfig, persona: string, workerIndex = 0): string {
  assertConfigured(environment, persona, workerIndex);
  return readEnvVariable(account(environment, persona, workerIndex).userVariable) as string;
}

export async function enterSecret(field: Locator, environment: EnvironmentConfig, persona: string, workerIndex = 0): Promise<void> {
  assertConfigured(environment, persona, workerIndex);
  const secret = readEnvVariable(account(environment, persona, workerIndex).passwordVariable) as string;
  await field.evaluate((element, value) => {
    if (!(element instanceof HTMLInputElement)) throw new Error('enterSecret: target is not an input element');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter === undefined) throw new Error('enterSecret: input value setter not found');
    element.focus();
    setter.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, secret);
}

// Number of configured password values found in the text (the scan reports counts, never values).
export function countSecrets(text: string): number {
  let hits = 0;
  for (const name of passwordVariableNames()) {
    const secret = readEnvVariable(name);
    if (secret !== undefined && secret.length >= 4 && text.includes(secret)) hits++;
  }
  return hits;
}
