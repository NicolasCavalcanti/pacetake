import type { Activity, DestinationId } from './types';
import { INDICATOR_LABEL } from './types';
import type { DeriveResult } from './engine';
import { APP_VERSION, PROFILE_VERSION, destinationById } from './destinations';
import { fmtDelta, fmtDur, fmtInstant, fmtOffset, tzOffsetMinutes } from './time';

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
  L.push('PaceTake — Relatório de preparação de arquivos FIT');
  L.push(`App ${APP_VERSION} · perfil de saída ${PROFILE_VERSION}`);
  L.push(`Destino: ${d.label}`);
  L.push('');
  L.push('Os arquivos FIT gerados são derivados para uso em vídeo. Eles não substituem a atividade original nem devem ser enviados como novo treino.');
  L.push('O FIT e os vídeos originais não foram alterados.');
  L.push('');
  L.push('ATIVIDADE DE ORIGEM');
  L.push(`  Arquivo: ${act.fileName} (${act.size.toLocaleString('pt-BR')} bytes)`);
  L.push(`  SHA-256: ${act.sha256}`);
  L.push(`  Esporte: ${act.sport}${act.subSport ? ' / ' + act.subSport : ''}`);
  L.push(`  Período: ${fmtInstant(act.sessionStart, displayTz, true)} a ${fmtInstant(act.sessionEnd, displayTz, true)} — ${tzLabel(displayTz, act.sessionStart)}`);
  L.push(`  Tempo decorrido: ${fmtDur(act.elapsedS, true)} · Temporizador ativo: ${act.timerS !== undefined ? fmtDur(act.timerS, true) : 'não informado'}`);
  L.push(`  Registros: ${act.records.length}`);
  if (act.omittedRecordFields.length) L.push(`  Campos não incluídos nos derivados: ${act.omittedRecordFields.join(', ')}`);
  L.push('');
  L.push('CONVENÇÃO DE AJUSTE');
  L.push('  Δ = horário da câmera − horário da atividade, no mesmo acontecimento. Δ positivo: câmera adiantada.');
  L.push('  Janela consultada no FIT: [C − Δ, C + D − Δ). Horário no derivado: t + Δ. Ajuste aplicado uma única vez.');
  L.push('');
  for (const c of clips) {
    L.push('—'.repeat(60));
    L.push(`CLIPE: ${c.name}`);
    L.push(`  Arquivos da captura: ${c.files.length ? c.files.join(', ') : '(cadastro manual, sem arquivo)'}`);
    L.push(`  Início confirmado: ${fmtInstant(c.startMs, c.timeZone, true)} — ${tzLabel(c.timeZone, c.startMs)}`);
    L.push(`  Origem do horário: ${c.timeSource}${c.rawTime ? ` (valor original: ${c.rawTime})` : ''}`);
    L.push(`  Duração: ${fmtDur(c.durationS)} (${c.durationS.toFixed(3)} s)`);
    L.push(`  Ajuste aplicado: ${fmtDelta(c.deltaS)} (${c.deltaSource})`);
    if (c.excludedReason) { L.push(`  NÃO GERADO: ${c.excludedReason}`); continue; }
    const r = c.result;
    if (!r) { L.push('  Não gerado.'); continue; }
    const w = r.coverage.window;
    L.push(`  Janela na atividade: ${fmtInstant(w.start, c.timeZone)} a ${fmtInstant(w.end, c.timeZone)} (fim exclusivo)`);
    const cov = r.coverage.status === 'full' ? 'completa' : r.coverage.status === 'partial' ? `parcial — dados de ${fmtDur(r.coverage.coveredFromS)} a ${fmtDur(r.coverage.coveredToS)} do vídeo` : 'sem sobreposição';
    L.push(`  Cobertura: ${cov}`);
    if (r.coverage.pausesInside.length) L.push(`  Pausas no trecho: ${r.coverage.pausesInside.map((p) => `${fmtDur(p.fromS)}–${fmtDur(p.toS)}`).join(', ')}`);
    if (r.coverage.gapsInside.length) L.push(`  Intervalos sem amostras: ${r.coverage.gapsInside.map((p) => `${fmtDur(p.fromS)}–${fmtDur(p.toS)}`).join(', ')}`);
    L.push(`  Indicadores no arquivo: ${r.fieldsUsed.map((k) => INDICATOR_LABEL[k]).join(', ') || 'nenhum'}`);
    L.push(`  Distância: ${r.distanceMode === 'relativa' ? `relativa ao trecho (começa em 0; total ${(r.distanceTotalM ?? 0).toFixed(0)} m)` : r.distanceMode}`);
    L.push(`  Tempo ativo no trecho: ${r.activeS !== undefined ? fmtDur(r.activeS) : 'não reconstruído'}`);
    if (r.omittedFields.length) L.push(`  Omitidos: ${r.omittedFields.join(', ')}`);
    if (r.ok) {
      L.push(`  Arquivo: ${r.fileName} — ${r.recordCount} registros`);
      if (r.gpx) L.push(`  Alternativa GPX: ${r.gpx.fileName} — ${r.gpx.pointCount} pontos com GPS`);
      L.push(`  Validação interna: aprovada (${r.checks.map((k) => k.label).join('; ')})`);
      L.push('  Importação no destino: pendente de confirmação.');
    } else {
      L.push(`  NÃO ENTREGUE: ${r.blockedReason}`);
      for (const k of r.checks.filter((k) => !k.ok)) L.push(`    Falhou: ${k.label}${k.detail ? ' — ' + k.detail : ''}`);
    }
  }
  L.push('');
  L.push('COMO USAR');
  d.importSteps.forEach((s, i) => L.push(`  ${i + 1}. ${s}`));
  d.notes.forEach((n) => L.push(`  • ${n}`));
  return L.join('\n');
}
