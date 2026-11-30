export interface Queue<T> {
  push(item: T): void;
  size(): number;
}

export function createQueue<T>(worker: (item: T) => Promise<void>, concurrency = 3): Queue<T> {
  const pending: T[] = [];
  let active = 0;

  function next(): void {
    while (active < concurrency && pending.length > 0) {
      const item = pending.shift() as T;
      active++;
      worker(item)
        .catch(() => undefined)
        .finally(() => {
          active--;
          next();
        });
    }
  }

  return {
    push(item: T) {
      pending.push(item);
      next();
    },
    size() {
      return pending.length + active;
    },
  };
}
