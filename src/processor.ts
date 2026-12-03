import { analyzeFit, sha256Hex } from './core/fit';
import { deriveFit, type DeriveInput } from './core/engine';
import type { Activity } from './core/types';

export type WorkerRequest =
  | { type: 'analyze'; id: number; bytes: ArrayBuffer; name: string }
  | { type: 'derive'; id: number; jobs: (Omit<DeriveInput, 'activity'> & { clipId: string })[] };

type Post = (msg: unknown, transfer?: Transferable[]) => void;

/** Processamento de FIT. Roda num Web Worker; se o ambiente não permitir, roda na própria página. */
export function createProcessor(post: Post) {
  let activity: Activity | null = null;
  return async (msg: WorkerRequest) => {
    try {
      if (msg.type === 'analyze') {
        const bytes = new Uint8Array(msg.bytes);
        const hash = await sha256Hex(bytes);
        const res = analyzeFit(bytes, msg.name, hash);
        activity = res.activity ?? null;
        post({ type: 'analyzed', id: msg.id, ...res });
      } else if (msg.type === 'derive') {
        if (!activity) throw new Error('Atividade não carregada.');
        for (let i = 0; i < msg.jobs.length; i++) {
          const { clipId, ...job } = msg.jobs[i];
          const result = deriveFit({ ...job, activity });
          post({ type: 'derived', id: msg.id, clipId, index: i, total: msg.jobs.length, result }, result.bytes ? [result.bytes.buffer as ArrayBuffer] : []);
          await new Promise((r) => setTimeout(r, 0));
        }
        post({ type: 'done', id: msg.id });
      }
    } catch (e) {
      post({ type: 'error', id: msg.id, message: (e as Error).message });
    }
  };
}
