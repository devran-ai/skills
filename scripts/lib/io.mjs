// Synchronous output that is complete even through a pipe.
import { writeSync } from 'node:fs';

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * Writes all of text to fd. Loops on partial writes and retries on EAGAIN (non-blocking pipe).
 * `write` and `wait` are injectable for tests. Gives up with the original error after maxRetries
 * consecutive EAGAIN results with no progress.
 */
export function writeAllSync(fd, text, { write = writeSync, wait = sleep, maxRetries = 10_000 } = {}) {
  const buf = Buffer.from(text, 'utf8');
  let off = 0;
  let retries = 0;
  while (off < buf.length) {
    try {
      const n = write(fd, buf, off, buf.length - off);
      off += n;
      retries = 0;
    } catch (e) {
      if (e && e.code === 'EAGAIN' && retries++ < maxRetries) { wait(1); continue; }
      throw e;
    }
  }
}
