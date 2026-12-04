import { useEffect, useMemo, useRef, useState } from 'react';
import { effectiveDelta, type StepCtx } from './project';
import { destinationById } from '../core/destinations';
import { activityWindow, sampleAt, samplesInWindow, type Coverage } from '../core/engine';
import { fmtDelta, fmtDur, fmtSpan, fmtInstant, parseDur, instantToWallClock, wallClockToInstant } from '../core/time';
import type { Activity } from '../core/types';
import { Axis, NeedsPanel, Notice, Pill, StatusPill } from './common';
import { isTimed, type Clip } from './model';
import { fmtDec, t, tk, tx } from '../i18n';
import { Rich } from '../i18n/Rich';

const pct = (v: number) => `${Math.max(0, Math.min(100, v * 100))}%`;

/** Rótulos curtos dos indicadores, para as etiquetas do clipe. */
const SHORT_LABEL: Record<string, string> = {
  position: 'GPS', speed: tk('Velocidade'), distance: tk('Distância'), altitude: tk('Altitude'), heartRate: tk('FC'),
  cadence: tk('Cadência'), power: tk('Potência'), temperature: tk('Temperatura'),
};

function ticksFor(start: number, end: number, fmt: (t: number) => string, n = 5) {
  return Array.from({ length: n }, (_, i) => ({ pos: i / (n - 1), label: fmt(start + ((end - start) * i) / (n - 1)) }));
}

export function StepSync(props: StepCtx) {
  const { p, update, statuses, coverages } = props;
  const act = p.activity!;
  const dest = destinationById(p.destination!);
  const timed = p.clips.filter(isTimed).sort((a, b) => a.confirmed!.startMs - b.confirmed!.startMs);
  const sel = timed.find((c) => c.id === p.focusClipId) ?? timed[0];
  const setSelId = (id: string) => update((x) => ({ ...x, focusClipId: id }));
  const [deltaText, setDeltaText] = useState(String(p.globalDelta));
  useEffect(() => setDeltaText(String(p.globalDelta)), [p.globalDelta]);

  // Visão geral, na referência da câmera (atividade deslocada pelo ajuste global)
  const d = p.globalDelta * 1000;
  const aStart = act.periodStart + d, aEnd = act.periodEnd + d;
  const lo = Math.min(aStart, ...timed.map((c) => c.confirmed!.startMs));
  const hi = Math.max(aEnd, ...timed.map((c) => c.confirmed!.startMs + c.durationS! * 1000));
  const span = Math.max(1, hi - lo);
  const x = (t: number) => (t - lo) / span;

  // lacunas e sobreposições entre clipes (RN04)
  const relations: string[] = [];
  for (let i = 1; i < timed.length; i++) {
    const prevEnd = timed[i - 1].confirmed!.startMs + timed[i - 1].durationS! * 1000;
    const gap = (timed[i].confirmed!.startMs - prevEnd) / 1000;
    if (gap < -0.5) relations.push(t('{a} e {b} se sobrepõem em {d}.', { a: timed[i - 1].name, b: timed[i].name, d: fmtDur(-gap) }));
    else if (gap > 0.5) relations.push(t('Intervalo de {d} entre {a} e {b}.', { a: timed[i - 1].name, b: timed[i].name, d: fmtDur(gap) }));
  }

  const applyGlobal = (v: number) => update((x) => ({ ...x, globalDelta: v }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('Coloque os dados no tempo certo.')}</h1>
          <p className="lead">{t('Confira a atividade e cada clipe antes de gerar o arquivo FIT.')}</p>
        </div>
        <Pill tone="neutral">{t('Destino: {dest}', { dest: dest.label })}</Pill>
      </div>

      <section className="card stack" aria-labelledby="tl-h">
        <div className="row between">
          <h3 id="tl-h">{t('Uma linha do tempo.')}</h3>
          <span className="small muted num">{fmtInstant(lo, p.timeZone)} – {fmtInstant(hi, p.timeZone)} · {p.timeZone}</span>
        </div>
        <div className="tl">
          <span />
          <Axis ticks={ticksFor(lo, hi, (t) => fmtInstant(t, p.timeZone))} />
          <span className="lbl activity">{t('Atividade')}</span>
          <div className="track" aria-label={t('Período da atividade')}>
            <div className="seg activity" style={{ left: pct(x(aStart)), width: pct(x(aEnd) - x(aStart)) }}>{t('Dados disponíveis')}</div>
            {act.gaps.map((g, i) => <div key={i} className="seg nodata" style={{ left: pct(x(g.start + d)), width: pct((g.end - g.start) / span) }} title={t('Intervalo sem amostras')} />)}
            {act.pauses.map((g, i) => <div key={'p' + i} className="seg pause" style={{ left: pct(x(g.start + d)), width: pct((g.end - g.start) / span) }} title={t('Pausa')} />)}
          </div>
          <span className="lbl video">{t('Clipes')}</span>
          <div className="track">
            {timed.map((c) => (
              <button key={c.id} className={`seg video ${c.id === sel?.id ? 'sel' : ''}`} style={{ left: pct(x(c.confirmed!.startMs)), width: pct((c.durationS! * 1000) / span), border: 0, cursor: 'pointer' }}
                onClick={() => setSelId(c.id)} title={c.name} aria-label={t('Selecionar {name}', { name: c.name })}>{c.name.replace(/\.[^.]+$/, '')}</button>
            ))}
          </div>
        </div>
        <div className="legend">
          <span><i style={{ background: 'var(--activity)' }} />{t('Atividade')}</span>
          <span><i style={{ background: 'var(--video)' }} />{t('Clipe')}</span>
          <span><i style={{ background: 'repeating-linear-gradient(135deg, var(--hatch) 0 3px, transparent 3px 6px)' }} />{t('Sem dados')}</span>
        </div>
        {relations.map((r) => <p key={r} className="small muted">{r}</p>)}
      </section>

      <div className="grid-side">
        <div className="stack">
          <div className="card stack-sm">
            <h3>{t('Ajuste entre relógios')}</h3>
            <p className="small muted">{t('Δ = horário da câmera − horário da atividade, no mesmo acontecimento. Positivo: câmera adiantada.')}</p>
            <label className="field">{t('Ajuste global (segundos)')}
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <button className="btn small" onClick={() => applyGlobal(p.globalDelta - 1)} aria-label={t('Diminuir 1 segundo')}>−1</button>
                <input type="number" step={1} className="num" value={deltaText} onChange={(e) => { setDeltaText(e.target.value); const v = parseInt(e.target.value, 10); if (Number.isFinite(v)) applyGlobal(v); }} />
                <button className="btn small" onClick={() => applyGlobal(p.globalDelta + 1)} aria-label={t('Aumentar 1 segundo')}>+1</button>
              </div>
            </label>
            {p.globalDelta !== 0 && <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => applyGlobal(0)}>{t('Restaurar para 0 s')}</button>}
            <p className="xs muted">{t('O ajuste é aplicado uma única vez, ao gerar, sempre a partir do FIT original.')}</p>
          </div>
          <div className="clip-list">
            {timed.map((c) => {
              const cov = coverages.get(c.id);
              return (
                <button key={c.id} className="clip-item" aria-pressed={c.id === sel?.id} onClick={() => setSelId(c.id)}>
                  <span className="row between"><span className="n">{c.name}</span><StatusPill status={statuses.get(c.id)!} /></span>
                  <span className="small muted num">{fmtInstant(c.confirmed!.startMs, c.confirmed!.timeZone)} · {fmtDur(c.durationS!)} · {t('ajuste {d}', { d: fmtDelta(effectiveDelta(p, c)) })}{c.deltaOverride !== null ? t(' (exceção)') : ''}</span>
                  {cov?.status === 'partial' && <span className="xs">{t('Dados de {from} a {to}', { from: fmtDur(cov.coveredFromS), to: fmtDur(cov.coveredToS) })}</span>}
                </button>
              );
            })}
          </div>
        </div>
        {sel && <ClipSync key={sel.id} {...props} clip={sel} cov={coverages.get(sel.id) ?? null} />}
      </div>

      <NeedsPanel needs={props.nextNeeds} attempted={props.attempted} target={t('Resultado')} onAction={props.runAction} />
      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(1)}>{t('Voltar')}</button>
        <span className="small muted">{t('O FIT será preparado para {dest}. Depois, importe-o junto ao vídeo no destino.', { dest: dest.label })}</span>
        <button className="btn primary" onClick={() => props.go(3)}>{t('Revisar e gerar')}</button>
      </div>
    </>
  );
}

function Spark({ act, clip, delta, cov, cursorS }: { act: Activity; clip: Clip; delta: number; cov: Coverage; cursorS: number | null }) {
  const D = clip.durationS!;
  const samples = useMemo(() => samplesInWindow(act.records, cov.window), [act, cov.window]);
  const metric = samples.some((s) => s.speed !== undefined) ? 'speed' : samples.some((s) => s.hr !== undefined) ? 'hr' : null;
  const W = 600, H = 64;
  const path = useMemo(() => {
    if (!metric) return '';
    const vals = samples.map((s) => (metric === 'speed' ? s.speed : s.hr)).filter((v): v is number => v !== undefined);
    const max = Math.max(1, ...vals), min = metric === 'hr' ? Math.min(...vals) - 5 : 0;
    let dstr = ''; let prevT = -Infinity;
    for (const s of samples) {
      const v = metric === 'speed' ? s.speed : s.hr;
      if (v === undefined) { prevT = -Infinity; continue; }
      const xs = ((s.t - cov.window.start) / 1000 / D) * W;
      const ys = H - 4 - ((v - min) / (max - min || 1)) * (H - 8);
      dstr += `${s.t - prevT > 5000 ? 'M' : 'L'}${xs.toFixed(1)},${ys.toFixed(1)}`;
      prevT = s.t;
    }
    return dstr;
  }, [samples, metric, cov.window.start, D]);
  void delta;
  return (
    <div className="stack-sm">
      <div className="tl">
        <span />
        <Axis ticks={ticksFor(0, D, (s) => fmtDur(s))} />
        <span className="lbl activity">{t('Atividade')}</span>
        <div className="track" aria-label={t('Cobertura de dados no clipe')}>
          {cov.status !== 'none' && <div className="seg activity" style={{ left: pct(cov.coveredFromS / D), width: pct((cov.coveredToS - cov.coveredFromS) / D), paddingLeft: cov.leadMissingS > 0 ? 16 : undefined }}>{t('Dados disponíveis')}</div>}
          {cov.leadMissingS > 0 && <div className="seg nodata" style={{ left: 0, width: pct(cov.leadMissingS / D) }}>{t('Sem dados')}</div>}
          {cov.trailMissingS > 0 && <div className="seg nodata" style={{ right: 0, width: pct(cov.trailMissingS / D) }}>{t('Sem dados')}</div>}
          {cov.gapsInside.map((g, i) => <div key={i} className="seg nodata" style={{ left: pct(g.fromS / D), width: pct((g.toS - g.fromS) / D) }} title={t('Intervalo sem amostras')} />)}
          {cov.pausesInside.map((g, i) => <div key={'p' + i} className="seg pause" style={{ left: pct(g.fromS / D), width: pct((g.toS - g.fromS) / D) }} title={t('Pausa')} />)}
          {cursorS !== null && <div className="cursor" style={{ left: pct(cursorS / D) }} />}
        </div>
        <span className="lbl video">{t('Clipe')}</span>
        <div className="track thin"><div className="seg video" style={{ left: 0, width: '100%' }}>{clip.name.replace(/\.[^.]+$/, '')}</div>
          {cursorS !== null && <div className="cursor" style={{ left: pct(cursorS / D) }} />}</div>
        {metric && <span className="lbl small muted" style={{ fontWeight: 500 }}>{metric === 'speed' ? t('Velocidade') : t('FC')}</span>}
        {metric && (
          <div style={{ position: 'relative' }}>
            <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
              <path d={path} fill="none" stroke="var(--activity)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            {cursorS !== null && <div className="cursor" style={{ left: pct(cursorS / D), top: 0, bottom: 0 }} />}
          </div>
        )}
      </div>
    </div>
  );
}

function ClipSync({ p, update, updateClip, setStep, clip, cov }: StepCtx & { clip: Clip; cov: Coverage | null }) {
  const act = p.activity!;
  const delta = effectiveDelta(p, clip);
  const D = clip.durationS!;
  const C = clip.confirmed!.startMs;
  const tz = clip.confirmed!.timeZone;
  const [pos, setPos] = useState<number | null>(null);
  const [posText, setPosText] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoErr, setVideoErr] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camT, setCamT] = useState('');
  const [actT, setActT] = useState('');
  const [ovText, setOvText] = useState(clip.deltaOverride !== null ? String(clip.deltaOverride) : '');

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);
  const canTryVideo = !!clip.file && clip.ext !== 'insv';

  if (!cov) return null;
  const at = pos !== null ? sampleAt(act.records, C + pos * 1000 - delta * 1000) : undefined;
  const w = activityWindow({ startMs: C, durationS: D, deltaS: delta });

  const eventDelta = (() => {
    const day = instantToWallClock(C, tz);
    const parse = (v: string) => { const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(v.trim()); return m ? wallClockToInstant({ ...day, h: +m[1], mi: +m[2], s: +(m[3] ?? 0) }, tz) : null; };
    const c = parse(camT), a = parse(actT);
    return c !== null && a !== null ? Math.round((c - a) / 1000) : null;
  })();

  return (
    <div className="card stack">
      <div className="row between">
        <div>
          <span className="kind video">{t('Clipe de vídeo')}</span>
          <h3 style={{ overflowWrap: 'anywhere' }}>{clip.name}</h3>
        </div>
        <div className="stack-sm" style={{ justifyItems: 'end' }}>
          <span className="small muted num">{t('Início {start} · janela na atividade {from} – {to}', { start: fmtInstant(C, tz, true), from: fmtInstant(w.start, tz), to: fmtInstant(w.end, tz) })}</span>
          <button className="btn small" onClick={() => { update((x) => ({ ...x, focusClipId: clip.id, clips: x.clips.map((c) => (c.id === clip.id ? { ...c, editing: true } : c)) })); setStep(1); }}>{t('Alterar data ou horário')}</button>
        </div>
      </div>

      <Spark act={act} clip={clip} delta={delta} cov={cov} cursorS={pos} />

      {cov.status === 'full' && <Notice tone="info" title={t('Pronto para gerar')}>{t('Há dados em todo o período deste clipe.')}{cov.pausesInside.length ? t(' Inclui {n} pausa(s), mantida(s) na posição real.', { n: cov.pausesInside.length }) : ''}</Notice>}
      {cov.status === 'none' && <Notice tone="error" title={t('Este clipe está fora da atividade.')}>{t('Este vídeo está fora do período registrado. Revise o horário ou selecione outra atividade.')}</Notice>}
      {cov.status === 'partial' && (
        <Notice tone="warn" title={cov.leadMissingS > 0 ? t('Os primeiros {span} estão sem dados.', { span: fmtSpan(cov.leadMissingS) }) : t('Os últimos {span} estão sem dados.', { span: fmtSpan(cov.trailMissingS) })}>
          {cov.leadMissingS > 0 ? t('As medições começam aos {t} deste vídeo. Antes disso, não há medições disponíveis.', { t: fmtDur(cov.leadMissingS) }) + ' ' : ''}
          {cov.trailMissingS > 0 ? t('As medições terminam aos {t}.', { t: fmtDur(cov.coveredToS) }) + ' ' : ''}
          {t('Confira os horários. Esse intervalo não comprova erro no relógio, e nenhum valor será inventado para preenchê-lo.')}
          <label className="check" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={clip.allowPartial} onChange={(e) => updateClip(clip.id, (c) => ({ ...c, allowPartial: e.target.checked }))} />
            <span><Rich text={t('Gerar com os dados disponíveis (arquivo **{suffix}**, para teste). O comportamento do destino com trechos sem dados ainda não foi homologado.', { suffix: t('_parcial') })} /></span>
          </label>
        </Notice>
      )}
      {cov.gapsInside.length > 0 && <Notice tone="warn" title={t('Intervalos sem amostras neste clipe')}>{t('{list}. Eles ficam sem dados, sem preenchimento.', { list: cov.gapsInside.map((g) => `${fmtDur(g.fromS)}–${fmtDur(g.toS)}`).join(', ') })}</Notice>}
      {cov.indicators.length > 0 && (
        <div className="row" style={{ gap: 6 }}>
          {cov.indicators.map((i) => <Pill key={i.key} tone="neutral">{t(SHORT_LABEL[i.key] ?? i.key)} {fmtDur(Math.max(0, i.firstOffsetS))}–{fmtDur(Math.min(D, i.lastOffsetS))}</Pill>)}
        </div>
      )}

      <details>
        <summary>{t('Conferir um acontecimento no vídeo')}</summary>
        <div className="stack" style={{ marginTop: 12 }}>
          {canTryVideo && !videoUrl && !videoErr && <button className="btn small" style={{ justifySelf: 'start' }} onClick={() => setVideoUrl(URL.createObjectURL(clip.file!))}>{t('Abrir prévia do vídeo')}</button>}
          {videoUrl && !videoErr && (
            <video ref={videoRef} className="preview" src={videoUrl} controls preload="metadata" playsInline muted
              onError={() => { setVideoErr(true); setVideoUrl(null); }}
              onTimeUpdate={(e) => { const ct = (e.target as HTMLVideoElement).currentTime; setPos(ct); setPosText(fmtDur(ct)); }} />
          )}
          {(videoErr || clip.ext === 'insv' || !clip.file) && <p className="small muted">{videoErr || clip.ext === 'insv' ? t('Este navegador não reproduz o vídeo. Você pode continuar usando os horários.') : t('Clipe sem arquivo: use as posições mostradas no editor.')}</p>}
          <label className="field">{t('Posição no vídeo (mm:ss)')}
            <input type="text" value={posText} onChange={(e) => { setPosText(e.target.value); const v = parseDur(e.target.value); setPos(v !== null && v >= 0 && v <= D ? v : null); }} placeholder={t('Ex.: {name}', { name: '05:12' })} />
          </label>
          {pos !== null && (
            <table className="kv num"><tbody>
              <tr><td>{t('Horário na câmera')}</td><td>{fmtInstant(C + pos * 1000, tz)}</td></tr>
              <tr><td>{t('Horário na atividade')}</td><td>{fmtInstant(C + pos * 1000 - delta * 1000, tz)}</td></tr>
              <tr><td>{t('Medições neste ponto')}</td><td>{at ? [
                at.speed !== undefined && `${fmtDec(at.speed * 3.6, 1)} km/h`,
                at.hr !== undefined && `${at.hr} bpm`,
                at.dist !== undefined && t('{km} km no trecho', { km: fmtDec((at.dist - (samplesInWindow(act.records, cov.window).find((s) => s.dist !== undefined)?.dist ?? 0)) / 1000, 2) }),
                at.alt !== undefined && `${at.alt.toFixed(0)} m`,
              ].filter(Boolean).join(' · ') || t('sem indicadores') : t('Sem dados')}</td></tr>
            </tbody></table>
          )}
          <div className="card soft stack-sm">
            <strong className="small">{t('Calcular o ajuste por um acontecimento')}</strong>
            <p className="xs muted">{t('Ex.: uma parada ou largada visível no vídeo e no registro da atividade.')}</p>
            <div className="grid-2" style={{ gap: 12 }}>
              <label className="field">{t('Na câmera (hh:mm:ss)')}<input type="text" value={camT} onChange={(e) => setCamT(e.target.value)} placeholder={pos !== null ? fmtInstant(C + pos * 1000, tz) : '11:41:30'} /></label>
              <label className="field">{t('Na atividade (hh:mm:ss)')}<input type="text" value={actT} onChange={(e) => setActT(e.target.value)} placeholder="11:41:27" /></label>
            </div>
            {eventDelta !== null && (
              <div className="row">
                <span className="num">Δ = {fmtDelta(eventDelta)}</span>
                <button className="btn small" onClick={() => update((x) => ({ ...x, globalDelta: eventDelta }))}>{t('Usar como ajuste global')}</button>
                <button className="btn small" onClick={() => { updateClip(clip.id, (c) => ({ ...c, deltaOverride: eventDelta })); setOvText(String(eventDelta)); }}>{t('Usar só neste clipe')}</button>
              </div>
            )}
          </div>
        </div>
      </details>

      <details open={clip.deltaOverride !== null}>
        <summary>{t('Exceção de ajuste para este clipe')}</summary>
        <div className="row" style={{ marginTop: 12 }}>
          <label className="field" style={{ flex: 1 }}>{t('Ajuste só deste clipe (segundos)')}
            <input type="number" step={1} className="num" value={ovText} placeholder={t('Global: {n}', { n: p.globalDelta })}
              onChange={(e) => { setOvText(e.target.value); const v = parseInt(e.target.value, 10); updateClip(clip.id, (c) => ({ ...c, deltaOverride: Number.isFinite(v) ? v : null })); }} />
          </label>
          {clip.deltaOverride !== null && <button className="btn small ghost" style={{ alignSelf: 'end' }} onClick={() => { setOvText(''); updateClip(clip.id, (c) => ({ ...c, deltaOverride: null })); }}>{t('Usar o ajuste global')}</button>}
        </div>
      </details>
      {clip.signals.map((s) => <Notice key={s} tone="warn" title={t('Confira a gravação')}>{tx(s)}</Notice>)}
    </div>
  );
}
