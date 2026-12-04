import JSZip from 'jszip';
import type { ReactNode } from 'react';
import { STATUS_LABEL, STATUS_TONE, type Clip, type ClipStatus } from './model';
import type { Need, NeedAction } from './project';
import { t, tx } from '../i18n';

export function Symbol({ size = 28, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size * 108 / 120} viewBox="0 0 120 108" aria-hidden="true" fill={color}>
      <rect x="0" y="20" width="96" height="24" rx="12" />
      <rect x="24" y="64" width="96" height="24" rx="12" />
      <rect x="68" y="0" width="22" height="108" rx="11" />
    </svg>
  );
}

export function AppIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
      <rect width="160" height="160" rx="40" fill="#101820" />
      <g transform="translate(26 31)" fill="#C6F34A">
        <rect x="0" y="20" width="96" height="24" rx="12" />
        <rect x="12" y="64" width="96" height="24" rx="12" />
        <rect x="58" y="0" width="22" height="98" rx="11" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo" aria-label="PaceTake">
      <AppIcon size={36} />
      <span className="word">PaceTake</span>
    </span>
  );
}

/** Link para fora do app, sempre em outra aba (o projeto vive só nesta página e se perde ao sair). */
export function NewTab({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}<span className="sr-only"> {t('(abre em outra aba)')}</span></a>;
}

export function Pill({ tone, children }: { tone: 'info' | 'warn' | 'error' | 'success' | 'neutral'; children: ReactNode }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

export function StatusPill({ status }: { status: ClipStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{t(STATUS_LABEL[status])}</Pill>;
}

export function Notice({ tone, title, children, action }: { tone: 'info' | 'warn' | 'error' | 'success'; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className={`notice ${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <strong>{title}</strong>
      {children && <div className="small">{children}</div>}
      {action && <div className="row" style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

/** Sinais de vídeo editado ou com velocidade alterada, por clipe (RF-05). Sem sinais, nada aparece: isso não prova que é original. */
export function FootageNotice({ clip, onConfirm }: { clip: Clip; onConfirm: () => void }) {
  if (!clip.signals.length) return null;
  const list = <ul className="plain">{clip.signals.map((s) => <li key={s}>{tx(s)}</li>)}</ul>;
  if (clip.footageConfirmed) return <Notice tone="info" title={t('Você confirmou que este é o arquivo original da câmera.')}>{list}</Notice>;
  return (
    <Notice tone="warn" title={t('Confira se este é o arquivo original da câmera.')} action={<button className="btn small" onClick={onConfirm}>{t('É o arquivo original')}</button>}>
      {list}
      {t('Vídeo editado, exportado por outro app, em câmera lenta ou timelapse perde a referência de horário. Se for o caso, volte aos arquivos e troque pelo original.')}
    </Notice>
  );
}

/** Lista do que falta para a próxima etapa. Fica em destaque depois de uma tentativa de avançar. */
export function NeedsPanel({ needs, attempted, target, onAction }: { needs: Need[]; attempted: boolean; target: string; onAction: (a: NeedAction) => void }) {
  if (!needs.length) return null;
  const blocking = needs.some((n) => n.blocking);
  const mixed = blocking && needs.some((n) => !n.blocking);
  const alert = attempted && blocking;
  return (
    <div id="next-needs" tabIndex={-1} className={`needs ${blocking ? 'blocking' : ''} ${alert ? 'attempted' : ''}`} role={alert ? 'alert' : 'status'}>
      <strong>{blocking ? t('Para seguir para {target}, falta:', { target }) : t('Você já pode seguir para {target}. Fica pendente:', { target })}</strong>
      <ul>
        {needs.map((n) => (
          <li key={n.key} className={n.blocking ? 'b' : 's'}>
            <span>
              {/* prioridade em texto, não só na cor, quando a lista mistura os dois tipos (RF-10, RNF-04) */}
              {mixed && <><span className={`need-tag ${n.blocking ? 'b' : 's'}`}>{n.blocking ? t('Resolva para seguir') : t('Não impede seguir')}</span>{' '}</>}
              {n.clip && <strong className="need-clip">{n.clip}: </strong>}
              {n.text}
            </span>
            {n.action && <button type="button" className={`btn small ${n.blocking ? '' : 'ghost'}`} onClick={() => onAction(n.action!.run)}>{n.action.label}</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Axis({ ticks }: { ticks: { pos: number; label: string }[] }) {
  return (
    <div className="axis num" aria-hidden="true">
      {ticks.map((t, i) => <span key={i} style={{ left: `${t.pos * 100}%` }}>{t.label}</span>)}
    </div>
  );
}


interface ClaudeDownloads { save(r: { filename: string; data: Blob }): Promise<{ status: string }> }
type ClaudeHost = { use(name: string): Promise<unknown> };

/** Página aberta como Artifact do Claude: downloads passam pela capacidade "downloads". */
function claudeHost(): ClaudeHost | null {
  const c = (window as unknown as { claude?: ClaudeHost }).claude;
  return c && typeof c.use === 'function' ? c : null;
}
export const inClaudeArtifact = () => claudeHost() !== null;

/** Extensões aceitas pelo Artifact; .fit não está na lista e vai dentro de um .zip. */
const ARTIFACT_EXTS = ['txt', 'json', 'zip', 'csv', 'md'];

/** Salva um arquivo. Retorna uma mensagem quando algo impede ou muda o download. */
/** Copia um texto. Fora de HTTPS a área de transferência moderna não existe; tenta o método antigo. */
export async function copyText(s: string): Promise<boolean> {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(s); return true; } } catch { /* tenta o método antigo */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = s; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

export async function downloadBlob(blob: Blob, name: string): Promise<string | null> {
  const host = claudeHost();
  if (host) {
    let data = blob, filename = name;
    const ext = (name.split('.').pop() ?? '').toLowerCase();
    if (!ARTIFACT_EXTS.includes(ext)) {
      const z = new JSZip(); z.file(name, blob);
      data = await z.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      filename = name + '.zip'; // ex.: clipe.fit.zip, para o .fit e o .gpx do mesmo clipe não terem o mesmo nome
    }
    const dl = (await host.use('downloads')) as ClaudeDownloads | null;
    if (!dl) return t('Este ambiente não permite salvar arquivos. Abra o PaceTake num navegador.');
    try { await dl.save({ filename, data }); return filename !== name ? t('Salvo como {file}: extraia o ZIP para usar o arquivo .{ext}.', { file: filename, ext }) : null; }
    catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'declined') return null;
      if (code === 'host_unavailable') return t('Este app não consegue salvar arquivos. Abra o PaceTake num navegador ou no computador.');
      return t('Não foi possível salvar o arquivo aqui.');
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return null;
}
