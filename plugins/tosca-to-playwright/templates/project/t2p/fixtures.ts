// t2p fixtures: one T2P runtime per test, bound to the project's Tosca configuration.
import { test as base, expect } from '@playwright/test';
import { T2P } from './runtime';
import { configurations } from './configurations';

type Options = { t2pConfig: string };

export const test = base.extend<{ t2p: T2P } & Options>({
  t2pConfig: ['default', { option: true }],
  t2p: async ({ t2pConfig }, use) => {
    const cfg = configurations[t2pConfig];
    if (!cfg) throw new Error(`t2p: unknown configuration "${t2pConfig}"`);
    await use(new T2P(t2pConfig, cfg.tcps, { waitOnTimeout: cfg.waitOnTimeout }));
  },
});

export { expect };
