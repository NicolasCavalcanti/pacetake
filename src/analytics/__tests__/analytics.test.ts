// Estatísticas anônimas e envio do retorno (RF-13, RF-14, RNF-01): só eventos e valores previstos saem.
import { describe, expect, it } from 'vitest';
import { EVENTS, buildBody, canAsk, countBucket, feedbackSendable, osFamily, sanitize, tracking, versionNumber, type EventName } from '..';

const ENV = { hostname: 'getpacetake.com', language: 'pt-BR', screen: '390x844', referrer: '', path: '/app/', title: 'PaceTake' };

/** Dados típicos de um projeto que nunca podem sair do aparelho. */
const PRIVATE = {
  file: 'Zepp20261128114129.fit', clip: 'DJI_20261128114126_0001_D.MP4', name: 'VID_20260912_120737_00_002.insv',
  start: '2026-11-28T11:41:26-03:00', startMs: 1795268486000, lat: -23.55052, lon: -46.633308, sha256: 'a'.repeat(64),
  os: 'Android 16 do Nico', appVersion: 'Insta360 1.80.2 (celular da Maria)', route: [[-23.5, -46.6]], text: 'qualquer coisa digitada',
};

describe('estatísticas anônimas', () => {
  it('cada evento só leva as propriedades previstas, com valores fechados', () => {
    for (const name of Object.keys(EVENTS) as EventName[]) {
      const out = sanitize(name, { ...PRIVATE, v: '0.5.0', lang: 'pt' });
      expect(Object.keys(out).sort(), name).toEqual(['lang', 'v']);
    }
    expect(sanitize('download', { dest: 'mimo', kind: 'fit', v: '0.5.0', lang: 'en', file: PRIVATE.clip })).toEqual({ dest: 'mimo', kind: 'fit', v: '0.5.0', lang: 'en' });
    // valor fora da lista é descartado
    expect(sanitize('download', { dest: 'premiere', kind: 'mp4' })).toEqual({});
    expect(sanitize('clip_diagnosed', { status: 'pronto', camera: 'dji', start: 'camera' })).toEqual({ status: 'pronto', camera: 'dji', start: 'camera' });
    expect(sanitize('clip_diagnosed', { status: 'lendo' })).toEqual({});
    expect(sanitize('export_done', { dest: 'insta360-app', files: '2-3', failed: 'no', partial: 'yes' })).toEqual({ dest: 'insta360-app', files: '2-3', failed: 'no', partial: 'yes' });
  });

  it('o retorno do editor leva só editor, resultado, motivo, versão numérica e tipo de sistema', () => {
    const out = sanitize('editor_feedback', {
      dest: 'insta360-app', answer: 'failed', reason: 'time', os: osFamily(PRIVATE.os), editor_version: versionNumber(PRIVATE.appVersion),
      device: 'mobile', tracked: 'no', v: '0.5.0', lang: 'pt', ...{ file: PRIVATE.file, start: PRIVATE.start },
    });
    expect(out).toEqual({ dest: 'insta360-app', answer: 'failed', reason: 'time', os: 'android', editor_version: '1.80.2', device: 'mobile', tracked: 'no', v: '0.5.0', lang: 'pt' });
    expect(sanitize('editor_feedback', { answer: 'untested' })).toEqual({});
    expect(sanitize('editor_feedback', { editor_version: '1.80.2 (Maria)' })).toEqual({});
  });

  it('o corpo enviado ao Umami não carrega nada do projeto', () => {
    const body = buildBody('6f1c0f7e-1b2a-4c3d-9e8f-0a1b2c3d4e5f', ENV, 'download', sanitize('download', { ...PRIVATE, dest: 'mimo', kind: 'zip', v: '0.5.0', lang: 'pt' }));
    expect(body).toEqual({
      type: 'event',
      payload: { website: '6f1c0f7e-1b2a-4c3d-9e8f-0a1b2c3d4e5f', hostname: 'getpacetake.com', language: 'pt-BR', screen: '390x844', title: 'PaceTake', url: '/app/', referrer: '', name: 'download', data: { dest: 'mimo', kind: 'zip', v: '0.5.0', lang: 'pt' } },
    });
    const text = JSON.stringify(body);
    for (const v of ['Zepp', 'DJI_', 'VID_', '2026-11', '1795268486000', '-23.5', '-46.6', 'aaaa', 'Nico', 'Maria', 'digitada']) expect(text).not.toContain(v);
    // sem nome: visualização de página
    expect(buildBody('x', ENV).payload).not.toHaveProperty('name');
  });

  it('faixas de quantidade, família do sistema e número de versão', () => {
    expect([0, 1, 2, 3, 4, 10].map(countBucket)).toEqual(['0', '1', '2-3', '2-3', '4-10', '4-10']);
    expect(['Android 16', 'iOS 19', 'iPhone', 'Windows 11', 'macOS 15', 'Ubuntu', 'HarmonyOS', ''].map(osFamily)).toEqual(['android', 'ios', 'ios', 'windows', 'macos', 'linux', 'other', 'unknown']);
    expect(versionNumber('versão 1.80.2 do app')).toBe('1.80.2');
    expect(versionNumber('Insta360 1.80.2')).toBe('1.80.2');
    expect(versionNumber('Studio 5')).toBe('5');
    expect(versionNumber('Insta360')).toBe('');
    expect(versionNumber('sem número')).toBe('');
  });

  it('fora do navegador e sem ID configurado, nada é perguntado nem enviado', () => {
    expect(tracking()).toBe(false);
    expect(canAsk()).toBe(false);
    expect(feedbackSendable()).toBe(false);
  });
});
