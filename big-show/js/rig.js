/* 로봇 뼈대 계산 — 스튜디오 applyD 와 같은 식을 «몸통 1 + 다리 4 × 마디 3» 묶음으로 한 번에 한다. 화면(3D)과 시험(node)이 같이 쓴다.
   행렬은 가로로 읽는 3×4 숫자 12개: [r00 r01 r02 x · r10 r11 r12 y · r20 r21 r22 z] */
const mul = (a, b) => { const o = new Array(12); for (let r = 0; r < 12; r += 4) for (let c = 0; c < 4; c++) o[r + c] = a[r] * b[c] + a[r + 1] * b[4 + c] + a[r + 2] * b[8 + c] + (c === 3 ? a[r + 3] : 0); return o; };
export const apply = (m, p) => [0, 4, 8].map(r => m[r] * p[0] + m[r + 1] * p[1] + m[r + 2] * p[2] + m[r + 3]);
export const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
/* 점 P 를 지나는 축으로 deg 도 돌리기 */
function turn(P, axis, deg) {
  const n = Math.hypot(...axis), [x, y, z] = axis.map(v => v / n), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), t = 1 - c;
  const R = [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
  return [0, 3, 6].flatMap((r, i) => [R[r], R[r + 1], R[r + 2], P[i] - (R[r] * P[0] + R[r + 1] * P[1] + R[r + 2] * P[2])]);
}
export class Rig {
  /** robot = robot3d.json · M = StudioMotion */
  constructor(robot, M) { this.M = M; this.joints = robot.joints; this.legs = Object.values(M.JAXES); this.corners = Object.entries(robot.corners).map(([k, v]) => { const [link, bar] = k.split(',').map(Number); return { link, bar, p: Float64Array.from(v.flat()) }; }); }
  /** 서보 변화값 12개 → 마디 13개의 자리 */
  links(D) {
    const { simAngle, D_REF } = this.M, out = [ID];
    this.legs.forEach((J, leg) => { let g = null; J.m.forEach((m, j) => { const t = turn(this.joints[leg][j], J.axis[j], simAngle(m, D) - simAngle(m, D_REF)); g = g ? mul(g, t) : t; out.push(g); }); });
    return out;
  }
  /** 가장 낮은 곳의 높이 — 이만큼 내리면 발이 바닥에 닿는다. bars = 달려 있는 네오픽셀 막대 번호들 */
  low(links, bars = []) {
    let z = Infinity;
    for (const { link, bar, p } of this.corners) { if (bar >= 0 && !bars.includes(bar)) continue; const m = links[link]; for (let i = 0; i < p.length; i += 3) { const v = m[8] * p[i] + m[9] * p[i + 1] + m[10] * p[i + 2] + m[11]; if (v < z) z = v; } }
    return z;
  }
}
