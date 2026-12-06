/* ============================================================================
   알짜힘 0 로켓 (EXP-112) — 판정 규칙을 모아 둔 순수 함수 모음
   index.html 과 검증 스크립트(verify)가 같은 함수를 쓰도록 따로 두었습니다.
   ※ 힘의 부호: +x = 화면 오른쪽(→), −x = 화면 왼쪽(←). 단위는 N(뉴턴).
   ※ 팔: 왼팔을 뻗으면 +x(오른쪽)로 미는 힘, 오른팔을 뻗으면 −x(왼쪽)로 미는 힘.
     (화면 왼쪽에 있는 손으로 로켓을 오른쪽으로 미는 것과 같은 방향)
   ========================================================================== */

export const MAX_ARM_N = 30;    /* 팔을 완전히 뻗었을 때 한쪽 팔이 내는 힘 */
export const EXT_NEAR = .85;    /* (어깨~손목 거리)/(어깨너비) — 이보다 가까우면 0 N */
export const EXT_FAR = 1.45;    /* 이만큼 뻗으면 최대(30 N) */
export const TOL_N = 5;         /* 힘의 평형 허용 오차 — |알짜힘| ≤ 5 N */
export const HOLD_NEED = 1.8;   /* 평형을 유지해야 하는 시간(초) */
export const GAUGE_N = 36;      /* 아래 알짜힘 게이지의 좌우 끝 값(±36 N) */

/* 로켓이 밀려나는 정도: v += 알짜힘 × acc × dt, v ×= e^(−drag·dt), x += v·dt
   (x 는 위험선까지를 1 로 본 값 — 20 N 로 계속 밀면 약 2.5초에 위험선) */
export const DRIFT = {acc: .03, drag: .9};

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* 어깨~손목 거리를 어깨너비로 나눈 값 → 0(팔을 접음) ~ 1(쭉 뻗음) */
export function armExtension(wristDist, shoulderW) {
  if (!(wristDist > 0) || !(shoulderW > 0)) return 0;
  return clamp((wristDist / shoulderW - EXT_NEAR) / (EXT_FAR - EXT_NEAR), 0, 1);
}
/* 뻗은 정도 → 그 팔이 내는 힘(N) */
export function armForceN(e) { return MAX_ARM_N * clamp(e, 0, 1); }
/* 두 팔의 합력(부호 있는 값): 왼팔 +, 오른팔 − */
export function myForceN(eL, eR) { return armForceN(eL) - armForceN(eR); }
/* 알짜힘 = 외력 + 내 힘 */
export function netForceN(externalN, myN) { return externalN + myN; }
export function isBalanced(netN, tol) { return Math.abs(netN) <= (tol == null ? TOL_N : tol); }

/* 평형 유지 시간 누적: 벗어나면 1.6배로 빠르게 줄어듦 */
export function stepHold(hold, netN, dt, need, tol) {
  if (isBalanced(netN, tol)) return Math.min(need == null ? HOLD_NEED : need, hold + dt);
  return Math.max(0, hold - dt * 1.6);
}

/* 로켓이 밀려나는 움직임 (state = {x, v}) */
export function stepDrift(state, netN, dt, cfg) {
  const c = cfg || DRIFT;
  state.v += netN * c.acc * dt;
  state.v *= Math.exp(-c.drag * dt);
  state.x += state.v * dt;
  return state;
}
/* 위험선(|x| ≥ 1)을 넘었는지 */
export function isOut(x) { return Math.abs(x) >= 1; }

/* ---------------------------------------------------------------------------
   외력 패턴 만들기
   wave: 0/1/2, idx: 그 웨이브 안에서 몇 번째인지
   돌려주는 값: {time(제한 시간), booster, phases:[{at, fe, arrows}]}
   arrows: [{side:'L'|'R', n}] — L 은 왼쪽에서 오른쪽으로 미는 힘(+), R 은 반대(−)
   ------------------------------------------------------------------------- */
const P1 = [14, -18, 22, -25];                          /* 1) 한쪽에서만 */
const P2 = [{L: 30, R: 10}, {L: 14, R: 30}, {L: 30, R: 8}];   /* 2) 양쪽 동시 (순 외력 20·−16·22) */
const P3 = [                                            /* 3) 태양풍 급변 + 부스터 */
  {a: 18, b: -20, at: 2.2},
  {a: -24, b: 14, at: 2.0},
  {a: 20, b: -16, at: 2.0, booster: true}
];
const WAVE_TIME = [7, 6, 5];

function oneSide(fe) {
  return [{side: fe >= 0 ? 'L' : 'R', n: Math.abs(fe)}];
}
function twoSides(L, R) {
  return [{side: 'L', n: L}, {side: 'R', n: R}];
}

export function makePattern(wave, idx) {
  const w = clamp(wave | 0, 0, 2), i = Math.max(0, idx | 0);
  const time = WAVE_TIME[w];
  if (w === 0) {
    const fe = P1[i % P1.length];
    return {wave: w, idx: i, time, booster: false, phases: [{at: 0, fe, arrows: oneSide(fe)}]};
  }
  if (w === 1) {
    const p = P2[i % P2.length], fe = p.L - p.R;
    return {wave: w, idx: i, time, booster: false, phases: [{at: 0, fe, arrows: twoSides(p.L, p.R)}]};
  }
  const p = P3[i % P3.length];
  return {
    wave: w, idx: i, time, booster: !!p.booster,
    phases: [
      {at: 0, fe: p.a, arrows: oneSide(p.a)},
      {at: p.at, fe: p.b, arrows: oneSide(p.b), surge: true}
    ]
  };
}

/* 화면에 보여 줄 힘 문구: '→ 18N' */
export function forceText(n) {
  const r = Math.round(Math.abs(n));
  if (r === 0) return '0N';
  return (n > 0 ? '→ ' : '← ') + r + 'N';
}
