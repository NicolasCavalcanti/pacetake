import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DeriveResult } from './core/engine';
import { readMp4Meta } from './core/mp4';
import { groupFiles, parseCameraName, VIDEO_EXTS } from './core/naming';
import { resolveStart } from './core/startTime';
import { Logo, NewTab, Notice } from './ui/common';
import { clipStatus, footageSignals, newId, type Clip, type ClipStatus } from './ui/model';
import {
  applyResolution, applyTypedTimes, coverageOf, effectiveDelta, emptyProject, MAX_CLIPS, needsFor, reachableStep, resultKey, STEP, STEPS,
  type Drafts, type NeedAction, type Project, type StepCtx, type TimeDraft,
} from './ui/project';
import { useFitWorker } from './ui/useFitWorker';
import { StepFiles } from './ui/StepFiles';
import { StepCheck } from './ui/StepCheck';
import { StepResult } from './ui/StepResult';
import { APP_VERSION } from './core/destinations';
import { getLang, langInfo, LANGS, setLang, t, type Lang } from './i18n';
import { analyticsAvailable, canAsk, countBucket, onConsentChange, pageview, setConsent, track, tracking } from './analytics';
import { siteBase, sitePageUrl, SUPPORT_URL } from './config';

type Theme = 'system' | 'light' | 'dark';

/** Leva o foco ao campo mais útil dentro de um bloco (o primeiro vazio, num formulário). */
function focusInside(el: HTMLElement) {
  if (el.matches('input, select, button, textarea, [tabindex]')) { el.focus({ preventScroll: true }); return; }
  const fields = [...el.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input:not([type=file]):not([type=checkbox]), select')];
  const target = fields.find((f) => !f.value) ?? el.querySelector<HTMLElement>('button, input:not([type=file]), select');
  target?.focus({ preventScroll: true });
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => { try { return (localStorage.getItem('pt-theme') as Theme) || 'system'; } catch { return 'system'; } });
  const [lang, setLangState] = useState<Lang>(getLang);
  const [step, setStepRaw] = useState(0);
  const [p, setP] = useState<Project>(emptyProject);
  const [drafts, setDrafts] = useState<Drafts>({});
  /** tentativa de avançar com pendências: destaca a lista do que falta */
  const [attempt, setAttempt] = useState<{ from: number; target: number } | null>(null);
  const [scrollReq, setScrollReq] = useState<{ id: string; n: number } | null>(null);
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

  // Idioma: muda o texto de toda a página na hora; a escolha fica salva neste navegador e vale
  // mais que o ?lang= com que a página foi aberta (que sai do endereço).
  const changeLang = useCallback((l: Lang) => {
    setLang(l, true); setLangState(l);
    try {
      const u = new URL(location.href);
      if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.toString()); }
    } catch { /* endereço sem histórico (arquivo local) */ }
  }, []);

  // Estatísticas anônimas (RF-13): só com permissão; a pergunta some quando respondida.
  const [, setConsentTick] = useState(0);
  useEffect(() => onConsentChange(() => setConsentTick((n) => n + 1)), []);
  useEffect(() => { pageview(); }, []);
  const flowStarted = useRef(false);
  const startFlow = useCallback(() => { if (!flowStarted.current) { flowStarted.current = true; track('flow_start'); } }, []);
  useEffect(() => {
    document.documentElement.lang = langInfo(lang).html;
    document.title = t('PaceTake — Sua atividade, no tempo do vídeo');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('PaceTake — Sincronização de dados para vídeos esportivos. Sua atividade, no tempo do vídeo.'));
  }, [lang]);

  // Nova etapa começa no topo, com o foco no título (leitores de tela anunciam a etapa, RF-11);
  // um pedido de rolagem (ir até um campo) vem depois e prevalece.
  const firstStep = useRef(true);
  useEffect(() => {
    window.scrollTo(0, 0);
    if (firstStep.current) { firstStep.current = false; return; }
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (!scrollReq) return;
    const el = document.getElementById(scrollReq.id);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    focusInside(el);
  }, [scrollReq]);
  const scrollToId = useCallback((id: string) => setScrollReq((r) => ({ id, n: (r?.n ?? 0) + 1 })), []);

  const update = useCallback((fn: (p: Project) => Project) => setP(fn), []);
  const updateClip = useCallback((id: string, fn: (c: Clip) => Clip) => {
    setP((prev) => ({ ...prev, clips: prev.clips.map((c) => (c.id === id ? fn(c) : c)) }));
  }, []);
  const setDraft = useCallback((id: string, d: TimeDraft | null) => setDrafts((all) => {
    const next = { ...all };
    if (d) next[id] = d; else delete next[id];
    return next;
  }), []);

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
      setP((prev) => ({ ...prev, fitLoading: false, fitError: { kind: 'corrupt', message: t('Não foi possível ler o arquivo.'), detail: (e as Error).message } }));
    }
  }, [worker]);

  const selectFit = useCallback((file: File) => {
    startFlow();
    if (p.activity) setPendingFit(file);
    else void loadFit(file);
  }, [p.activity, loadFit, startFlow]);

  // --- Vídeos ------------------------------------------------------------------------------
  const readMeta = useCallback(async (clip: Clip) => {
    if (!clip.file) return;
    const meta = await readMp4Meta(clip.file);
    updateClip(clip.id, (c) => {
      let next: Clip = { ...c, meta, metaStatus: meta.ok ? 'ok' : 'failed' };
      if (meta.ok && meta.durationS && c.durationSource !== 'manual') { next.durationS = meta.durationS; next.durationSource = 'metadados'; }
      // nova leitura não sobrescreve um horário escolhido pela pessoa (CA31); o valor lido fica guardado para voltar a ele
      const manualChoice = c.confirmed && (c.confirmed.fields.date === 'manual' || c.confirmed.fields.time === 'manual' || c.confirmed.fields.tz === 'manual');
      const auto = resolveStart(meta.ok || meta.creationNaiveMs ? meta : undefined, parseCameraName(c.name).wall);
      next = manualChoice ? { ...next, auto } : applyResolution(next, auto);
      if (!next.durationS && next.pending && !next.pending.needs.includes('duration')) next.pending = { ...next.pending, needs: [...next.pending.needs, 'duration'] };
      if (!next.durationS && next.confirmed && !next.pending) next.pending = { needs: ['duration'], reason: t('Não foi possível ler a duração deste vídeo.'), review: false, source: next.confirmed.source };
      // sinais de vídeo editado ou com velocidade alterada valem só para este arquivo (RF-05)
      next.signals = footageSignals(meta, c.name);
      return next;
    });
  }, [updateClip]);

  const addVideos = useCallback((files: File[]) => {
    const accepted = files.filter((f) => VIDEO_EXTS.includes((f.name.split('.').pop() ?? '').toLowerCase()) || f.type.startsWith('video/'));
    const rejected = files.filter((f) => !accepted.includes(f));
    const existingFiles = p.clips.flatMap((c) => (c.mode === 'file' && c.file ? [{ file: c.file, clip: c }] : []));
    const allFiles = [...existingFiles.map((e) => e.file)];
    for (const f of accepted) if (!allFiles.some((x) => x.name === f.name && x.size === f.size)) allFiles.push(f);
    // arquivos companheiros já registrados também entram no agrupamento
    for (const f of p.companions) if (!allFiles.some((x) => x.name === f.name && x.size === f.size)) allFiles.push(f);
    const groups = groupFiles(allFiles, (f) => f.name);
    const manual = p.clips.filter((c) => c.mode === 'manual');
    if (groups.length + manual.length > MAX_CLIPS) {
      setNotice(t('Nesta versão, um projeto aceita até {max} clipes. Remova algum antes de adicionar mais.', { max: MAX_CLIPS }));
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
        metaStatus: 'reading', confirmed: null, pending: null, editing: false,
        deltaOverride: null, allowPartial: false, signals: [],
      };
      toRead.push(clip);
      return clip;
    });
    const companions = groups.flatMap((g) => g.companions.map((c) => c.item));
    if (accepted.length) startFlow();
    setP((prev) => ({ ...prev, clips: [...fileClips, ...manual], companions }));
    const msgs: string[] = [];
    // formato incompatível (RF-10): diz quais arquivos ficaram de fora e o que usar no lugar
    if (rejected.length) msgs.push(t('Formato não aceito, arquivo(s) ignorado(s): {names}. Use os vídeos da câmera em MP4, MOV ou INSV (LRV e LRF são agrupados à gravação).', { names: rejected.slice(0, 3).map((f) => f.name).join(', ') + (rejected.length > 3 ? ` ${t('e mais {n}', { n: rejected.length - 3 })}` : '') }));
    const grouped = companions.length;
    if (grouped) msgs.push(t('{n} arquivo(s) de lente ou prévia foram agrupados à gravação correspondente e não geram FIT separado.', { n: grouped }));
    // uma frase por linha: o aviso é retraduzido frase a frase se o idioma mudar
    setNotice(msgs.join('\n') || null);
    toRead.forEach((c) => void readMeta(c));
  }, [p, readMeta, startFlow]);

  const addManual = useCallback((name: string, startMs: number, tz: string, durationS: number, raw: string) => {
    if (p.clips.length >= MAX_CLIPS) { setNotice(t('Nesta versão, um projeto aceita até {max} clipes.', { max: MAX_CLIPS })); return; }
    const clip: Clip = {
      id: newId(), name, mode: 'manual', brand: 'other', ext: '', files: [], metaStatus: 'none', pending: null, editing: false,
      confirmed: { startMs, timeZone: tz, source: t('Informado manualmente'), raw, fields: { date: 'manual', time: 'manual', tz: 'manual' } }, durationS, durationSource: 'manual',
      deltaOverride: null, allowPartial: false, signals: [],
    };
    startFlow();
    setP((prev) => ({ ...prev, clips: [...prev.clips, clip] }));
  }, [p.clips.length, startFlow]);

  const removeClip = useCallback((id: string) => {
    setP((prev) => {
      const target = prev.clips.find((c) => c.id === id);
      const comp = prev.companions.filter((f) => !target?.files.some((x) => x.name === f.name));
      return { ...prev, clips: prev.clips.filter((c) => c.id !== id), companions: comp, focusClipId: prev.focusClipId === id ? null : prev.focusClipId };
    });
    setDraft(id, null);
  }, [setDraft]);

  const clearProject = useCallback(() => {
    worker.reset();
    setP({ ...emptyProject(), destination: p.destination });
    setDrafts({}); setAttempt(null);
    setStepRaw(0); setNotice(null); setPendingFit(null); setProcessing(null);
    flowStarted.current = false; analysisDone.current = false; diagnosed.current.clear();
  }, [worker, p.destination]);

  // --- Geração ----------------------------------------------------------------------------
  const coverages = useMemo(() => new Map(p.clips.map((c) => [c.id, coverageOf(p, c)])), [p]);
  const statuses = useMemo(() => new Map<string, ClipStatus>(p.clips.map((c) => [c.id, clipStatus(c, coverages.get(c.id) ?? null, false, resultKey(p, c))])), [p, coverages]);

  // Análise concluída e situação inicial de cada clipe (RF-13): só categorias, nunca nomes ou horários.
  const analysisDone = useRef(false);
  const diagnosed = useRef(new Set<string>());
  useEffect(() => {
    if (!p.activity || !p.clips.length || !tracking()) return;
    const ready = p.clips.filter((c) => statuses.get(c.id) !== 'lendo');
    if (!analysisDone.current && ready.length === p.clips.length) { analysisDone.current = true; track('analysis_done', { clips: countBucket(p.clips.length) }); }
    for (const c of ready) {
      if (diagnosed.current.has(c.id)) continue;
      diagnosed.current.add(c.id);
      track('clip_diagnosed', {
        status: statuses.get(c.id), camera: c.mode === 'manual' ? 'manual' : c.brand,
        start: c.confirmed ? (c.confirmed.fields.time === 'manual' ? 'typed' : 'camera') : undefined,
      });
    }
  }, [p.activity, p.clips, statuses]);

  const generate = useCallback(async (ids: string[]) => {
    if (!p.destination || !p.activity) return;
    const jobs = p.clips.filter((c) => ids.includes(c.id)).map((c) => ({
      clipId: c.id, clipName: c.name, destination: p.destination!, timeZone: c.confirmed!.timeZone, allowPartial: c.allowPartial,
      timing: { startMs: c.confirmed!.startMs, durationS: c.durationS!, deltaS: effectiveDelta(p, c) },
    }));
    const keys = new Map(p.clips.map((c) => [c.id, resultKey(p, c)]));
    setProcessing({ done: 0, total: jobs.length });
    const tally = { ok: 0, failed: 0, partial: 0 };
    try {
      const outcome = await worker.derive(jobs, (clipId: string, result: DeriveResult, index: number, total: number) => {
        setProcessing({ done: index + 1, total });
        updateClip(clipId, (c) => ({ ...c, result, resultKey: keys.get(clipId) ?? undefined }));
        if (result.ok) tally.ok++; else tally.failed++;
        if (result.ok && result.coverage.status === 'partial') tally.partial++;
      });
      if (outcome === 'cancelled') setNotice(t('Geração cancelada. Os arquivos já concluídos continuam disponíveis.'));
      else track('export_done', { dest: p.destination, files: countBucket(tally.ok), failed: tally.failed ? 'yes' : 'no', partial: tally.partial ? 'yes' : 'no' });
    } catch (e) {
      setNotice(t('Falha na geração: {msg}', { msg: (e as Error).message }));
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
  // Os botões de avançar nunca ficam desativados: sem pendências, avançam; com pendências,
  // a lista do que falta aparece em destaque, cada item com um botão para resolver.
  const toStep = useCallback((n: number) => { setAttempt(null); setStepRaw(n); }, []);

  const go = useCallback((target: number, base?: Project) => {
    const cur = base ?? p;
    if (target <= step) { if (base) setP(base); toStep(target); return; }
    const reach = reachableStep(step, target, cur, drafts);
    let next = cur;
    if (reach >= STEP.result) {
      // seguindo para baixar: vale o que foi digitado e é válido, mesmo sem clicar em Aplicar
      const l = applyTypedTimes(cur, drafts);
      next = l.p;
      setDrafts(l.drafts);
    }
    if (next !== p) setP(next);
    if (reach > step) {
      setStepRaw(reach);
      if (reach < target) { setAttempt({ from: reach, target }); scrollToId('next-needs'); } else setAttempt(null);
    } else {
      setAttempt({ from: step, target });
      scrollToId('next-needs');
    }
  }, [p, step, drafts, toStep, scrollToId]);

  const runAction = useCallback((a: NeedAction) => {
    // resolver a última pendência depois de uma tentativa continua o avanço; se ainda houver
    // algo pendente (mesmo que não impeça), a pessoa fica na etapa e decide quando seguir
    const resolve = (next: Project) => {
      const clear = !!attempt && attempt.from === step
        && Array.from({ length: attempt.target - step }, (_, i) => needsFor(step + 1 + i, next, drafts)).every((n) => n.length === 0);
      if (clear) go(attempt!.target, next); else setP(next);
    };
    switch (a.kind) {
      case 'dest': if (step === STEP.check) scrollToId('dest-select'); else { toStep(STEP.files); scrollToId('sec-dest'); } return;
      case 'fit': if (step === STEP.check) scrollToId('sec-activity'); else { toStep(STEP.files); scrollToId('sec-fit'); } return;
      case 'videos': toStep(STEP.files); scrollToId('sec-vid'); return;
      case 'zone': if (step !== STEP.check) toStep(STEP.check); scrollToId('bulk-zone'); return;
      case 'footage-ok': resolve({ ...p, clips: p.clips.map((c) => (c.id === a.clipId ? { ...c, footageConfirmed: true } : c)) }); return;
      case 'clip':
        setP((x) => ({ ...x, focusClipId: a.clipId }));
        if (step !== STEP.check) toStep(STEP.check);
        scrollToId('clip-editor');
        return;
      case 'revise':
        setP((x) => ({ ...x, focusClipId: a.clipId, clips: x.clips.map((c) => (c.id === a.clipId ? { ...c, editing: true } : c)) }));
        if (step !== STEP.check) toStep(STEP.check);
        scrollToId('clip-editor');
        return;
      case 'partial': resolve({ ...p, clips: p.clips.map((c) => (c.id === a.clipId ? { ...c, allowPartial: true } : c)) }); return;
    }
  }, [attempt, step, p, drafts, go, toStep, scrollToId]);

  // o texto das pendências depende do idioma
  const nextNeeds = useMemo(() => (step < STEP.result ? needsFor(step + 1, p, drafts) : []), [step, p, drafts, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const reachable = useMemo(() => reachableStep(0, STEP.result, p, drafts), [p, drafts]);

  // Ao abrir "Baixar e usar", os arquivos dos clipes prontos são gerados na hora: a pessoa já pediu
  // ao continuar (RF-09). Depois disso, uma mudança (destino, horário) pede "Gerar novamente".
  useEffect(() => {
    if (step !== STEP.result || processing || !p.activity || !p.destination) return;
    const ids = p.clips.filter((c) => statuses.get(c.id) === 'pronto').map((c) => c.id);
    if (ids.length) void generate(ids);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const ctx: StepCtx = {
    p, update, updateClip, statuses, coverages, setStep: toStep, notice, setNotice,
    drafts, setDraft, go, runAction, nextNeeds, attempted: !!attempt && attempt.from === step,
  };

  const missingBasics = !p.activity || !p.destination;

  return (
    <div className="app">
      <div className="shell">
        <header className="top">
          <Logo />
          <div className="top-actions">
            <span className="local-note">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              {t('Arquivos no seu dispositivo')}
            </span>
            <label className="sr-only" htmlFor="lang">{t('Idioma')}</label>
            <select id="lang" value={lang} onChange={(e) => changeLang(e.target.value as Lang)} className="top-select">
              {LANGS.map((l) => <option key={l.id} value={l.id} lang={l.html}>{l.label}</option>)}
            </select>
            <label className="sr-only" htmlFor="theme">{t('Tema')}</label>
            <select id="theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)} className="top-select">
              <option value="system">{t('Tema do sistema')}</option>
              <option value="light">{t('Tema claro')}</option>
              <option value="dark">{t('Tema escuro')}</option>
            </select>
            {(p.activity || p.clips.length > 0) && <button className="btn small ghost danger" onClick={clearProject}>{t('Limpar projeto')}</button>}
          </div>
        </header>
        <nav className="steps" aria-label={t('Etapas')}>
          {/* no celular: a etapa atual por nome e o progresso, além dos marcadores (RF-11) */}
          <div className="steps-now" aria-hidden="true">
            <span className="small muted">{t('Etapa {n} de {total}', { n: step + 1, total: STEPS.length })}</span>
            <strong>{t(STEPS[step])}</strong>
            <span className="steps-bar"><span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></span>
          </div>
          <ol>
            {STEPS.map((s, i) => {
              const locked = i > step && i > reachable;
              return (
                <li key={s}>
                  <button type="button" aria-current={step === i ? 'step' : undefined} className={`${i < step ? 'done' : ''} ${locked ? 'locked' : ''}`}
                    title={locked ? t('Ver o que falta para abrir esta etapa') : undefined} onClick={() => go(i)}>
                    <span className="dot num" aria-hidden="true">{i < step ? '✓' : i + 1}</span>
                    <span className="txt">{t(s)}</span>
                    {i < step && <span className="sr-only">{t('(concluída)')}</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <main className="content">
          {step === STEP.files && <StepFiles {...ctx} onFit={selectFit} pendingFit={pendingFit} confirmFit={() => pendingFit && loadFit(pendingFit)} cancelFit={() => setPendingFit(null)}
            onVideos={addVideos} onManual={addManual} onRemove={removeClip} />}
          {step === STEP.check && <StepCheck {...ctx} onFit={selectFit} />}
          {step === STEP.result && missingBasics && (
            <Notice tone="warn" title={t('Falta a atividade FIT ou o destino.')} action={<button className="btn small" onClick={() => toStep(STEP.check)}>{t('Voltar para a conferência')}</button>}>
              {t('Escolha os dois em Conferir sincronização para continuar.')}
            </Notice>
          )}
          {step === STEP.result && !missingBasics && <StepResult {...ctx} generate={generate} cancel={cancel} processing={processing} />}
          {canAsk() && <ConsentCard lang={lang} />}
        </main>
      </div>
      <footer className="app-foot">
        <p>PaceTake {APP_VERSION} · {t('Os arquivos são processados neste navegador e não são enviados. Recarregar ou fechar a página apaga o projeto.')}</p>
        {/* links abrem em outra aba: sair desta página apagaria o projeto */}
        <nav className="foot-links" aria-label={t('Links do PaceTake')}>
          <NewTab href={`${sitePageUrl(lang, 'home', siteBase())}#guides`}>{t('Guias')}</NewTab>
          <NewTab href={sitePageUrl(lang, 'compatibility', siteBase())}>{t('Compatibilidade')}</NewTab>
          <NewTab href={sitePageUrl(lang, 'privacy', siteBase())}>{t('Privacidade')}</NewTab>
          {SUPPORT_URL && <NewTab href={SUPPORT_URL}>{t('Apoie o PaceTake')}</NewTab>}
          {analyticsAvailable() && !canAsk() && (
            <span>
              {tracking() ? t('Estatísticas anônimas: ativadas') : t('Estatísticas anônimas: desativadas')}{' '}
              <button type="button" className="link-btn" onClick={() => setConsent(tracking() ? 'denied' : 'granted')}>{tracking() ? t('Desativar') : t('Ativar')}</button>
            </span>
          )}
        </nav>
      </footer>
    </div>
  );
}

/** Pergunta discreta sobre estatísticas anônimas (RF-13): não bloqueia nada e some quando respondida. */
function ConsentCard({ lang }: { lang: Lang }) {
  return (
    <section className="card soft consent" aria-labelledby="consent-h">
      <h2 id="consent-h" className="consent-title">{t('Ajude a melhorar o PaceTake?')}</h2>
      <p className="small">
        {t('Com sua permissão, contamos de forma anônima quais etapas e editores são usados e quais problemas aparecem. Nunca enviamos arquivos, nomes, rotas, coordenadas ou horários.')}{' '}
        <NewTab href={sitePageUrl(lang, 'privacy', siteBase())}>{t('Como funciona')}</NewTab>
      </p>
      <div className="row">
        <button type="button" className="btn small" onClick={() => setConsent('granted')}>{t('Permitir estatísticas anônimas')}</button>
        <button type="button" className="btn small ghost" onClick={() => setConsent('denied')}>{t('Agora não')}</button>
      </div>
    </section>
  );
}
