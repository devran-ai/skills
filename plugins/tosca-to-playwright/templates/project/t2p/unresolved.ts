// A Tosca construct without a verified Playwright equivalent. The test fails here on purpose,
// so an unconverted step can never pass silently. Replace the throw with real code, then re-run.
export function t2pUnresolved(reason: string): Error {
  return new Error(`t2p unresolved: ${reason}`);
}
