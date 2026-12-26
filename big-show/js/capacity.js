/* 곡이 로봇 프로그램에서 차지하는 자리(바이트)를 미리 셈한다.
   MakeCode 가 Work 한 줄을 어떤 기계어로 바꾸는지 보고 만든 식 — 실제 빌드와 맞춰 본 값은 docs/용량.md. */
const arg = t => { const v = Number(t), a = Math.abs(2 * v + 1); if (!Number.isInteger(v)) return 8; return 2 + (2 * v + 1 < 0 ? 2 : 0) + (a > 255 ? 4 : 0) + 2; };
const args = t => t.split(',').reduce((s, x) => s + arg(x.trim()), 0);

export function lineBytes(line) {
  const l = line.replace(/\/\/.*$/, '').trim(); if (!l) return 0;
  let m;
  if ((m = /^Work\((.*)\)$/.exec(l))) return args(m[1]) + 6;
  if ((m = /^basic\.pause\((.*)\)$/.exec(l))) return arg(m[1]) + PAUSE;
  if ((m = /^strip\.showColor\(neopixel\.rgb\(([^)]*)\)(.*)\)$/.exec(l))) return args(m[1]) + COLOR;
  if (/^(strip\.|불빛밝기)/.test(l)) return 24;
  if (/^구간\(/.test(l)) return 14;
  if (/^delay/.test(l)) return 8;
  if (/^for/.test(l)) return 44;
  if (/^(neoStart|matrixStart)/.test(l)) return 40 + 14 * (l.match(/,/g) || []).length;
  if (/^WorkLst/.test(l)) return 200;
  return 6;
}
export const PAUSE = 8, COLOR = 34;
export const songBytes = lines => lines.reduce((s, l) => s + lineBytes(l), 0);

export const FREE = 145000;        // 곡이 쓸 수 있는 자리. 실제 한계는 약 145,600 (예제 6곡이 24,008 넘침, 5곡은 들어감 — 2026-12-25 보정 기능을 넣은 뒤)

