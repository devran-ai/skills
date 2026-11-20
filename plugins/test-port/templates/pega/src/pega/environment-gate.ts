// Environment gate: the Pega ping must answer HTTP 200 within gate.boundSeconds; 503 is polled every
// gate.intervalSeconds. The gate only observes. A failure reports what was seen and lists possible causes
// without deciding between them: an HTTP 503 alone does not prove the instance is asleep or the host wrong.
import type { APIRequestContext } from '@playwright/test';
import { type EnvironmentConfig, configFolder, environmentUrl } from '../config/settings';

export type GateOutcome = 'http-status' | 'no-answer' | 'budget-exhausted';

export interface GateMeasurement {
  attempts: number;
  elapsedMs: number;
  budgetMs: number;
  lastStatus: number | null;
  lastError: string | null;
  unavailable: number;
}

export class EnvironmentUnavailableError extends Error {
  override name = 'EnvironmentUnavailableError';
  constructor(message: string, readonly gateOutcome: GateOutcome, readonly measurement: GateMeasurement) {
    super(message);
  }
}

export interface GateClock {
  now: () => number;
  sleep: (ms: number) => Promise<void>;
}

const realClock: GateClock = { now: () => Date.now(), sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) };
const seconds = (ms: number) => Math.round(ms / 1000);

function failure(environment: EnvironmentConfig, url: string, outcome: GateOutcome, m: GateMeasurement): EnvironmentUnavailableError {
  const over = `over ${seconds(m.elapsedMs)} s, budget ${seconds(m.budgetMs)} s`;
  const observation =
    outcome === 'http-status'
      ? `HTTP ${m.lastStatus} on attempt ${m.attempts} ${over}`
      : outcome === 'no-answer'
        ? `no answer on attempt ${m.attempts} ${over}: ${m.lastError}`
        : m.attempts === 0
          ? `no request made, budget ${seconds(m.budgetMs)} s`
          : `HTTP 503 on ${m.unavailable} attempt(s)${m.lastError !== null ? `, then no answer (${m.lastError})` : ''} ${over}`;
  const causes =
    outcome === 'http-status'
      ? 'a failing platform health check; the host no longer serves this Pega instance'
      : outcome === 'no-answer'
        ? 'the host changed; the instance is stopped; a network, proxy or DNS problem'
        : 'the instance is starting or quiesced; the host changed; the platform is unhealthy';
  return new EnvironmentUnavailableError(
    `Environment "${environment.name}" unavailable (gate: ${outcome}).\nObservation: ${observation}.\nPossible causes (not determined): ${causes}.\n` +
      `Suggested action: open ${url} in a browser; if the host changed, update "origin" in ${configFolder}/environments/${environment.name}.json; otherwise ask the environment owner.`,
    outcome,
    m,
  );
}

export async function waitForEnvironment(
  request: Pick<APIRequestContext, 'get'>,
  environment: EnvironmentConfig,
  onAttempt: (attempt: number, status: number) => void = () => {},
  clock: GateClock = realClock,
): Promise<void> {
  const url = environmentUrl(environment, 'ping');
  const budgetMs = environment.gate.boundSeconds * 1000;
  const intervalMs = environment.gate.intervalSeconds * 1000;
  const start = clock.now();
  const deadline = start + budgetMs;
  const m: GateMeasurement = { attempts: 0, elapsedMs: 0, budgetMs, lastStatus: null, lastError: null, unavailable: 0 };
  const fail = (outcome: GateOutcome) => {
    m.elapsedMs = clock.now() - start;
    return failure(environment, url, outcome, m);
  };
  for (;;) {
    const remaining = deadline - clock.now();
    if (remaining <= 0) throw fail('budget-exhausted');
    m.attempts += 1;
    let status: number;
    try {
      status = (await request.get(url, { failOnStatusCode: false, maxRedirects: 0, timeout: remaining })).status();
    } catch (error) {
      m.lastError = String((error as Error).message ?? error).split('\n')[0] ?? '';
      throw fail(deadline - clock.now() <= 0 ? 'budget-exhausted' : 'no-answer');
    }
    m.lastStatus = status;
    onAttempt(m.attempts, status);
    if (status === 200) return;
    if (status !== 503) throw fail('http-status');
    m.unavailable += 1;
    if (clock.now() + intervalMs >= deadline) throw fail('budget-exhausted');
    await clock.sleep(intervalMs);
  }
}

// Gate with its observations recorded as annotations (ping attempts and, on failure, the structured outcome).
export async function gateWithAnnotations(request: Pick<APIRequestContext, 'get'>, environment: EnvironmentConfig, annotate: (type: string, description: string) => void): Promise<void> {
  try {
    await waitForEnvironment(request, environment, (attempt, status) => annotate('ping', `attempt ${attempt}: HTTP ${status}`));
  } catch (error) {
    if (error instanceof EnvironmentUnavailableError) annotate('gate', JSON.stringify({ outcome: error.gateOutcome, ...error.measurement }));
    throw error;
  }
}
