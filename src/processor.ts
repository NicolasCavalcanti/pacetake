import { analyzeFit, sha256Hex } from './core/fit';
import { deriveFit, failedResult, type DeriveInput, type DeriveResult } from './core/engine';
import type { Activity } from './core/types';
import { setLang, t, type Lang } from './i18n';

export type WorkerRequest =
  | { type: 'analyze'; id: number; lang?: Lang; bytes: ArrayBuffer; name: string }
  | { type: 'derive'; id: number; lang?: Lang; jobs: (Omit<DeriveInput, 'activity'> & { clipId: string })[] };

type Post = (msg: unknown, transfer?: Transferable[]) => void;

/** Processamento de FIT. Roda num Web Worker; se o ambiente não permitir, roda na própria página.
 *  No Worker, as mensagens geradas seguem o idioma enviado pela página (ownLang). */
export function createProcessor(post: Post, ownLang = false) {
  let activity: Activity | null = null;
  return async (msg: WorkerRequest) => {
    if (ownLang && msg.lang) setLang(msg.lang);
    try {
      if (msg.type === 'analyze') {
        const bytes = new Uint8Array(msg.bytes);
        const hash = await sha256Hex(bytes);
        const res = analyzeFit(bytes, msg.name, hash);
        activity = res.activity ?? null;
        post({ type: 'analyzed', id: msg.id, ...res });
      } else if (msg.type === 'derive') {
        if (!activity) throw new Error(t('Atividade não carregada.'));
        for (let i = 0; i < msg.jobs.length; i++) {
          const { clipId, ...job } = msg.jobs[i];
          // a falha de um clipe não derruba os outros (RF-06)
          let result: DeriveResult;
          try { result = deriveFit({ ...job, activity }); } catch (e) { result = failedResult((e as Error)?.message ?? String(e), activity, job.timing); }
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
