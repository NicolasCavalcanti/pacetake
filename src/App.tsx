import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Activity, DestinationId, FitAnalysisError } from './core/types';
import { computeCoverage, type Coverage, type DeriveResult } from './core/engine';
import { readMp4Meta } from './core/mp4';
import { groupFiles, parseCameraName, VIDEO_EXTS } from './core/naming';
import { browserTimeZone, naiveWallClock, wallClockToInstant } from './core/time';
import { Logo } from './ui/common';
import { clipStatus, newId, type Clip, type ClipStatus, type TimeCandidate } from './ui/model';
import { useFitWorker } from './ui/useFitWorker';
import { StepFiles } from './ui/StepFiles';
import { StepDiagnosis } from './ui/StepDiagnosis';
import { StepSync } from './ui/StepSync';
import { StepResult } from './ui/StepResult';

export const MAX_CLIPS = 10;
type Theme = 'system' | 'light' | 'dark';

export interface Project {
  destination: DestinationId | null;
  activity: Activity | null;
  fitError: FitAnalysisError | null;
  fitLoading: boolean;
  clips: Clip[];
  timeZone: string;
  timeZoneConfirmed: boolean;
  globalDelta: number;
  footageOk: boolean | null;
  companions: File[];
}

const emptyProject = (): Project => ({
  destination: null, activity: null, fitError: null, fitLoading: false, clips: [],
  timeZone: browserTimeZone(), timeZoneConfirmed: false, globalDelta: 0, footageOk: null, companions: [],
});

export const effectiveDelta = (p: Project, c: Clip) => c.deltaOverride ?? p.globalDelta;

export function resultKey(p: Project, c: Clip): string | null {
  if (!p.activity || !p.destination || !c.confirmed || !c.durationS) return null;
  return [p.activity.sha256, p.destination, c.confirmed.startMs, c.durationS, effectiveDelta(p, c), c.confirmed.timeZone, c.allowPartial].join('|');
}

export function coverageOf(p: Project, c: Clip): Coverage | null {
  if (!p.activity || !c.confirmed || !c.durationS) return null;
  return computeCoverage(p.activity, { startMs: c.confirmed.startMs, durationS: c.durationS, deltaS: effectiveDelta(p, c) });
}

const REEXPORT_HINT = /(lavf|ffmpeg|handbrake|capcut|premiere|davinci|imovie|final cut|vn video|inshot|adobe)/i;

function buildCandidates(clip: Clip): TimeCandidate[] {
  const out: TimeCandidate[] = [];
  const meta = clip.meta;
  if (meta?.creationNaiveMs) {
    const w = naiveWallClock(meta.creationNaiveMs);
    const raw = `${w.y}-${String(w.mo).padStart(2, '0')}-${String(w.d).padStart(2, '0')} ${String(w.h).padStart(2, '0')}:${String(w.mi).padStart(2, '0')}:${String(w.s).padStart(2, '0')}`;
    out.push({ kind: 'meta-local', label: 'Metadado do vídeo como horário local', hint: 'Comum em câmeras de ação, que gravam o horário do relógio da câmera.', raw: `${raw} (creation_time)`, wall: w });
    out.push({ kind: 'meta-utc', label: 'Metadado do vídeo em UTC', hint: 'Padrão do formato MP4, usado quando a câmera grava em UTC.', raw: `${raw} UTC (creation_time)`, instant: meta.creationNaiveMs });
  }
  const parsed = parseCameraName(clip.name);
  if (parsed.wall) {
    const w = parsed.wall;
    out.push({ kind: 'filename', label: 'Horário no nome do arquivo', hint: 'Sugestão a partir do nome; confirme se corresponde ao início da gravação.', raw: clip.name, wall: w });
  }
  return out;
}

/** Sugestão: primeiro candidato cujo horário cai dentro da atividade; senão o primeiro. -1 sem candidatos. */
export function suggestedCandidate(p: Project, c: Clip): number {
  if (!c.candidates.length) return -1;
  if (!p.activity || !c.durationS) return 0;
  const act = p.activity;
  const idx = c.candidates.findIndex((cand) => {
    const start = candidateInstant(cand, p.timeZone) - (c.deltaOverride ?? p.globalDelta) * 1000;
    return start + c.durationS! * 1000 > act.periodStart && start < act.periodEnd;
  });
  return idx >= 0 ? idx : 0;
}

/** Confirma, a pedido explícito da pessoa, a sugestão de cada clipe ainda sem horário. */
export function confirmSuggestions(p: Project): Project {
  return { ...p, clips: p.clips.map((c) => {
    if (c.confirmed || !c.durationS) return c;
    const i = suggestedCandidate(p, c);
    if (i < 0) return c;
    const cand = c.candidates[i];
    return { ...c, confirmed: { startMs: Math.floor(candidateInstant(cand, p.timeZone) / 1000) * 1000, timeZone: p.timeZone, source: cand.label, raw: cand.raw }, result: undefined, resultKey: undefined };
  }) };
}

export function candidateInstant(c: TimeCandidate, tz: string): number {
  if (c.instant !== undefined) return c.instant;
  return wallClockToInstant(c.wall!, tz);
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => { try { return (localStorage.getItem('pt-theme') as Theme) || 'system'; } catch { return 'system'; } });
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Project>(emptyProject);
  const [processing, setProcessing] = useState<{ done: number; total: number } | null>(null);
  const [pendingFit, setPendingFit] = useState<File | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const worker = useFitWorker();

  useEffect(() => {
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    try { localStorage.setItem('pt-theme', theme); } catch { /* armazenamento indisponível */ }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  const update = useCallback((fn: (p: Project) => Project) => setP(fn), []);
  const updateClip = useCallback((id: string, fn: (c: Clip) => Clip) => {
    setP((prev) => ({ ...prev, clips: prev.clips.map((c) => (c.id === id ? fn(c) : c)) }));
  }, []);

  // --- FIT ---------------------------------------------------------------------------------
  const loadFit = useCallback(async (file: File) => {
    setPendingFit(null);
    setP((prev) => ({ ...prev, fitLoading: true, fitError: null, activity: null, globalDelta: 0,
      clips: prev.clips.map((c) => ({ ...c, result: undefined, resultKey: undefined, deltaOverride: null, allowPartial: false })) }));
    try {
      const bytes = await file.arrayBuffer();
      const res = await worker.analyze(bytes, file.name);
      setP((prev) => ({ ...prev, fitLoading: false, activity: res.activity ?? null, fitError: res.error ?? null }));
    } catch (e) {
      setP((prev) => ({ ...prev, fitLoading: false, fitError: { kind: 'corrupt', message: 'Não foi possível ler o arquivo.', detail: (e as Error).message } }));
    }
  }, [worker]);

  const selectFit = useCallback((file: File) => {
    if (p.activity) setPendingFit(file);
    else void loadFit(file);
  }, [p.activity, p.clips, loadFit]);

  // --- Vídeos ------------------------------------------------------------------------------
  const readMeta = useCallback(async (clip: Clip) => {
    if (!clip.file) return;
    const meta = await readMp4Meta(clip.file);
    updateClip(clip.id, (c) => {
      const next: Clip = { ...c, meta, metaStatus: meta.ok ? 'ok' : 'failed' };
      next.candidates = buildCandidates(next);
      if (meta.ok && meta.durationS && c.durationSource !== 'manual') { next.durationS = meta.durationS; next.durationSource = 'contêiner'; }
      const signals: string[] = [];
      if (meta.encoder && REEXPORT_HINT.test(meta.encoder)) signals.push(`O vídeo indica reexportação por "${meta.encoder}". Use a filmagem original da câmera.`);
      if (meta.fps && meta.fps >= 100) signals.push(`Gravação a ${Math.round(meta.fps)} qps. Se for câmera lenta, o fluxo não é suportado.`);
      if (meta.fps && meta.fps > 0 && meta.fps < 10) signals.push('Taxa de quadros muito baixa: pode ser timelapse, que não é suportado.');
      next.signals = signals;
      return next;
    });
  }, [updateClip]);

  const addVideos = useCallback((files: File[]) => {
    const accepted = files.filter((f) => VIDEO_EXTS.includes((f.name.split('.').pop() ?? '').toLowerCase()) || f.type.startsWith('video/'));
    const rejected = files.length - accepted.length;
    const existingFiles = p.clips.flatMap((c) => (c.mode === 'file' && c.file ? [{ file: c.file, clip: c }] : []));
    const allFiles = [...existingFiles.map((e) => e.file)];
    for (const f of accepted) if (!allFiles.some((x) => x.name === f.name && x.size === f.size)) allFiles.push(f);
    // arquivos companheiros já registrados também entram no agrupamento
    for (const f of p.companions) if (!allFiles.some((x) => x.name === f.name && x.size === f.size)) allFiles.push(f);
    const groups = groupFiles(allFiles, (f) => f.name);
    const manual = p.clips.filter((c) => c.mode === 'manual');
    if (groups.length + manual.length > MAX_CLIPS) {
      setNotice(`Nesta versão, um projeto aceita até ${MAX_CLIPS} clipes. Remova algum antes de adicionar mais.`);
      return;
    }
    const toRead: Clip[] = [];
    const fileClips: Clip[] = groups.map((g) => {
      const prev = p.clips.find((c) => c.id === g.key);
      const primary = g.primary.item;
      const files = [g.primary, ...g.companions].map((x) => ({ name: x.item.name, size: x.item.size, role: x.parsed.role, roleLabel: x.parsed.roleLabel }));
      if (prev && prev.file === primary) return { ...prev, files };
      const clip: Clip = {
        id: g.key, name: primary.name, mode: 'file', brand: g.primary.parsed.brand, ext: g.primary.parsed.ext, file: primary, files,
        metaStatus: 'reading', candidates: [], confirmed: null, durationNeedsCheck: g.primary.parsed.ext === 'insv', durationChecked: false,
        deltaOverride: null, allowPartial: false, signals: [],
      };
      toRead.push(clip);
      return clip;
    });
    const companions = groups.flatMap((g) => g.companions.map((c) => c.item));
    setP((prev) => ({ ...prev, clips: [...fileClips, ...manual], companions }));
    const msgs: string[] = [];
    if (rejected) msgs.push(`${rejected} arquivo(s) ignorado(s): use MP4, MOV, INSV, LRV ou LRF.`);
    const grouped = companions.length;
    if (grouped) msgs.push(`${grouped} arquivo(s) de lente ou prévia foram agrupados à gravação correspondente e não geram FIT separado.`);
    setNotice(msgs.join(' ') || null);
    toRead.forEach((c) => void readMeta(c));
  }, [p, readMeta]);

  const addManual = useCallback((name: string, startMs: number, tz: string, durationS: number, raw: string) => {
    if (p.clips.length >= MAX_CLIPS) { setNotice(`Nesta versão, um projeto aceita até ${MAX_CLIPS} clipes.`); return; }
    const clip: Clip = {
      id: newId(), name, mode: 'manual', brand: 'other', ext: '', files: [], metaStatus: 'none', candidates: [],
      confirmed: { startMs, timeZone: tz, source: 'Informado manualmente', raw }, durationS, durationSource: 'manual',
      durationNeedsCheck: false, durationChecked: true, deltaOverride: null, allowPartial: false, signals: [],
    };
    setP((prev) => ({ ...prev, clips: [...prev.clips, clip] }));
  }, [p.clips.length]);

  const removeClip = useCallback((id: string) => {
    setP((prev) => {
      const target = prev.clips.find((c) => c.id === id);
      const comp = prev.companions.filter((f) => !target?.files.some((x) => x.name === f.name));
      return { ...prev, clips: prev.clips.filter((c) => c.id !== id), companions: comp };
    });
  }, []);

  const clearProject = useCallback(() => {
    worker.reset();
    setP({ ...emptyProject(), destination: p.destination });
    setStep(0); setNotice(null); setPendingFit(null); setProcessing(null);
  }, [worker, p.destination]);

  // --- Geração ----------------------------------------------------------------------------
  const coverages = useMemo(() => new Map(p.clips.map((c) => [c.id, coverageOf(p, c)])), [p]);
  const statuses = useMemo(() => new Map<string, ClipStatus>(p.clips.map((c) => [c.id, clipStatus(c, coverages.get(c.id) ?? null, false, resultKey(p, c))])), [p, coverages]);

  const generate = useCallback(async (ids: string[]) => {
    if (!p.destination || !p.activity) return;
    const jobs = p.clips.filter((c) => ids.includes(c.id)).map((c) => ({
      clipId: c.id, clipName: c.name, destination: p.destination!, timeZone: c.confirmed!.timeZone, allowPartial: c.allowPartial,
      timing: { startMs: c.confirmed!.startMs, durationS: c.durationS!, deltaS: effectiveDelta(p, c) },
    }));
    const keys = new Map(p.clips.map((c) => [c.id, resultKey(p, c)]));
    // nomes de arquivos únicos
    setProcessing({ done: 0, total: jobs.length });
    try {
      const outcome = await worker.derive(jobs, (clipId: string, result: DeriveResult, index: number, total: number) => {
        setProcessing({ done: index + 1, total });
        updateClip(clipId, (c) => ({ ...c, result, resultKey: keys.get(clipId) ?? undefined }));
      });
      if (outcome === 'cancelled') setNotice('Geração cancelada. Os arquivos já concluídos continuam disponíveis.');
    } catch (e) {
      setNotice('Falha na geração: ' + (e as Error).message);
    }
    setProcessing(null);
  }, [p, worker, updateClip]);

  const cancel = useCallback(async () => { await worker.cancel(); setProcessing(null); }, [worker]);

  // Nomes de saída duplicados recebem sufixo
  useEffect(() => {
    const seen = new Map<string, number>();
    let changed = false;
    const clips = p.clips.map((c) => {
      if (!c.result?.fileName) return c;
      const n = seen.get(c.result.fileName) ?? 0;
      seen.set(c.result.fileName, n + 1);
      if (n === 0) return c;
      changed = true;
      return { ...c, result: { ...c.result, fileName: c.result.fileName.replace(/\.fit$/, `_${n + 1}.fit`) } };
    });
    if (changed) setP((prev) => ({ ...prev, clips }));
  }, [p.clips]);

  // --- Navegação ---------------------------------------------------------------------------
  const timedClips = p.clips.filter((c) => c.confirmed && c.durationS && (!c.durationNeedsCheck || c.durationChecked));
  const canStep = [
    true,
    !!p.destination && !!p.activity && p.clips.length > 0,
    !!p.destination && !!p.activity && timedClips.length > 0 && p.footageOk === true && p.timeZoneConfirmed,
    !!p.activity && timedClips.some((c) => { const s = statuses.get(c.id); return s === 'pronto' || s === 'gerado'; }),
  ];
  const maxStep = canStep.lastIndexOf(true) >= 0 ? canStep.reduce((acc, ok, i) => (ok && acc === i - 1 ? i : acc), 0) : 0;
  const STEPS = ['Arquivos', 'Diagnóstico', 'Sincronização', 'Resultado'];

  const ctx = { p, update, updateClip, statuses, coverages, setStep, notice, setNotice };

  return (
    <div className="app">
      <div className="shell">
        <header className="top">
          <Logo />
          <div className="top-actions">
            <span className="local-note">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              Arquivos no seu dispositivo
            </span>
            <label className="sr-only" htmlFor="theme">Tema</label>
            <select id="theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)} style={{ width: 'auto', minHeight: 36 }}>
              <option value="system">Tema do sistema</option>
              <option value="light">Tema claro</option>
              <option value="dark">Tema escuro</option>
            </select>
            {(p.activity || p.clips.length > 0) && <button className="btn small ghost danger" onClick={clearProject}>Limpar projeto</button>}
          </div>
        </header>
        <nav className="steps" aria-label="Etapas">
          {STEPS.map((s, i) => (
            <button key={s} aria-current={step === i ? 'step' : undefined} className={i < step ? 'done' : ''} disabled={i > maxStep} onClick={() => setStep(i)}>
              <span className="dot num">{i < step ? '✓' : i + 1}</span><span className="txt">{s}</span>
            </button>
          ))}
        </nav>
        <main className="content">
          {step === 0 && <StepFiles {...ctx} onFit={selectFit} pendingFit={pendingFit} confirmFit={() => pendingFit && loadFit(pendingFit)} cancelFit={() => setPendingFit(null)}
            onVideos={addVideos} onManual={addManual} onRemove={removeClip} canNext={canStep[1]} />}
          {step === 1 && <StepDiagnosis {...ctx} canNext={canStep[2]} />}
          {step === 2 && <StepSync {...ctx} canNext={canStep[3]} />}
          {step === 3 && <StepResult {...ctx} generate={generate} cancel={cancel} processing={processing} />}
        </main>
      </div>
      <footer className="app-foot">
        PaceTake {`0.1.0`} · Os arquivos são processados neste navegador e não são enviados. Recarregar ou fechar a página apaga o projeto.
      </footer>
    </div>
  );
}

export type StepCtx = {
  p: Project;
  update: (fn: (p: Project) => Project) => void;
  updateClip: (id: string, fn: (c: Clip) => Clip) => void;
  statuses: Map<string, ClipStatus>;
  coverages: Map<string, Coverage | null>;
  setStep: (n: number) => void;
  notice: string | null;
  setNotice: (s: string | null) => void;
};
