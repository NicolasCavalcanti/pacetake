/// <reference lib="webworker" />
import { createProcessor, type WorkerRequest } from './processor';

const handle = createProcessor((msg, transfer) => self.postMessage(msg, transfer ?? []), true);
self.onmessage = (ev: MessageEvent<WorkerRequest>) => { void handle(ev.data); };
