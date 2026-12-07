# 🔬 SCIENCE MOTION LAB — 과학 모션 실험실

중학교 과학 원리를 **몸을 움직여** 확인하는 모션 게임 모음입니다.
`sound.js` · `far.js` · `tutorial.js` · `game-common.css` 등 공통 엔진은 기존 `pjk5411/motion` 저장소의 것을 그대로 이어받았습니다.

- 배포: <https://pjk5411.github.io/science-motion/>
- 1호 실험: **⚛️ 전자의 밀당** — <https://pjk5411.github.io/science-motion/charge-smash/>
- 2호 실험: **🧊 분자 운동 댄스** — <https://pjk5411.github.io/science-motion/state-dance/>
- 3호 실험: **🪞 인간 거울 레이저** — <https://pjk5411.github.io/science-motion/mirror-laser/>
- 4호 실험: **🚀 알짜힘 0 로켓** — <https://pjk5411.github.io/science-motion/rocket-balance/>
  - 조작(2안 · 줄다리기): **화면 왼쪽 손을 어깨 위로 들수록 ← 힘, 오른쪽 손을 들수록 → 힘** (어깨너비 기준 높이로 0~30 N)
- 5호 실험: **🔍 탐구 대작전!** — <https://pjk5411.github.io/science-motion/inquiry-quest/>
  - 22개정 중1 1단원 대표 게임 · 1~2웨이브는 탐구 5단계 카드 잡기/함정 피하기, 3웨이브는 지속가능 실천 카드 받기·오염 카드 쳐내기
- 6호 실험: **🧬 세포·5계 분류 대작전** — <https://pjk5411.github.io/science-motion/cell-sort/>
  - 22개정 중1 2단원 대표 게임 · **상체를 좌우로 살짝 기울여** 아래 채집 바구니를 왼쪽/오른쪽 구역으로 옮김
  - 1~2웨이브 [9과02-01] **세포 소기관**: 왼쪽 `동물·식물 공통`(핵·세포막·마이토콘드리아) / 오른쪽 `식물 세포만`(엽록체·세포벽)
  - 3웨이브 [9과02-04] **5계 분류**: 4.7초마다 좌/우 라벨이 바뀜 — 원핵↔원생, 균계↔식물계, 동물계↔식물계 (5계 전부)
- 수업 차시 슬라이드 임베드: `.../charge-smash/?embed=1` · `.../state-dance/?embed=1` · `.../mirror-laser/?embed=1` · `.../rocket-balance/?embed=1` · `.../inquiry-quest/?embed=1` · `.../cell-sort/?embed=1`

## 폴더 구조

```
science-motion/
├─ index.html              허브 (1안 · 다크 테크 랩) — 필터 칩 + 실험 카드 + iframe 실행
├─ shared/                 공통 엔진 (motion 저장소에서 이어받음)
│  ├─ game-common.css      색·버튼·패널·HUD·첫 화면 공통 스타일
│  ├─ sound.js             효과음·배경음악·음성 안내 (GS)
│  ├─ far.js               멀리서 보기 (게임 중 글자 크게)
│  ├─ tutorial.js          첫 연습 안내 + 시범 애니메이션
│  ├─ embed.js             허브 iframe 안에서 전체화면 연결
│  └─ feedback.js          의견 보내기 링크
├─ charge-smash/
│  └─ index.html           1호 실험 · 전자의 밀당 (중2 전기와 자기)
└─ state-dance/
   └─ index.html           2호 실험 · 분자 운동 댄스 (중1 물질의 상태 변화)
└─ mirror-laser/
   └─ index.html           3호 실험 · 인간 거울 레이저 (중2 빛과 파동)
└─ rocket-balance/
   ├─ index.html           4호 실험 · 알짜힘 0 로켓 (중1 힘과 운동)
   └─ physics.js           알짜힘·평형 판정 순수 함수 (검증 스크립트가 같이 씁니다)
└─ inquiry-quest/
   └─ index.html           5호 실험 · 탐구 대작전! (중1 과학과 인류의 지속가능한 삶)
└─ cell-sort/
   └─ index.html           6호 실험 · 세포·5계 분류 대작전 (중1 생물의 구성과 다양성)
```

## 실험 추가하는 법

1. `charge-smash/`처럼 `단원이름/index.html` 폴더를 만듭니다. (`shared/`의 스크립트·CSS를 상대경로 `../shared/...`로 불러옵니다)
2. `index.html`의 `GAMES` 배열에 한 줄 추가합니다.

```js
{ dir: 'state-dance', code: 'EXP-104', grade: '중1', field: '화학', unit: '물질의 상태 변화',
  icon: '🧊', sign: '❄', accent: '#34d399',
  title: '분자 운동 댄스', desc: '온도에 맞춰 고체·액체·기체 분자 운동 표현하기',
  tags: ['상태 변화', '분자 운동'] }
```

3. 아직 만들지 않은 실험은 `SOON` 배열에 넣으면 "COMING SOON" 카드로 보입니다.
4. `shared/tutorial.js`의 `KEYS`에 폴더 이름을 추가하면 첫 화면에 **🎓 연습 모드로 시작** 버튼이 생깁니다.

## 공통 규칙

- 첫 화면: 기기 선택(폰·태블릿·노트북·TV) → 시작하기 → 카메라 준비 → 4초 카운트다운 → 실험 → 결과
- 카메라 준비 카드는 **화면 맨 위 얇은 반투명 바**로만 띄워 가운데·아래 카메라 영상이 가려지지 않습니다(1~5호 공통).
- 허브에서 게임을 열면 위쪽 얇은 띠(홈 🏠 + 실험 이름)가 따로 있어, 홈 버튼이 게임 HUD·하단 멈춤 버튼과 겹치지 않습니다.
- 카메라 영상은 기기 안에서만 처리되고 저장·전송하지 않습니다.
- 필수 관절은 **어깨·손목**(상체)만, 하체는 선택 — 교실 책상 앞에서도 인식이 끊기지 않게.
- 세포·5계 분류 대작전은 어깨와 골반의 **좌우 어긋남(상체 기울기)** 을 어깨너비로 나눠 기울기를 재고, 어깨너비의 약 8%만 넘으면 구역이 바뀝니다. 골반이 화면에 안 보이면 어깨 중심의 이동만으로 판정합니다.
- 판정 기준은 각 게임 파일 상단 상수(`charge-smash`, `state-dance`)에 모아 두고 주석으로 기록합니다.
