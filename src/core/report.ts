import type { Activity, DestinationId } from './types';
import { INDICATOR_LABEL } from './types';
import type { DeriveResult } from './engine';
import { APP_VERSION, PROFILE_VERSION, destinationById } from './destinations';
import { fmtDelta, fmtDur, fmtInstant, fmtOffset, tzOffsetMinutes } from './time';
import { fmtInt, t, tx } from '../i18n';

export interface ReportClip {
  name: string;
  files: string[];
  startMs: number;
  durationS: number;
  timeSource: string;
  rawTime?: string;
  timeZone: string;
  deltaS: number;
  deltaSource: 'global' | 'exceção do clipe';
  result?: DeriveResult;
  excludedReason?: string;
}

export function buildReport(act: Activity, dest: DestinationId, clips: ReportClip[], displayTz: string): string {
  const d = destinationById(dest);
  const L: string[] = [];
  const tzLabel = (tz: string, at: number) => `${tz} (${fmtOffset(tzOffsetMinutes(tz, at))})`;
  L.push(t('PaceTake — Relatório de preparação de arquivos FIT'));
  L.push(t('App {app} · perfil de saída {profile}', { app: APP_VERSION, profile: PROFILE_VERSION }));
  L.push(t('Destino: {dest}', { dest: d.label }));
  L.push('');
  L.push(t('Os arquivos FIT gerados são derivados para uso em vídeo. Eles não substituem a atividade original nem devem ser enviados como novo treino.'));
  L.push(t('O FIT e os vídeos originais não foram alterados.'));
  L.push('');
  L.push(t('ATIVIDADE DE ORIGEM'));
  L.push('  ' + t('Arquivo: {file} ({n} bytes)', { file: act.fileName, n: fmtInt(act.size) }));
  L.push(`  SHA-256: ${act.sha256}`);
  L.push('  ' + t('Esporte: {sport}', { sport: `${act.sport}${act.subSport ? ' / ' + act.subSport : ''}` }));
  L.push('  ' + t('Período: {from} a {to} — {tz}', { from: fmtInstant(act.sessionStart, displayTz, true), to: fmtInstant(act.sessionEnd, displayTz, true), tz: tzLabel(displayTz, act.sessionStart) }));
  L.push('  ' + t('Tempo decorrido: {elapsed} · Temporizador ativo: {timer}', { elapsed: fmtDur(act.elapsedS, true), timer: act.timerS !== undefined ? fmtDur(act.timerS, true) : t('não informado') }));
  L.push('  ' + t('Registros: {n}', { n: act.records.length }));
  if (act.omittedRecordFields.length) L.push('  ' + t('Campos não incluídos nos derivados: {list}', { list: act.omittedRecordFields.map(tx).join(', ') }));
  L.push('');
  L.push(t('CONVENÇÃO DE AJUSTE'));
  L.push('  ' + t('Δ = horário da câmera − horário da atividade, no mesmo acontecimento. Δ positivo: câmera adiantada.'));
  L.push('  ' + t('Janela consultada no FIT: [C − Δ, C + D − Δ). Horário no derivado: t + Δ. Ajuste aplicado uma única vez.'));
  L.push('');
  for (const c of clips) {
    L.push('—'.repeat(60));
    L.push(t('CLIPE: {name}', { name: c.name }));
    L.push('  ' + t('Arquivos da captura: {list}', { list: c.files.length ? c.files.join(', ') : t('(cadastro manual, sem arquivo)') }));
    L.push('  ' + t('Início confirmado: {start} — {tz}', { start: fmtInstant(c.startMs, c.timeZone, true), tz: tzLabel(c.timeZone, c.startMs) }));
    L.push('  ' + t('Origem do horário: {source}', { source: c.timeSource }) + (c.rawTime ? ' ' + t('(valor original: {raw})', { raw: c.rawTime }) : ''));
    L.push('  ' + t('Duração: {dur} ({s} s)', { dur: fmtDur(c.durationS), s: c.durationS.toFixed(3) }));
    L.push('  ' + t('Ajuste aplicado: {d} ({source})', { d: fmtDelta(c.deltaS), source: t(c.deltaSource) }));
    if (c.excludedReason) { L.push('  ' + t('NÃO GERADO: {reason}', { reason: c.excludedReason })); continue; }
    const r = c.result;
    if (!r) { L.push('  ' + t('Não gerado.')); continue; }
    const w = r.coverage.window;
    L.push('  ' + t('Janela na atividade: {from} a {to} (fim exclusivo)', { from: fmtInstant(w.start, c.timeZone), to: fmtInstant(w.end, c.timeZone) }));
    const cov = r.coverage.status === 'full' ? t('completa') : r.coverage.status === 'partial' ? t('parcial — dados de {from} a {to} do vídeo', { from: fmtDur(r.coverage.coveredFromS), to: fmtDur(r.coverage.coveredToS) })
      : r.coverage.noneReason === 'nodata' ? t('sem medições no trecho') : t('sem sobreposição');
    L.push('  ' + t('Cobertura: {cov}', { cov }));
    const spans = (list: { fromS: number; toS: number }[]) => list.map((p) => `${fmtDur(p.fromS)}–${fmtDur(p.toS)}`).join(', ');
    if (r.coverage.pausesInside.length) L.push('  ' + t('Pausas no trecho: {list}', { list: spans(r.coverage.pausesInside) }));
    if (r.coverage.gapsInside.length) L.push('  ' + t('Intervalos sem amostras: {list}', { list: spans(r.coverage.gapsInside) }));
    for (const i of r.coverage.indicators.filter((x) => x.missing.length)) L.push('  ' + t('{indicator} sem dados em: {list}', { indicator: t(INDICATOR_LABEL[i.key]), list: spans(i.missing) }));
    if (r.coverage.absent.length) L.push('  ' + t('Sem nenhum dado neste clipe: {list}', { list: r.coverage.absent.map((k) => t(INDICATOR_LABEL[k])).join(', ') }));
    L.push('  ' + t('Indicadores no arquivo: {list}', { list: r.fieldsUsed.map((k) => t(INDICATOR_LABEL[k])).join(', ') || t('nenhum') }));
    const dist = r.distanceMode === 'relativa' ? t('relativa ao trecho (começa em 0; total {m} m)', { m: (r.distanceTotalM ?? 0).toFixed(0) })
      : r.distanceMode === 'omitida' ? t('omitida (queda ou reinício não interpretado)') : t('ausente');
    L.push('  ' + t('Distância: {mode}', { mode: dist }));
    L.push('  ' + t('Tempo ativo no trecho: {t}', { t: r.activeS !== undefined ? fmtDur(r.activeS) : t('não reconstruído') }));
    if (r.omittedFields.length) L.push('  ' + t('Omitidos: {list}', { list: r.omittedFields.map(tx).join(', ') }));
    if (r.ok) {
      L.push('  ' + t('Arquivo: {file} — {n} registros', { file: r.fileName ?? '', n: r.recordCount }));
      if (r.gpx) L.push('  ' + t('Alternativa GPX: {file} — {n} pontos com GPS', { file: r.gpx.fileName, n: r.gpx.pointCount }));
      L.push('  ' + t('Validação interna: aprovada ({list})', { list: r.checks.map((k) => tx(k.label)).join('; ') }));
      L.push('  ' + t('Importação no destino: pendente de confirmação.'));
    } else {
      L.push('  ' + t('NÃO ENTREGUE: {reason}', { reason: r.blockedReason ? tx(r.blockedReason) : '' }));
      for (const k of r.checks.filter((k) => !k.ok)) L.push('    ' + t('Falhou: {label}', { label: tx(k.label) }) + (k.detail ? ' — ' + tx(k.detail) : ''));
    }
  }
  L.push('');
  L.push(t('COMO USAR'));
  d.importSteps.forEach((s, i) => L.push(`  ${i + 1}. ${t(s)}`));
  d.notes.forEach((n) => L.push(`  • ${t(n)}`));
  return L.join('\n');
}
