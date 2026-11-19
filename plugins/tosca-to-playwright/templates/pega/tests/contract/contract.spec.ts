// Rendering contract: runs first after every Pega upgrade; a failure lists every broken identifier at once.
import { expect, test } from '../../src/fixtures/test';
import { contractProblems, loadContract, reachState } from '../../src/pega/contract';

for (const state of loadContract()) {
  test(`contract: ${state.name}`, { tag: '@contract' }, async ({ as }) => {
    const page = await as(state.persona);
    await reachState(page, state);
    expect(await contractProblems(page, state.testIds), `identifiers that do not resolve to exactly one element in "${state.name}"`).toEqual([]);
  });
}
