// Gera arquivos de exemplo para testes manuais/E2E: SAMPLES_DIR=/tmp/samples npx vitest run scripts/make-samples.test.ts
import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { makeActivityFit, makeMp4 } from '../src/core/__tests__/fixtures';

it('gera amostras', () => {
  const dir = process.env.SAMPLES_DIR;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/Zepp20261128114129.fit`, makeActivityFit({ pauseAt: 1500, pauseLen: 5 }));
  // DJI: horário local gravado no creation_time (11:41:26 em São Paulo) → começa 3 s antes do FIT
  const naiveLocal = (h: number, m: number, s: number) => Date.UTC(2026, 10, 28, h, m, s);
  writeFileSync(`${dir}/DJI_20261128114126_0001_D.MP4`, makeMp4({ creationUtcMs: naiveLocal(11, 41, 26), durationS: 1821, codec: 'hvc1', mdatBytes: 4096, moovAtEnd: true }));
  writeFileSync(`${dir}/DJI_20261128114126_0001_D.LRF`, makeMp4({ creationUtcMs: naiveLocal(11, 41, 26), durationS: 1821, codec: 'avc1', mdatBytes: 1024 }));
  // Gravado a 120 qps: sinal de câmera lenta, que pede confirmação só deste clipe (RF-05)
  writeFileSync(`${dir}/DJI_20261128121500_0002_D.MP4`, makeMp4({ creationUtcMs: naiveLocal(12, 15, 0), durationS: 600, codec: 'hvc1', fps: 120, mdatBytes: 4096 }));
  // Insta360: INSV gravado em UTC, duas lentes + prévia
  const utc = (h: number, m: number, s: number) => Date.UTC(2026, 10, 28, h + 3, m, s);
  writeFileSync(`${dir}/VID_20261128_123000_00_003.insv`, makeMp4({ creationUtcMs: utc(12, 30, 0), durationS: 300, codec: 'hvc1', mdatBytes: 4096 }));
  writeFileSync(`${dir}/VID_20261128_123000_10_003.insv`, makeMp4({ creationUtcMs: utc(12, 30, 0), durationS: 300, codec: 'hvc1', mdatBytes: 4096 }));
  // Cópia sem o nome original da câmera (como a galeria salva): a data do arquivo vira sugestão a conferir
  writeFileSync(`${dir}/20261128_120000.mp4`, makeMp4({ creationUtcMs: naiveLocal(12, 0, 0), durationS: 60, codec: 'avc1', mdatBytes: 2048 }));
  // Arquivo sem metadados legíveis: o app pede data, horário e fuso
  writeFileSync(`${dir}/clipe_celular.mp4`, new Uint8Array(2048));
  writeFileSync(`${dir}/LRV_20261128_123000_01_003.lrv`, makeMp4({ creationUtcMs: utc(12, 30, 0), durationS: 300, codec: 'avc1', mdatBytes: 1024 }));
});
