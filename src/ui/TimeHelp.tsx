import { useState } from 'react';
import insta360Info from '../assets/insta360-informacoes-do-arquivo.jpg';
import { t, tk } from '../i18n';
import { Rich } from '../i18n/Rich';

// Orientação de onde ler a data e o horário do início da gravação.
// DJI: ilustração simplificada. Insta360: captura real do app (Android), recortada e com marcações.

export type HelpBrand = 'dji' | 'insta360';
type Brand = HelpBrand;
const EXAMPLE: Record<Brand, { app: string; file: string; date: string; time: string; shown: string; dur: string; sheet: string; where: string }> = {
  dji: {
    app: 'DJI Mimo', file: 'DJI_20261128114126_0001_D.MP4', date: '28/11/2026', time: '11:41:26', shown: '28/11/2026 · 11:41', dur: '30:21',
    sheet: tk('Vídeo original'), where: tk('Abra o vídeo original no álbum do DJI Mimo e veja as informações do arquivo.'),
  },
  insta360: {
    app: 'Insta360', file: 'VID_20260912_120737_00_002.insv', date: '12/09/2026', time: '12:07:37', shown: '2026-09-12 12:07', dur: '00:23',
    sheet: tk('Informações do arquivo'), where: tk('No app Insta360, abra o vídeo no álbum, toque no ícone de ajustes no topo e em Informações do arquivo.'),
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

const LIME = '#C6F34A';
const RED = '#FF5A5A';

/** Captura real da tela "Informações do arquivo" do app Insta360 (Android), com o caminho e a leitura da hora marcados.
 * Coordenadas no espaço da captura recortada (1220 px de largura). */
export function Insta360InfoShot() {
  const badge = (cx: number, cy: number, n: string) => (
    <g>
      <circle cx={cx} cy={cy} r="30" fill={LIME} stroke="#101820" strokeWidth="3" />
      <text x={cx} y={cy + 14} fontSize="40" fontWeight="800" textAnchor="middle" fill="#101820">{n}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 1220 1440" className="real-shot-svg" role="img"
      aria-label={t('Captura de tela do app Insta360, tela Informações do arquivo. Passo 1: ícone de ajustes no topo. Passo 2: aba Informações do arquivo. A data em Informação Dispositivo, 2026-09-12 12:07, tem só hora e minuto. Passo 3: o nome do arquivo, VID_20260912_120737_00_002.insv, traz a data 12/09/2026 e a hora completa, 12:07:37.')}>
      <image href={insta360Info} x="0" y="0" width="1220" height="1202" preserveAspectRatio="none" />
      <rect x="0" y="1196" width="1220" height="244" fill="#242321" />
      {/* 1: ícone de ajustes */}
      <circle cx="260" cy="67" r="54" fill="none" stroke={LIME} strokeWidth="7" />
      {badge(334, 34, '1')}
      {/* 2: aba Informações do arquivo */}
      <rect x="478" y="338" width="586" height="84" rx="14" fill="none" stroke={LIME} strokeWidth="7" />
      {badge(452, 338, '2')}
      {/* data do dispositivo: sem segundos */}
      <rect x="314" y="722" width="334" height="64" rx="12" fill="none" stroke={RED} strokeWidth="6" />
      <rect x="662" y="719" width="456" height="70" rx="35" fill={RED} />
      <text x="890" y="769" fontSize="44" fontWeight="700" textAnchor="middle" fill="#fff">{t('Só hora e minuto')}</text>
      {/* 3: nome do arquivo, com data e hora completas */}
      <rect x="219" y="1060" width="212" height="74" rx="10" fill="none" stroke={LIME} strokeWidth="5" />
      <rect x="440" y="1060" width="155" height="74" rx="10" fill="rgba(198,243,74,0.18)" stroke={LIME} strokeWidth="7" />
      {badge(66, 1016, '3')}
      <path d="M325 1134 L230 1254 M517 1134 L660 1254" stroke={LIME} strokeWidth="4" fill="none" />
      <text x="230" y="1314" fontSize="56" fontWeight="800" fill="#fff" textAnchor="middle">12/09/2026</text>
      <text x="230" y="1374" fontSize="44" fill="#C9C9C9" textAnchor="middle">{t('data (AAAAMMDD)')}</text>
      <text x="660" y="1314" fontSize="56" fontWeight="800" fill={LIME} textAnchor="middle">12:07:37</text>
      <text x="660" y="1374" fontSize="44" fill="#C9C9C9" textAnchor="middle">{t('hora (HHMMSS)')}</text>
    </svg>
  );
}

/** Onde ver a data e o horário certos: app da câmera, não a galeria do celular. */
export function TimeHelp({ defaultOpen = false, brand: initialBrand = 'insta360' }: { defaultOpen?: boolean; brand?: HelpBrand }) {
  const [brand, setBrand] = useState<Brand>(initialBrand);
  const ex = EXAMPLE[brand];
  return (
    <div className="time-help">
      <p className="small">
        <Rich text={t('**Veja a data e o horário no app da câmera** (DJI Mimo ou Insta360), **não na galeria do celular**. A galeria mostra quando o vídeo foi salvo ou exportado no celular, que pode ser outro dia e outro horário. **Os segundos importam:** o app da câmera pode mostrar só hora e minuto, mas o nome original do arquivo traz a hora completa.')} />
      </p>
      <details open={defaultOpen}>
        <summary>{t('Ver onde encontrar')}</summary>
        <div className="stack-sm" style={{ marginTop: 8 }}>
          <div className="row" style={{ gap: 6 }} role="group" aria-label={t('Exemplo de câmera')}>
            <span className="xs muted">{t('Exemplo:')}</span>
            <button type="button" className="btn small" aria-pressed={brand === 'dji'} onClick={() => setBrand('dji')}>DJI</button>
            <button type="button" className="btn small" aria-pressed={brand === 'insta360'} onClick={() => setBrand('insta360')}>Insta360</button>
          </div>
          <div className="help-shots">
            {brand === 'insta360' ? (
              <figure className="real-shot">
                <Insta360InfoShot />
                <figcaption className="xs">
                  <strong style={{ color: 'var(--success)' }}>{t('Use: app Insta360.')}</strong>
                  <ol className="real-shot-steps">
                    <li>{t('No álbum do app, abra o vídeo original e toque no ícone de ajustes no topo.')}</li>
                    <li><Rich text={t('Abra a aba **Informações do arquivo**.')} /></li>
                    <li><Rich text={t('A data em Informação Dispositivo mostra só hora e minuto (12:07). Use o **Nome do arquivo**: depois de VID_ vêm a data (AAAAMMDD) e a hora (HHMMSS). Aqui, `VID_20260912_120737` = 12/09/2026, **12:07:37**.')} /></li>
                  </ol>
                </figcaption>
              </figure>
            ) : (
              <figure>
                <Phone ok title={t('Álbum')} chip={t('Câmera')} day={ex.date} sheetTitle={t(ex.sheet)}
                  label={t('Ilustração: informações do vídeo original no app {app}; o nome {file} indica início em {date} às {time}', { app: ex.app, file: ex.file, date: ex.date, time: ex.time })}
                  rows={[{ k: t('Gravado em'), v: ex.shown }, { k: t('Nome do arquivo'), v: ex.file, mono: true, mark: true }, { k: t('Duração'), v: ex.dur }]} />
                <figcaption className="xs"><strong style={{ color: 'var(--success)' }}>{t('Use: app da câmera.')}</strong> {t(ex.where)} {t('Copie o nome do arquivo: ele traz a data e a hora com segundos.')}</figcaption>
              </figure>
            )}
            <figure>
              <Phone ok={false} title={t('Galeria')} day={t('Hoje')} sheetTitle={t('Detalhes')}
                label={t('Ilustração: galeria do celular mostrando a data em que o vídeo foi salvo, 03/12/2026 às 18:05')}
                rows={[{ k: t('Data'), v: '03/12/2026 · 18:05', mark: true }, { k: t('Arquivo'), v: '20261203_180512.mp4', mono: true }, { k: t('Tamanho'), v: '412 MB' }]} />
              <figcaption className="xs"><strong style={{ color: 'var(--error)' }}>{t('Não use: galeria do celular.')}</strong> {t('A data costuma ser a de quando o vídeo foi salvo ou exportado, não a da gravação.')}</figcaption>
            </figure>
          </div>
          <p className="xs muted">
            <Rich text={t('O nome do arquivo original traz o início com segundos: `{file}` = {date}, {time}. Cole esse nome no campo Nome original do arquivo e a data e a hora são preenchidas sozinhas.', { file: ex.file, date: ex.date, time: ex.time })} />
          </p>
          <p className="xs muted">
            {brand === 'insta360'
              ? t('Captura de tela do app Insta360 no Android, recortada e com marcações. A galeria ao lado é uma ilustração. Os nomes e a posição dos botões podem mudar conforme a versão do app.')
              : t('Ilustração simplificada, não é captura de tela: nos apps, os nomes e a posição dos botões mudam conforme a versão.')}
          </p>
        </div>
      </details>
    </div>
  );
}
