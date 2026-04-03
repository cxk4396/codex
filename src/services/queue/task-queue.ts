import PQueue from "p-queue";

export const taskQueue = new PQueue({
  concurrency: 1
});
