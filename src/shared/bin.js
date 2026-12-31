/* What is to be thrown away, a little at a time: `empty(ms)` does jobs for about so long, and at least one. */
export function makeBin() {
  let jobs = [], next = 0;
  return {
    add(more) { for (const job of more) jobs.push(job); },
    empty(ms) {
      if (next >= jobs.length) return;
      const end = performance.now() + ms;
      do jobs[next++](); while (next < jobs.length && performance.now() < end);
      if (next >= jobs.length) { jobs = []; next = 0; }
    },
    get left() { return jobs.length - next; }
  };
}
