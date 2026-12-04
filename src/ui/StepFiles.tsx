import { useRef, useState } from 'react';
import { MAX_CLIPS, missingWords, type StepCtx } from './project';
import { TimeHelp } from './TimeHelp';
import { DESTINATIONS } from '../core/destinations';
import { SPORT_LABEL } from '../core/fit';
import { fmtDur, fmtInstant, fmtOffset, tzOffsetMinutes, listTimeZones, parseDur, parseInputWall, wallClockToInstant } from '../core/time';
import { NeedsPanel, Notice, Pill, StatusPill } from './common';
import { destinationMismatch } from './model';
import { wallFromOriginalName } from '../core/naming';

interface Props extends StepCtx {
  onFit: (f: File) => void;
  pendingFit: File | null;
  confirmFit: () => void;
  cancelFit: () => void;
  onVideos: (f: File[]) => void;
  onManual: (name: string, startMs: number, tz: string, durationS: number, raw: string) => void;
  onRemove: (id: string) => void;
}

// No Android, extensões desconhecidas do sistema (.fit, .insv) no atributo accept deixam os arquivos
// indisponíveis no seletor. Por isso o FIT não usa filtro e os vídeos têm dois caminhos.
interface PickOption { id: string; label: string; accept?: string; primary?: boolean }

function Drop({ options, multiple, title, hint, onFiles }: { options: PickOption[]; multiple?: boolean; title: string; hint: string; onFiles: (f: File[]) => void }) {
  const [over, setOver] = useState(false);
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  return (
    <div className={`drop ${over ? 'over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }}>
      {options.map((o) => (
        <input key={o.id} ref={(el) => { refs.current[o.id] = el; }} id={o.id} type="file" accept={o.accept} multiple={multiple} tabIndex={-1} aria-hidden="true"
          onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
      ))}
      <strong>{title}</strong>
      <span className="small muted">{hint}</span>
      <div className="row" style={{ justifyContent: 'center', marginTop: 4 }}>
        {options.map((o) => <button key={o.id} type="button" className={`btn ${o.primary ? '' : 'small ghost'}`} onClick={() => refs.current[o.id]?.click()}>{o.label}</button>)}
      </div>
    </div>
  );
}

export function StepFiles(props: Props) {
  const { p, update, statuses, notice, setNotice } = props;
  const act = p.activity;
  const [showManual, setShowManual] = useState(false);
  const [mName, setMName] = useState('');
  const [mStart, setMStart] = useState('');
  const [mTz, setMTz] = useState(p.timeZone);
  const [mDur, setMDur] = useState('');
  const [mErr, setMErr] = useState<string | null>(null);
  const [mOrig, setMOrig] = useState('');
  const zones = listTimeZones();
  const pad = (n: number) => String(n).padStart(2, '0');
  const mOrigParsed = mOrig.trim() ? wallFromOriginalName(mOrig) : undefined;
  const onOrig = (v: string) => {
    setMOrig(v);
    const r = wallFromOriginalName(v);
    if (!r) return;
    const w = r.wall;
    setMStart(`${w.y}-${pad(w.mo)}-${pad(w.d)}T${pad(w.h)}:${pad(w.mi)}:${pad(w.s)}`);
    if (!mName.trim()) setMName(v.trim().replace(/\.[^.]+$/, ''));
  };

  const submitManual = () => {
    const w = parseInputWall(mStart);
    const d = parseDur(mDur);
    if (!mName.trim()) return setMErr('Dê um nome ao clipe.');
    if (!w) return setMErr('Informe data e hora de início (dia, mês, ano, hora, minuto e segundo).');
    if (d === null || d <= 0) return setMErr('Informe uma duração positiva, por exemplo 30:21.');
    setMErr(null);
    props.onManual(mName.trim(), wallClockToInstant(w, mTz), mTz, d, `${mStart} ${mTz}`);
    setMName(''); setMStart(''); setMDur(''); setMOrig(''); setShowManual(false);
  };

  const mPreviewEnd = (() => {
    const w = parseInputWall(mStart); const d = parseDur(mDur);
    if (!w || d === null || d <= 0) return null;
    return fmtInstant(wallClockToInstant(w, mTz) + d * 1000, mTz, true);
  })();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Junte atividade e vídeo.</h1>
          <p className="lead">Escolha seus arquivos e o destino em que vai usar os dados. Nada é enviado: tudo fica neste dispositivo.</p>
        </div>
      </div>

      <section className="stack" id="sec-dest" aria-labelledby="dest-h">
        <h3 id="dest-h">Onde você vai usar os dados?</h3>
        <div className="dest-grid" role="radiogroup" aria-labelledby="dest-h">
          {DESTINATIONS.map((d) => (
            <button key={d.id} className="dest" role="radio" aria-checked={p.destination === d.id}
              onClick={() => update((x) => ({ ...x, destination: d.id }))}>
              <span className="row between"><span className="t">{d.label}</span><Pill tone="neutral">{d.platform}</Pill></span>
              <span className="small muted">{d.summary}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="stack" id="sec-fit" aria-labelledby="fit-h">
          <div className="row between"><h3 id="fit-h"><span className="kind activity">Atividade FIT</span></h3></div>
          {!act && !p.fitLoading && <Drop options={[{ id: 'fit-in', label: 'Selecionar arquivo', primary: true }]} title="Arraste o arquivo .fit da atividade" hint="Um treino de corrida, caminhada ou ciclismo, com uma sessão. Até 10 MiB." onFiles={(f) => f[0] && props.onFit(f[0])} />}
          {p.fitLoading && <Notice tone="info" title="Lendo a atividade…">Conferindo estrutura, sessão e registros.</Notice>}
          {p.fitError && <Notice tone="error" title="Não foi possível usar este arquivo.">{p.fitError.message}{p.fitError.detail && <div className="xs muted">Detalhe: {p.fitError.detail}</div>}</Notice>}
          {act && (
            <div className="file-card activity">
              <span className="kind activity">Atividade FIT</span>
              <span className="name">{act.fileName}</span>
              <span className="small muted num">
                {SPORT_LABEL[act.sport] ?? act.sport} · {fmtDur(act.elapsedS, true)}{act.totalDistanceM ? ` · ${(act.totalDistanceM / 1000).toFixed(2).replace('.', ',')} km` : ''} · {fmtInstant(act.sessionStart, p.timeZone, true)}
              </span>
              <div className="row" style={{ marginTop: 8 }}>
                <label htmlFor="fit-swap" className="btn small">Trocar FIT</label>
                <input id="fit-swap" className="sr-only" type="file" onChange={(e) => { const f = e.target.files?.[0]; if (f) props.onFit(f); e.target.value = ''; }} />
              </div>
            </div>
          )}
          {props.pendingFit && (
            <Notice tone="warn" title="Trocar a atividade?" action={<><button className="btn small" onClick={props.confirmFit}>Trocar e limpar ajustes</button><button className="btn small ghost" onClick={props.cancelFit}>Manter a atual</button></>}>
              Ao usar {props.pendingFit.name}, os ajustes e os arquivos gerados serão descartados. Os horários confirmados dos clipes continuam.
            </Notice>
          )}
        </section>

        <section className="stack" id="sec-vid" aria-labelledby="vid-h">
          <h3 id="vid-h"><span className="kind video">Clipes de vídeo</span></h3>
          <Drop options={[{ id: 'vid-in', label: 'Escolher vídeos', accept: 'video/*', primary: true }, { id: 'vid-any', label: 'Gerenciador de arquivos (INSV, LRV, LRF)' }]} multiple title="Arraste os vídeos originais"
            hint={`MP4 (DJI, Insta360 plano) ou INSV (Insta360 360°). Até ${MAX_CLIPS} gravações. O app lê só os metadados.`} onFiles={props.onVideos} />
          <p className="xs muted" id="android-gallery-tip">
            No Android, a galeria entrega o vídeo com um número no lugar do nome original (por exemplo, 1000263193.mp4), e a data e a hora com segundos que estão no nome se perdem. Prefira o gerenciador de arquivos. Se usar a galeria, cole o nome original do arquivo no Diagnóstico.
          </p>
          <button className="btn small ghost" style={{ justifySelf: 'start' }} onClick={() => setShowManual((v) => !v)} aria-expanded={showManual}>
            {showManual ? 'Fechar cadastro manual' : '+ Cadastrar clipe sem o arquivo'}
          </button>
          {showManual && (
            <div className="card soft stack">
              <TimeHelp defaultOpen brand={p.destination === 'mimo' ? 'dji' : 'insta360'} />
              <label className="field">Nome original do arquivo (opcional, preenche data e hora com segundos)
                <input type="text" value={mOrig} spellCheck={false} autoComplete="off" onChange={(e) => onOrig(e.target.value)} placeholder="Ex.: VID_20261128_123047_00_003.insv" />
                {mOrigParsed && <span className="xs" style={{ color: 'var(--success)', fontWeight: 600 }}>Lido do nome: início preenchido com segundos. Confira o fuso.</span>}
                {mOrig.trim() && !mOrigParsed && <span className="xs" style={{ color: 'var(--warn)', fontWeight: 600 }}>Não reconheci este nome. Ele começa com VID_ (Insta360) ou DJI_ (DJI), seguido da data e da hora.</span>}
              </label>
              <label className="field">Nome do clipe<input type="text" value={mName} onChange={(e) => setMName(e.target.value)} placeholder="Ex.: Trilha_01" /></label>
              <div className="grid-2" style={{ gap: 12 }}>
                <label className="field">Início (data e hora)<input type="datetime-local" step={1} value={mStart} onChange={(e) => setMStart(e.target.value)} /></label>
                <label className="field">Duração<input type="text" inputMode="decimal" value={mDur} onChange={(e) => setMDur(e.target.value)} placeholder="mm:ss ou h:mm:ss" /></label>
              </div>
              <label className="field">Fuso horário do início<select value={mTz} onChange={(e) => setMTz(e.target.value)}>{zones.map((z) => <option key={z}>{z}</option>)}</select></label>
              {mPreviewEnd && <p className="small num">Fim calculado: {mPreviewEnd}</p>}
              {mErr && <Notice tone="error" title={mErr} />}
              <div className="row"><button className="btn" onClick={submitManual}>Adicionar clipe</button></div>
            </div>
          )}
          {notice && <Notice tone="info" title={notice} action={<button className="btn small ghost" onClick={() => setNotice(null)}>Ok</button>} />}
          <div className="clip-list">
            {p.clips.map((c) => (
              <div key={c.id} className="file-card video">
                <div className="row between">
                  <span className="name">{c.name}</span>
                  <button className="btn small ghost" onClick={() => props.onRemove(c.id)} aria-label={`Remover ${c.name}`}>Remover</button>
                </div>
                <span className="small muted num">
                  {c.mode === 'manual' ? 'Cadastro manual' : c.metaStatus === 'reading' ? 'Lendo metadados…' : c.durationS ? fmtDur(c.durationS) : 'Duração não lida'}
                  {c.brand !== 'other' && ` · ${c.brand === 'dji' ? 'DJI' : 'Insta360'}`}
                  {c.ext === 'insv' && ' · 360°'}
                  {c.meta?.videoCodec && ` · ${c.meta.videoCodec.toUpperCase()}`}
                </span>
                {c.files.length > 1 && (
                  <span className="xs muted">Mesma gravação: {c.files.slice(1).map((f) => `${f.name} (${f.roleLabel.toLowerCase()})`).join(', ')}</span>
                )}
                {c.confirmed && <span className="xs muted num">{c.confirmed.fields.date === 'auto' && c.confirmed.fields.time === 'auto' && c.confirmed.fields.tz === 'auto' ? 'Horário detectado nos metadados' : 'Início'}: {fmtInstant(c.confirmed.startMs, c.confirmed.timeZone, true)} ({fmtOffset(tzOffsetMinutes(c.confirmed.timeZone, c.confirmed.startMs))})</span>}
                {c.metaStatus !== 'reading' && (!c.confirmed || !c.durationS) && (
                  <div className="row" style={{ gap: 8 }}>
                    <span className="xs" style={{ color: 'var(--warn)', flex: '1 1 200px' }}>
                      {!c.confirmed && c.pending?.date && c.pending.time ? `Lido do arquivo: ${String(c.pending.date.d).padStart(2, '0')}/${String(c.pending.date.mo).padStart(2, '0')}/${c.pending.date.y} ${[c.pending.time.h, c.pending.time.mi, c.pending.time.s].map((n) => String(n).padStart(2, '0')).join(':')}. ` : ''}
                      {!c.confirmed && c.pending?.review
                        ? 'Pode ser a data da cópia: confira o dia e o horário no app da câmera, no diagnóstico.'
                        : `Falta ${missingWords(c)}: você informa no diagnóstico, a próxima etapa.`}
                      {c.metaStatus === 'failed' && c.meta?.error ? ` (${c.meta.error})` : ''}
                    </span>
                    <button className="btn small" onClick={() => props.runAction({ kind: 'clip', clipId: c.id })}>{!c.confirmed && c.pending?.review ? 'Conferir agora' : 'Informar agora'}</button>
                  </div>
                )}
                <div><StatusPill status={statuses.get(c.id)!} /></div>
                {destinationMismatch(c, p.destination) && <span className="xs" style={{ color: 'var(--warn)' }}>{destinationMismatch(c, p.destination)}</span>}
              </div>
            ))}
          </div>
        </section>
      </div>

      <NeedsPanel needs={props.nextNeeds} attempted={props.attempted} target="Diagnóstico" onAction={props.runAction} />
      <div className="footer-bar" style={{ margin: '0 -24px -24px' }}>
        <span className="small muted">
          {p.clips.length === 0 ? 'Adicione os vídeos para conferir os horários.' : 'Próximo: conferir o início de cada vídeo.'}
        </span>
        <button className="btn primary" onClick={() => props.go(1)}>Ver diagnóstico</button>
      </div>
    </>
  );
}
