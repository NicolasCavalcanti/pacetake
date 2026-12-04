import { useCallback, useEffect, useRef } from 'react';
import FitWorker from '../worker?worker&inline';
import { createProcessor, type WorkerRequest } from '../processor';
import type { Activity, FitAnalysisError } from '../core/types';
import type { DeriveInput, DeriveResult } from '../core/engine';
import { getLang, t } from '../i18n';

type Job = Omit<DeriveInput, 'activity'> & { clipId: string };
type Analyzed = { activity?: Activity; error?: FitAnalysisError };

/** Interface mínima comum ao Worker real e ao processamento na página. */
interface Proc {
  postMessage(msg: WorkerRequest, transfer?: Transferable[]): void;
  addEventListener(t: 'message' | 'error', fn: (ev: MessageEvent) => void): void;
  removeEventListener(t: 'message' | 'error', fn: (ev: MessageEvent) => void): void;
  terminate(): void;
  cancelPending?: () => void;
  inPage?: boolean;
}

/** Tempo máximo para o Worker ler a atividade antes de tentar na própria página. */
const ANALYZE_TIMEOUT_MS = 20000;
class StallError extends Error {}

function inPageProcessor(): Proc {
  const target = new EventTarget();
  let alive = true;
  const handle = createProcessor((msg) => { if (alive) target.dispatchEvent(new MessageEvent('message', { data: msg })); });
  return {
    inPage: true,
    postMessage: (msg) => { setTimeout(() => void handle(msg), 0); },
    addEventListener: (t, fn) => target.addEventListener(t, fn as EventListener),
    removeEventListener: (t, fn) => target.removeEventListener(t, fn as EventListener),
    terminate: () => { alive = false; },
  };
}

/** Testa se Web Workers de módulo funcionam aqui (falham, por exemplo, em file:// ou iframes isolados). */
let workerSupport: Promise<boolean> | null = null;
function probeWorker(): Promise<boolean> {
  if (!workerSupport) {
    workerSupport = new Promise((resolve) => {
      try {
        const w = new FitWorker();
        const done = (ok: boolean) => { clearTimeout(timer); w.terminate(); resolve(ok); };
        const timer = setTimeout(() => done(false), 3000);
        w.addEventListener('message', (ev) => { if (ev.data?.id === -1) done(true); });
        w.addEventListener('error', () => done(false));
        w.postMessage({ type: 'derive', id: -1, jobs: [] });
      } catch { resolve(false); }
    });
  }
  return workerSupport;
}

export function useFitWorker() {
  const ref = useRef<Proc | null>(null);
  const reqId = useRef(0);
  const lastFit = useRef<{ bytes: ArrayBuffer; name: string } | null>(null);

  const spawn = useCallback(async () => {
    ref.current?.terminate();
    ref.current = null;
    const ok = await probeWorker();
    ref.current = ok ? (new FitWorker() as unknown as Proc) : inPageProcessor();
    return ref.current;
  }, []);
  useEffect(() => { void spawn(); return () => ref.current?.terminate(); }, [spawn]);
  const get = useCallback(async () => ref.current ?? spawn(), [spawn]);

  const analyze = useCallback(async (bytes: ArrayBuffer, name: string): Promise<Analyzed> => {
    lastFit.current = { bytes: bytes.slice(0), name };
    const run = (w: Proc, buf: ArrayBuffer, timeoutMs: number) => new Promise<Analyzed>((resolve, reject) => {
      const id = ++reqId.current;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const cleanup = () => { clearTimeout(timer); w.removeEventListener('message', onMsg); w.removeEventListener('error', onErr); };
      const onMsg = (ev: MessageEvent) => {
        if (ev.data?.id !== id) return;
        cleanup();
        if (ev.data.type === 'error') reject(new Error(ev.data.message)); else resolve(ev.data);
      };
      const onErr = () => { cleanup(); reject(new StallError(t('O processamento em segundo plano parou.'))); };
      w.addEventListener('message', onMsg);
      w.addEventListener('error', onErr);
      if (timeoutMs) timer = setTimeout(() => { cleanup(); reject(new StallError(t('A leitura demorou demais.'))); }, timeoutMs);
      w.postMessage({ type: 'analyze', id, lang: getLang(), bytes: buf, name }, [buf]);
    });
    const w = await get();
    try {
      return await run(w, bytes, w.inPage ? 0 : ANALYZE_TIMEOUT_MS);
    } catch (e) {
      if (!(e instanceof StallError) || w.inPage) throw e;
      // o Worker travou ou caiu (memória, navegador restrito): lê na própria página
      w.terminate();
      const local = inPageProcessor();
      ref.current = local;
      return run(local, lastFit.current.bytes.slice(0), 0);
    }
  }, [get]);

  const derive = useCallback(async (jobs: Job[], onResult: (clipId: string, r: DeriveResult, index: number, total: number) => void) => {
    const w = await get();
    const id = ++reqId.current;
    return new Promise<'done' | 'cancelled'>((resolve, reject) => {
      const cleanup = () => { w.removeEventListener('message', onMsg); w.removeEventListener('error', onErr); };
      const onMsg = (ev: MessageEvent) => {
        const d = ev.data;
        if (d?.id !== id) return;
        if (d.type === 'derived') onResult(d.clipId, d.result, d.index, d.total);
        else if (d.type === 'done') { cleanup(); resolve('done'); }
        else if (d.type === 'error') { cleanup(); reject(new Error(d.message)); }
      };
      const onErr = () => { cleanup(); reject(new Error(t('O processamento em segundo plano parou. Tente gerar de novo.'))); };
      w.addEventListener('message', onMsg);
      w.addEventListener('error', onErr);
      w.cancelPending = () => { cleanup(); resolve('cancelled'); };
      w.postMessage({ type: 'derive', id, lang: getLang(), jobs });
    });
  }, [get]);

  /** Cancela encerrando o processamento (libera memória) e recarrega a atividade num novo processo. */
  const cancel = useCallback(async () => {
    ref.current?.cancelPending?.();
    await spawn();
    if (lastFit.current) {
      const { bytes, name } = lastFit.current;
      await analyze(bytes.slice(0), name);
    }
  }, [spawn, analyze]);

  const reset = useCallback(() => { lastFit.current = null; void spawn(); }, [spawn]);

  return { analyze, derive, cancel, reset };
}
