// Redução de amostras só para o gráfico (RF-07): os dados completos continuam na geração.

export interface SparkPoint { t: number; v: number; /** começa um novo trecho (lacuna antes dele) */ brk: boolean }

/**
 * Reduz uma série a no máximo dois pontos por coluna (o mínimo e o máximo, na ordem do tempo),
 * preservando lacunas: um espaço maior que `breakMs` entre amostras, ou um valor ausente, abre novo trecho.
 * Não usa spread em arrays longos.
 */
export function decimateMinMax(ts: ArrayLike<number>, vs: ArrayLike<number | undefined>, t0: number, t1: number, buckets: number, breakMs: number): SparkPoint[] {
  const out: SparkPoint[] = [];
  const span = Math.max(1, t1 - t0);
  let cur = -1;
  let lo: { t: number; v: number } | null = null, hi: { t: number; v: number } | null = null;
  let runBrk = true; // o trecho atual começa depois de uma lacuna
  let prevT = -Infinity;
  const flush = () => {
    if (!lo || !hi) return;
    const [a, b] = lo.t <= hi.t ? [lo, hi] : [hi, lo];
    out.push({ t: a.t, v: a.v, brk: runBrk });
    if (b !== a) out.push({ t: b.t, v: b.v, brk: false });
    lo = hi = null;
    runBrk = false;
  };
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i], v = vs[i];
    if (v === undefined || !Number.isFinite(v)) { flush(); runBrk = true; prevT = -Infinity; continue; }
    if (t - prevT > breakMs) { flush(); runBrk = true; }
    prevT = t;
    const b = Math.min(buckets - 1, Math.max(0, Math.floor(((t - t0) / span) * buckets)));
    if (b !== cur) { flush(); cur = b; }
    if (!lo || !hi) { lo = hi = { t, v }; continue; }
    if (v < lo.v) lo = { t, v };
    if (v > hi.v) hi = { t, v };
  }
  flush();
  return out;
}

/** Mínimo e máximo sem spread (RF-07). */
export function minMax(vs: ArrayLike<number | undefined>): { min: number; max: number } | null {
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < vs.length; i++) {
    const v = vs[i];
    if (v === undefined || !Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return min === Infinity ? null : { min, max };
}

/** Caminho SVG da série reduzida, numa caixa W × H. */
export function sparkPath(points: SparkPoint[], t0: number, t1: number, range: { min: number; max: number }, W: number, H: number): string {
  const span = Math.max(1, t1 - t0);
  const r = range.max - range.min || 1;
  let d = '';
  for (const p of points) {
    const x = ((p.t - t0) / span) * W;
    const y = H - 4 - ((p.v - range.min) / r) * (H - 8);
    d += `${p.brk ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}
