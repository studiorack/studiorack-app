// Serialise package operations per manager: two overlapping install/uninstall calls would
// otherwise interleave scan() (which replaces Package objects) with an in-flight install.
const queues = new Map<string, Promise<unknown>>();

export function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
  const prev = queues.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const tail = next.finally(() => {
    if (queues.get(key) === tail) queues.delete(key);
  });
  queues.set(key, tail);
  // `tail` is only used for ordering; swallow its rejection so it never becomes unhandled.
  tail.catch(() => undefined);
  return next;
}
