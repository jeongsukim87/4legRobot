# 외부 부품
| 이름 | 쓰는 곳 | 라이선스 |
|---|---|---|
| three.js r128 · OrbitControls (© 2010-2021 Three.js Authors) | 3D 화면 (`vendor/studio/three.min.js`, `OrbitControls.js`) | MIT |
| LZMA-JS 2.3.2 (© 2015 Nathan Rugg) | hex 안의 원본 코드 읽기·쓰기 (`vendor/studio/lzma.js`) | MIT |
| @microbit/microbit-connection 1.0.0 | USB 로 넣기 (`vendor/studio/microbit-connection.js`) | MIT (원 저작자 라이선스 확인 필요) |
| Kitronik I2C 16 servo MakeCode 확장 | 로봇 프로그램의 서보 제어 | MIT (원 저작자 라이선스 확인 필요) |
| Microsoft MakeCode · micro:bit 런타임 | hex 만들기, hex 안의 실행 코드 | MIT 계열 (확인 필요) |

유튜브 음악은 YouTube IFrame Player API 로 유튜브 플레이어에서 바로 틉니다. 영상이나 소리를 내려받거나 저장하지 않습니다. 영상의 권리는 올린 사람에게 있습니다.
미리 만든 `firmware/ready/*.hex` 에는 위 MakeCode · micro:bit 런타임이 들어 있습니다.

## 3D 로봇 모양
- `vendor/studio/robot3d_gpl.bin` 은 **Spider robot (quad robot, quadruped) – SG90** (regishsu, 2015, https://www.thingiverse.com/thing:1009659)을 그대로 쓰거나 고쳐 만든 부품(A, C~H, J~M, W)의 모양입니다. 이 파일은 **GNU GPL** 조건을 따릅니다. GPL 버전은 원 게시물에 적혀 있지 않아 확인 중입니다.
- `vendor/studio/robot3d_own.bin` 은 직접 모델링한 부품(B, I)과 서보·보드·네오픽셀 그림입니다 (CC BY-NC-SA 4.0).
- 두 파일은 `tools/bake_robot.py` 가 로봇 스튜디오에서 떠 옵니다. 고칠 수 있는 원본은 스튜디오 저장소의 `parts_gpl.js` · `parts_own.js` 입니다.

나머지 `vendor/studio/` 파일은 로봇 스튜디오(생각대로 메이커, CC BY-NC-SA 4.0)에서 가져왔습니다.
micro:bit 은 Micro:bit Educational Foundation 의 상표입니다.
