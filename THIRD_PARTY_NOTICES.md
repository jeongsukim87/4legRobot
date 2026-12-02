# 외부 부품 · 참고 자료 고지 (Third-party notices)

4Leg Spider Robot Studio 는 아래 외부 자료를 사용하거나 참고했습니다. 각 저작권과 라이선스는 원저작자에게 있습니다.

## 코드에 포함된 라이브러리
| 이름 | 쓰는 곳 | 라이선스 | 비고 |
|---|---|---|---|
| three.js (r13x) · OrbitControls · TransformControls | 3D 화면 (`three.min.js`, `OrbitControls.js`, `TransformControls.js`) | MIT — © 2010-2021 Three.js Authors | 파일 머리말에 표시됨 |
| Rapier 물리엔진 0.12.0 (`@dimforge/rapier3d-compat`) | 물리 모드 (`rapier.js`) | Apache-2.0 | 이 라이선스는 사본에 라이선스 전문을 함께 넣을 것을 요구합니다 |
| LZMA-JS 2.3.2 | hex 안의 원본 코드 읽기·쓰기 (`lzma.js`) | MIT — © 2015 Nathan Rugg | 파일 머리말에 표시됨 |
| @microbit/microbit-connection 1.0.0 | USB로 마이크로비트 연결 (`microbit-connection.js`) | MIT (원 저작자 라이선스 확인 필요) | esm.sh 로 묶은 파일 |
| Kitronik I2C 16 servo MakeCode 확장 | 로봇 프로그램(.hex)의 서보 제어 | MIT (원 저작자 라이선스 확인 필요) | `pxt-kitronik-i2c-16-servo` |
| Microsoft MakeCode · micro:bit 런타임 | .hex 안에 들어가는 실행 코드 | MIT 계열 (확인 필요) | 마이크로비트 재단·Microsoft |

## 참고한 3D 디자인
- **Spider robot (quad robot, quadruped) – SG90**, regishsu, 2015
  https://www.thingiverse.com/thing:1009659 — 라이선스: **GNU GPL** (Thingiverse 표시)
- 3D 프린트 부품 중 **A, C, D, E, F, G, H, J, K, L, M, W 는 위 디자인을 그대로 쓰거나 고쳐서** 만든 것이라 **GNU GPL** 조건을 따릅니다. (코드에서는 `parts_gpl.js`)
- **B, I** 는 직접 모델링했습니다 (CC BY-NC-SA 4.0, 코드에서는 `parts_own.js`). 나사류·배터리는 부품 모양을 따로 만들지 않고 코드로 그린 표시입니다.
- 조종기 3D 모양(`조종기_data.js` 등)은 모두 직접 모델링했습니다 (CC BY-NC-SA 4.0).
- GPL 을 따르는 부품의 도면(수정 가능한 원본 파일)은 **이메일로 문의**해 주세요: salladin0717@naver.com
- GPL 버전(v2/v3)은 원 게시물에 적혀 있지 않아 확인 중입니다.

## 이름 표시
- micro:bit 은 Micro:bit Educational Foundation 의 상표입니다.
- Thingiverse, MakeCode, Kitronik 등은 각 소유자의 상표입니다.
