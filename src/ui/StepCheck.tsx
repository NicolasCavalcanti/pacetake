import { useEffect } from 'react';
import { DESTINATIONS } from '../core/destinations';
import { fmtDateBR, fmtTimeHMS } from '../core/startTime';
import { fmtDelta, fmtDur, fmtInstant, fmtOffset, tzOffsetMinutes } from '../core/time';
import type { DestinationId } from '../core/types';
import { ActivityCard, BulkZone, ClipTimeEditor } from './ClipTimeEditor';
import { ClipSync, clipRelations, DeltaCard, Overview } from './ClipSync';
import { NeedsPanel, StatusPill } from './common';
import { isTimed, type Clip } from './model';
import { editorSig, effectiveDelta, isBlocked, pendingText, untimedCause, type StepCtx } from './project';
import { t } from '../i18n';

/** Clipe que pede ação: sem início aplicado, em edição, ou com algo a resolver antes de gerar. */
const needsAction = (status?: string) => !!status && status !== 'pronto' && status !== 'gerado' && status !== 'aguardando-atividade';

/**
 * Etapa 2, "Conferir sincronização" (RF-09): o início de cada vídeo e a sincronização numa tela só.
 * Com tudo resolvido, basta conferir o resumo e seguir. Só o clipe com pendência abre o formulário;
 * os outros mostram a sincronização. A seleção e os rascunhos de cada clipe ficam guardados.
 */
export function StepCheck(props: StepCtx & { onFit: (f: File) => void }) {
  const { p, update, statuses, coverages } = props;
  const act = p.activity;
  const timed = p.clips.filter(isTimed).sort((a, b) => a.confirmed!.startMs - b.confirmed!.startMs);
  // primeiro os clipes que pedem ação, na ordem em que foram adicionados; depois os prontos, por horário
  const waiting = p.clips.filter((c) => !isTimed(c));
  const list: Clip[] = [...waiting, ...timed];
  const sel = list.find((c) => c.id === p.focusClipId)
    ?? list.find((c) => needsAction(statuses.get(c.id)))
    ?? list[0];
  // fixa a seleção: aplicar o horário não faz o painel pular para outro clipe
  useEffect(() => { if (sel && sel.id !== p.focusClipId) update((x) => ({ ...x, focusClipId: sel.id })); }, [sel?.id, p.focusClipId, update]);
  const select = (id: string) => {
    update((x) => ({ ...x, focusClipId: id }));
    // no celular, o clipe escolhido aparece abaixo da lista: leva a pessoa até ele
    if (window.matchMedia('(max-width: 860px)').matches) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => document.getElementById('clip-panel')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
    }
  };
  const blocked = isBlocked(props.nextNeeds);
  const ready = list.filter((c) => { const s = statuses.get(c.id); return s === 'pronto' || s === 'gerado'; }).length;
  const relations = clipRelations(timed);
  const showSync = !!sel && !!act && isTimed(sel);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 tabIndex={-1}>{t('Confira a sincronização.')}</h1>
          <p className="lead">{t('O início de cada vídeo vem dos metadados. Só pedimos o que não foi possível ler.')}</p>
        </div>
        <label className="field dest-field">{t('Destino')}
          <select id="dest-select" value={p.destination ?? ''} onChange={(e) => update((x) => ({ ...x, destination: e.target.value as DestinationId }))}>
            <option value="" disabled>{t('Escolha o destino')}</option>
            {DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
        </label>
      </div>

      <ActivityCard {...props} />
      <BulkZone {...props} />
      {act && timed.length > 0 && <Overview {...props} timed={timed} sel={sel && isTimed(sel) ? sel : undefined} onSelect={select} notes={relations} />}

      <div className="check-grid">
        <section className="check-list stack-sm" aria-labelledby="clips-h">
          <h3 id="clips-h">{t('Clipes ({n})', { n: list.length })}</h3>
          <ul className="clip-list">
            {list.map((c) => {
              const cov = coverages.get(c.id);
              const timedNow = isTimed(c);
              return (
                <li key={c.id}>
                  <button type="button" className="clip-item" aria-current={c.id === sel?.id ? 'true' : undefined} onClick={() => select(c.id)}>
                    <span className="row between"><span className="n">{c.name}</span><StatusPill status={statuses.get(c.id)!} /></span>
                    <span className="small muted num">
                      {timedNow
                        ? `${fmtInstant(c.confirmed!.startMs, c.confirmed!.timeZone, true)} (${fmtOffset(tzOffsetMinutes(c.confirmed!.timeZone, c.confirmed!.startMs))}) · ${fmtDur(c.durationS!)}${act ? ` · ${t('ajuste {d}', { d: fmtDelta(effectiveDelta(p, c)) })}${c.deltaOverride !== null ? t(' (exceção)') : ''}` : ''}`
                        : c.pending?.date && c.pending.time && !c.editing
                          ? `${t('Lido do arquivo: {when}', { when: `${fmtDateBR(c.pending.date)} ${fmtTimeHMS(c.pending.time)}` })} · ${pendingText(c)}`
                          : untimedCause(c, props.drafts).text.replace(/^./, (m) => m.toUpperCase())}
                    </span>
                    {cov?.status === 'partial' && <span className="xs">{t('Dados de {from} a {to}', { from: fmtDur(cov.coveredFromS), to: fmtDur(cov.coveredToS) })}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <div className="check-panel" id="clip-panel">
          {sel && (showSync
            ? <ClipSync key={sel.id} {...props} clip={sel} cov={coverages.get(sel.id) ?? null} />
            : <ClipTimeEditor key={editorSig(sel)} {...props} clip={sel} />)}
        </div>
        {act && timed.length > 0 && <div className="check-delta"><DeltaCard {...props} /></div>}
      </div>

      <NeedsPanel needs={props.nextNeeds} attempted={props.attempted} target={t('Baixar e usar')} onAction={props.runAction} />
      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <button className="btn ghost" onClick={() => props.setStep(0)}>{t('Voltar')}</button>
        <span className="small muted">
          {blocked ? t('Resolva os itens acima para gerar os arquivos.')
            : ready === list.length ? t('Tudo certo: {n} clipe(s) prontos para gerar.', { n: ready })
            : t('{n} de {total} clipe(s) prontos. Horários digitados são aplicados ao continuar.', { n: ready, total: list.length })}
        </span>
        <button className="btn primary" onClick={() => props.go(2)}>{t('Gerar arquivos')}</button>
      </div>
    </>
  );
}
