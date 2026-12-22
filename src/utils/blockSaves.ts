import type { Block } from '../types';
import { api, ApiError } from '../api/client';

// Every block write of the editor goes through here. Changes are kept per block
// until the server has them, so editing one block never replaces the pending
// change of another, and a request that fails is sent again instead of being
// dropped. It lives outside the editor: a change that could not be saved keeps
// retrying after the user opens another page.

export type SavePatch = Parameters<typeof api.blocks.update>[1];
type CreateData = Parameters<typeof api.blocks.create>[1];
type BlocksApi = typeof api.blocks;

// retrying: something failed and will be sent again.
// rejected: the server refused a change, so sending it again is pointless.
export type SaveStatus = 'ok' | 'retrying' | 'rejected';

const DEBOUNCE_MS = 500;
const RETRY_MIN_MS = 2000;
const RETRY_MAX_MS = 30000;
// Browsers cap keepalive bodies at 64 KB in total.
const KEEPALIVE_MAX_CHARS = 15000;

const isTemp = (id: string) => id.startsWith('temp-');

// Network failures, timeouts, rate limits and server errors may work later.
function canRetry(e: unknown): boolean {
  if (!(e instanceof ApiError)) return true;
  return e.status >= 500 || e.status === 408 || e.status === 429;
}

export function createBlockSaves(blocksApi: BlocksApi) {
  const pending = new Map<string, SavePatch>();
  const inflight = new Map<string, SavePatch>();
  // The request loop of each block: one at a time, so an older value can't
  // reach the server after a newer one.
  const running = new Map<string, Promise<void>>();
  // temp id -> server id of blocks created in this session.
  const adopted = new Map<string, string>();

  const failedPatches = new Set<string>();
  const failedCalls = new Set<object>();
  let rejected = false;

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let retryDelay = RETRY_MIN_MS;
  let waiting: (() => void)[] = [];

  const listeners = new Set<() => void>();
  let status: SaveStatus = 'ok';
  const updateStatus = () => {
    const retrying = failedPatches.size > 0 || failedCalls.size > 0;
    if (!retrying) {
      retryDelay = RETRY_MIN_MS;
      if (retryTimer !== null) clearTimeout(retryTimer);
      retryTimer = null;
    }
    const next: SaveStatus = retrying ? 'retrying' : rejected ? 'rejected' : 'ok';
    if (next === status) return;
    status = next;
    listeners.forEach(l => l());
  };

  const realId = (id: string) => adopted.get(id) ?? id;

  const scheduleRetry = () => {
    if (retryTimer !== null) return;
    retryTimer = setTimeout(retryNow, retryDelay);
    retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
  };

  const retryNow = () => {
    if (retryTimer !== null) clearTimeout(retryTimer);
    retryTimer = null;
    for (const id of [...failedPatches]) void send(id);
    const calls = waiting;
    waiting = [];
    calls.forEach(resume => resume());
  };

  const nextRetry = () => new Promise<void>(resolve => {
    waiting.push(resolve);
    scheduleRetry();
  });

  const noteRejected = (e: unknown) => {
    console.error('The server rejected a block change', e);
    rejected = true;
  };

  // Send what is pending for a block. Resolves once it is saved or the attempt
  // failed; a failed change stays pending for the next retry.
  const send = (id: string, keepalive = false): Promise<void> => {
    const current = running.get(id);
    if (current) return current;
    if (!pending.has(id)) return Promise.resolve();
    const run = (async () => {
      for (let patch = pending.get(id); patch; patch = pending.get(id)) {
        pending.delete(id);
        inflight.set(id, patch);
        try {
          await blocksApi.update(id, patch, {
            keepalive: keepalive && JSON.stringify(patch).length <= KEEPALIVE_MAX_CHARS,
          });
          failedPatches.delete(id);
        } catch (e) {
          if (canRetry(e)) {
            console.error('Failed to save block, will retry', e);
            // What was edited meanwhile wins over the failed values.
            pending.set(id, { ...patch, ...pending.get(id) });
            failedPatches.add(id);
            scheduleRetry();
            break;
          }
          failedPatches.delete(id);
          noteRejected(e);
        } finally {
          inflight.delete(id);
          updateStatus();
        }
      }
      // In the same tick as the last check of `pending`: a change made after it
      // must start a new loop.
      running.delete(id);
    })();
    running.set(id, run);
    return run;
  };

  const merge = (id: string, patch: SavePatch) => pending.set(id, { ...pending.get(id), ...patch });

  // Save after a pause in the edits. Changes of a block that has no server id
  // yet are held until `adopt`.
  const queue = (id: string, patch: SavePatch) => {
    merge(realId(id), patch);
    if (debounceTimer !== null) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => flush(), DEBOUNCE_MS);
  };

  const flush = (keepalive = false) => {
    if (debounceTimer !== null) clearTimeout(debounceTimer);
    debounceTimer = null;
    for (const id of [...pending.keys()]) {
      // Failed changes wait for their retry, not for the next keystroke.
      if (!isTemp(id) && (keepalive || !failedPatches.has(id))) void send(id, keepalive);
    }
  };

  // Save right away.
  const save = (id: string, patch: SavePatch): Promise<void> => {
    const real = realId(id);
    merge(real, patch);
    return isTemp(real) ? Promise.resolve() : send(real);
  };

  // Positions of several blocks in one request. Blocks with a save under way
  // send theirs after it.
  const savePositions = async (items: { id: string; position: number }[]): Promise<void> => {
    const free: { id: string; position: number }[] = [];
    const sends: Promise<void>[] = [];
    for (const { id, position } of items) {
      const real = realId(id);
      if (isTemp(real) || running.has(real) || pending.has(real)) sends.push(save(real, { position }));
      else free.push({ id: real, position });
    }
    if (free.length > 0) {
      const run = blocksApi.reorder(free).then(
        () => undefined,
        e => {
          if (!canRetry(e)) return noteRejected(e);
          console.error('Failed to reorder blocks, will retry', e);
          for (const { id, position } of free) {
            pending.set(id, { position, ...pending.get(id) });
            failedPatches.add(id);
          }
          scheduleRetry();
        },
      ).finally(() => {
        for (const { id, position } of free) {
          running.delete(id);
          if (inflight.get(id)?.position === position) inflight.delete(id);
          // Edited while the request was out.
          if (pending.has(id) && !failedPatches.has(id)) void send(id);
        }
        updateStatus();
      });
      for (const { id, position } of free) {
        running.set(id, run);
        inflight.set(id, { position });
      }
      sends.push(run);
    }
    await Promise.all(sends);
  };

  // Repeat a request until it works. Throws only if the server rejects it.
  const persistently = async <T>(call: () => Promise<T>): Promise<T> => {
    const key = {};
    try {
      for (;;) {
        try {
          return await call();
        } catch (e) {
          if (!canRetry(e)) {
            noteRejected(e);
            throw e;
          }
          console.error('Block request failed, will retry', e);
          failedCalls.add(key);
          updateStatus();
          await nextRetry();
        }
      }
    } finally {
      failedCalls.delete(key);
      updateStatus();
    }
  };

  const create = (pageId: string, data: CreateData) => persistently(() => blocksApi.create(pageId, data));

  // A created block got its server id: send what was edited under the temp id,
  // and return it so the caller can keep it over the server's copy.
  const adopt = (tempId: string, id: string): SavePatch => {
    adopted.set(tempId, id);
    const held = pending.get(tempId);
    if (!held) return {};
    pending.delete(tempId);
    void save(id, held);
    return held;
  };

  const remove = async (id: string, opts?: { keepFile?: boolean }) => {
    pending.delete(id);
    failedPatches.delete(id);
    updateStatus();
    // Deleting a block deletes its children too. A move that takes a child out
    // of it must be saved first.
    while (failedPatches.size > 0) await nextRetry();
    await persistently(() => blocksApi.delete(id, opts));
  };

  return {
    queue,
    flush,
    save,
    savePositions,
    create,
    adopt,
    remove,
    retryNow,
    // Changes of a block the server may not have yet.
    unsaved: (id: string): Partial<Block> => ({ ...inflight.get(id), ...pending.get(id) }),
    dismissRejected: () => {
      rejected = false;
      updateStatus();
    },
    getStatus: () => status,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const blockSaves = createBlockSaves(api.blocks);
