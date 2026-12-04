import { useState } from 'react';

// Orientação de onde ler a data e o horário do início da gravação.
// As telas são ilustrações simplificadas, não capturas dos apps (que mudam de versão para versão).

type Brand = 'dji' | 'insta360';
const EXAMPLE: Record<Brand, { app: string; file: string; date: string; time: string; shown: string; dur: string; sheet: string; where: string }> = {
  dji: {
    app: 'DJI Mimo', file: 'DJI_20261128114126_0001_D.MP4', date: '28/11/2026', time: '11:41:26', shown: '28/11/2026 · 11:41', dur: '30:21',
    sheet: 'Vídeo original', where: 'Abra o vídeo original no álbum do DJI Mimo e veja as informações do arquivo.',
  },
  insta360: {
    app: 'Insta360', file: 'VID_20261128_123047_00_003.insv', date: '28/11/2026', time: '12:30:47', shown: '28/11/2026 · 12:30', dur: '00:23',
    sheet: 'Informações do arquivo', where: 'No app Insta360, abra o vídeo no álbum, toque na engrenagem e em Informações do arquivo.',
  },
};

function Phone({ ok, title, chip, day, sheetTitle, rows, label }: {
  ok: boolean; title: string; chip?: string; day: string; sheetTitle: string;
  rows: { k: string; v: string; mark?: boolean; mono?: boolean }[]; label: string;
}) {
  const tone = ok ? 'var(--success)' : 'var(--error)';
  return (
    <svg viewBox="0 0 180 330" role="img" aria-label={label} className="phone-shot">
      <rect x="1.5" y="1.5" width="177" height="327" rx="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="3" />
      <rect x="10" y="10" width="160" height="310" rx="16" fill="var(--bg)" />
      <rect x="70" y="16" width="40" height="5" rx="2.5" fill="var(--border)" />
      <text x="22" y="46" fontSize="15" fontWeight="800" fill="var(--text)">{title}</text>
      {chip && (
        <g>
          <rect x="110" y="33" width="50" height="18" rx="9" fill="var(--surface-2)" />
          <text x="135" y="46" fontSize="9.5" fontWeight="600" textAnchor="middle" fill="var(--text-2)">{chip}</text>
        </g>
      )}
      <text x="22" y="70" fontSize="10" fontWeight="600" fill="var(--text-2)">{day}</text>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 22 + (i % 3) * 47, y = 78 + Math.floor(i / 3) * 47;
        const sel = i === 0;
        return (
          <g key={i}>
            <rect x={x} y={y} width="42" height="42" rx="6" fill={sel ? 'var(--video-soft)' : 'var(--surface-2)'} stroke={sel ? 'var(--video)' : 'none'} strokeWidth="2.5" />
            {sel && <path d={`M${x + 17} ${y + 14} l11 7 l-11 7 z`} fill="var(--video)" />}
          </g>
        );
      })}
      <rect x="16" y="180" width="148" height="132" rx="12" fill="var(--surface)" stroke="var(--border)" />
      <text x="26" y="200" fontSize="11" fontWeight="700" fill="var(--text)">{sheetTitle}</text>
      {rows.map((r, i) => {
        const y = 222 + i * 36;
        return (
          <g key={r.k}>
            <text x="26" y={y} fontSize="8.5" fill="var(--text-2)">{r.k}</text>
            {r.mark && <rect x="22" y={y + 4} width="136" height="18" rx="4" fill={ok ? 'var(--lime)' : 'var(--error-soft)'} />}
            <text x="26" y={y + 17} fontSize={r.mono ? Math.min(7.6, 128 / (r.v.length * 0.6)) : 11} fontWeight={r.mono ? 500 : 700} fill={r.mark && ok ? '#101820' : 'var(--text)'}
              fontFamily={r.mono ? 'ui-monospace, Menlo, monospace' : undefined}>{r.v}</text>
          </g>
        );
      })}
      <circle cx="160" cy="18" r="15" fill={tone} stroke="var(--surface)" strokeWidth="3" />
      {ok
        ? <path d="M152 18 l5.5 5.5 l10 -11" fill="none" stroke="var(--surface)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M154 12 l12 12 M166 12 l-12 12" fill="none" stroke="var(--surface)" strokeWidth="3.2" strokeLinecap="round" />}
    </svg>
  );
}

/** Onde ver a data e o horário certos: app da câmera, não a galeria do celular. */
export function TimeHelp({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [brand, setBrand] = useState<Brand>('dji');
  const ex = EXAMPLE[brand];
  return (
    <div className="time-help">
      <p className="small">
        <strong>Veja a data e o horário no app da câmera</strong> (DJI Mimo ou Insta360), <strong>não na galeria do celular</strong>.
        {' '}A galeria mostra quando o vídeo foi salvo ou exportado no celular, que pode ser outro dia e outro horário.
        {' '}<strong>Os segundos importam:</strong> o app da câmera pode mostrar só hora e minuto, mas o nome original do arquivo traz a hora completa.
      </p>
      <details open={defaultOpen}>
        <summary>Ver onde encontrar (ilustração)</summary>
        <div className="stack-sm" style={{ marginTop: 8 }}>
          <div className="row" style={{ gap: 6 }} role="group" aria-label="Exemplo de câmera">
            <span className="xs muted">Exemplo:</span>
            <button type="button" className="btn small" aria-pressed={brand === 'dji'} onClick={() => setBrand('dji')}>DJI</button>
            <button type="button" className="btn small" aria-pressed={brand === 'insta360'} onClick={() => setBrand('insta360')}>Insta360</button>
          </div>
          <div className="help-shots">
            <figure>
              <Phone ok title="Álbum" chip="Câmera" day={ex.date} sheetTitle={ex.sheet}
                label={`Ilustração: informações do vídeo original no app ${ex.app}; o nome ${ex.file} indica início em ${ex.date} às ${ex.time}`}
                rows={[{ k: 'Gravado em', v: ex.shown }, { k: 'Nome do arquivo', v: ex.file, mono: true, mark: true }, { k: 'Duração', v: ex.dur }]} />
              <figcaption className="xs"><strong style={{ color: 'var(--success)' }}>Use: app da câmera.</strong> {ex.where} Copie o nome do arquivo: ele traz a data e a hora com segundos.</figcaption>
            </figure>
            <figure>
              <Phone ok={false} title="Galeria" day="Hoje" sheetTitle="Detalhes"
                label="Ilustração: galeria do celular mostrando a data em que o vídeo foi salvo, 03/12/2026 às 18:05"
                rows={[{ k: 'Data', v: '03/12/2026 · 18:05', mark: true }, { k: 'Arquivo', v: '20261203_180512.mp4', mono: true }, { k: 'Tamanho', v: '412 MB' }]} />
              <figcaption className="xs"><strong style={{ color: 'var(--error)' }}>Não use: galeria do celular.</strong> A data costuma ser a de quando o vídeo foi salvo ou exportado, não a da gravação.</figcaption>
            </figure>
          </div>
          <p className="xs muted">
            O nome do arquivo original traz o início com segundos: <span className="num">{ex.file}</span> = {ex.date}, {ex.time}. Cole esse nome no campo Nome original do arquivo e a data e a hora são preenchidas sozinhas.
          </p>
          <p className="xs muted">Ilustração simplificada, não é captura de tela: nos apps, os nomes e a posição dos botões mudam conforme a versão.</p>
        </div>
      </details>
    </div>
  );
}
