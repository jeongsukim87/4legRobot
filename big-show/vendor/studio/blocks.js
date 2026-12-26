/* 로봇 스튜디오의 블록 편집기 그대로 (code_blocks.js + 기대는 조각) — 여기서 고치지 않아요 (tools/sync_studio.py) */
(function(){
const {noBlockCmt,motionInputs,inputLine,inputClose,readMotionInput,hasInputCommands,splitMotionInputs,motionReset,motionFor,parseMotion}=StudioMotion;
const {toast,WorkStorage,preview,stopPreview,myBlocks}=window.BlocksHost, $=id=>document.getElementById(id);
const MACROS={"앉았다 서기": "Work(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 10)\nWork(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 10)", "앉아 벌리기": "Work(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, -45, 9)\nWork(-108, -36, 0, 108, 36, 0, 108, 36, 0, -108, -36, 0, 12)\npause(3000)\nWork(108, 36, 0, -108, -36, 0, -108, -36, 0, 108, 36, 0, 12)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 45, 9)", "서서 벌리기": "Work(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, -45, 9)\nWork(-108, -72, 0, 108, 72, 0, 108, 72, 0, -108, -72, 0, 12)\npause(3000)\nWork(108, 72, 0, -108, -72, 0, -108, -72, 0, 108, 72, 0, 12)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 45, 9)", "앞으로 걷기": "Work(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, -20, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, -45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 20, 80, 0, 0, 0, 0, 4)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)", "뒤로 걷기": "Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, -45, 0, 0, 0, 9)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, -20, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 20, 80, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)", "왼쪽 돌기": "Work(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 90, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, -45, 0, 0, -45, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)", "오른쪽 돌기": "Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, -45, 0, 0, 0, 9)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, -45, 0, 0, 45, 0, 0, 45, 4)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)", "손인사 1": "Work(20, 20, 0, 0, 0, 0, -20, -20, 0, -20, 0, 0, 10)\nWork(0, 0, 0, 0, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\nfor (let index = 0; index < 3; index++) {\nWork(0, 0, 0, 0, 0, 20, 0, 0, 0, 0, 0, 0, 5)\nWork(0, 0, 0, 0, 0, -20, 0, 0, 0, 0, 0, 0, 5)\n}\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(-20, -20, 0, 0, 0, 0, 20, 20, 0, 20, 0, 0, 10)", "손인사 2": "Work(20, 20, 0, 0, 0, 0, -20, -20, 0, -20, 0, 0, 10)\nWork(0, 0, 0, 0, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\nfor (let index = 0; index < 3; index++) {\nWork(0, 0, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 5)\nWork(0, 0, 0, -20, 0, 0, 0, 0, 0, 0, 0, 0, 5)\n}\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(-20, -20, 0, 0, 0, 0, 20, 20, 0, 20, 0, 0, 10)", "일어나 만세": "Work(1, 1, 40, 1, 1, 1, 1, 1, -40, 1, 1, 1, 2)\nWork(1, 1, 1, 1, 1, 1, 1, -50, 1, 1, 50, 1, 2)\nWork(-60, -60, 1, 60, 60, 1, 1, 1, 1, 1, 1, 1, 2)\nWork(1, 1, 30, 1, 1, -30, 1, 1, 1, 1, 1, 1, 2)\nWork(1, 1, 1, 1, 1, 1, 35, 90, 1, -35, -90, 1, 2)\nWork(1, 1, 1, 1, 1, 1, 1, 1, 50, 1, 1, -50, 1)\nWork(-60, 20, 1, 60, -20, 1, -10, 1, 1, 10, 1, -10, 1)\nbasic.pause(500)\nWork(0, 0, -120, 0, 0, 120, 0, 0, 0, 0, 0, 0, 25)\nbasic.pause(2500)\nWork(0, 0, 120, 0, 0, -120, 0, 0, 0, 0, 0, 0, 25)\nWork(1, 1, 1, 1, 1, 1, -40, 1, 1, 40, 1, 1, 1)\nWork(113, 33, -77, -127, -47, 22, 9, -47, -16, -21, 33, 54, 10)", "앞으로 기어가기": "Work(-50, -20, 50, 50, 20, 0, 50, 20, 50, -50, -20, -100, 5)\nfor (let index = 0; index < 6; index++) {\nWork(0, 70, 0, 0, -70, 0, 0, -70, 0, 0, 70, 0, 5)\nWork(0, 0, -100, 0, 0, 100, 0, 0, -100, 0, 0, 100, 10)\nWork(0, -70, 0, 0, 70, 0, 0, 70, 0, 0, -70, 0, 5)\nWork(0, 0, 100, 0, 0, -100, 0, 0, 100, 0, 0, -100, 10)\n}\nWork(50, 20, -50, -50, -20, 0, -50, -20, -50, 50, 20, 100, 10)", "왼쪽으로 이동": "Work(0, 0, -45, 10, 0, 90, 10, 0, 0, 0, 0, -45, 5)\nfor (let index = 0; index < 2; index++) {\nWork(0, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(0, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, -45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 80, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 0, 0, 4)\n}\nWork(0, 0, 45, -10, 0, -90, -10, 0, 0, 0, 0, 45, 1)", "오른쪽으로 이동": "Work(0, 0, 0, 0, 0, 45, 0, 0, 45, 0, 0, -90, 5)\nfor (let index = 0; index < 2; index++) {\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -80, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, -45, 0, 0, 0, 9)\nWork(0, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(0, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 80, 0, 0, 0, 0, 4)\n}\nWork(0, 0, 0, 0, 0, -45, 0, 0, -45, 0, 0, 90, 1)", "장애물 넘어가기": "Work(-70, -60, 0, 70, 60, 0, 70, 60, 0, -70, -60, 0, 10)\nfor (let index = 0; index < 2; index++) {\nWork(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, -20, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, -45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 20, 80, 0, 0, 0, 0, 4)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)\n}\nWork(70, 60, 0, -70, -60, 0, -70, -60, 0, 70, 60, 0, 10)", "높은 곳 잔해물 치우기": "Work(-80, -70, -45, 80, 70, 0, 80, 70, 0, -80, -70, 0, 10)\nWork(0, 0, 0, 60, -130, 90, 0, 0, 0, 0, 0, 0, 9)\nfor (let index = 0; index < 4; index++) {\nWork(0, 0, 0, -40, 0, 0, 0, 0, 0, 0, 0, 0, 5)\nWork(0, 0, 0, 40, 0, 0, 0, 0, 0, 0, 0, 0, 5)\n}\nWork(0, 0, 0, -60, 130, -90, 0, 0, 0, 0, 0, 0, 9)\nWork(80, 70, 45, -80, -70, 0, -80, -70, 0, 80, 70, 0, 10)"};

const SLOTEX={"1": "Work(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, -20, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, -45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 20, 80, 0, 0, 0, 0, 4)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)", "2": "Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, -45, 0, 0, 0, 9)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, -20, -80, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 20, 80, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)", "3": "Work(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, 90, 0, 0, 0, 0, 0, 0, 9)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, -45, 0, 0, -45, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)", "4": "Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\nWork(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)\nWork(0, 0, 0, 0, 0, 45, 0, 0, -45, 0, 0, 0, 9)\nWork(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\nWork(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\nWork(0, 0, 45, 0, 0, -45, 0, 0, 45, 0, 0, 45, 4)\nWork(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)", "A": "Work(0, 0, -45, 10, 0, 90, 10, 0, 0, 0, 0, -45, 3)\nfor (let index = 0; index < 5; index++) {\n    Work(0, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\n    Work(0, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 80, 0, 4)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -80, 0, 4)\n    Work(0, 0, 0, 0, 0, 0, 0, -80, 0, 0, 0, 0, 4)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, -45, 0, 0, 0, 9)\n    Work(0, 0, 0, 0, 0, 0, 0, 80, 0, 0, 0, 0, 4)\n    Work(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\n    Work(0, 0, 0, 0, -80, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\n    Work(0, 0, 0, 0, 80, 0, 0, 0, 0, 0, 0, 0, 4)\n}\nWork(0, 0, 45, -10, 0, -90, -10, 0, 0, 0, 0, 45, 1)", "B": "Work(-70, -60, 0, 70, 60, 0, 70, 60, 0, -70, -60, 0, 10)\nfor (let index = 0; index < 5; index++) {\n    Work(0, 0, 0, -20, -80, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 9)\n    Work(0, 0, 0, 20, 80, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, -45, 9)\n    Work(0, 0, 0, 0, 0, 0, -20, -80, 0, 0, 0, 0, 4)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, -45, 0, 0, 0, 9)\n    Work(0, 0, 0, 0, 0, 0, 20, 80, 0, 0, 0, 0, 4)\n    Work(20, 80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, -45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9)\n    Work(-20, -80, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)\n    Work(0, 0, 0, 0, 0, -45, 0, 0, 45, 0, 0, 0, 9)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 80, 0, 4)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 9)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, -20, -80, 0, 4)\n}\nWork(70, 60, 0, -70, -60, 0, -70, -60, 0, 70, 60, 0, 10)", "C": "Work(-50, -20, 50, 50, 20, 0, 50, 20, 50, -50, -20, -100, 5)\nfor (let index = 0; index < 6; index++) {\n    Work(0, 70, 0, 0, -70, 0, 0, -70, 0, 0, 70, 0, 5)\n    Work(0, 0, -100, 0, 0, 100, 0, 0, -100, 0, 0, 100, 10)\n    Work(0, -70, 0, 0, 70, 0, 0, 70, 0, 0, -70, 0, 5)\n    Work(0, 0, 100, 0, 0, -100, 0, 0, 100, 0, 0, -100, 10)\n}\nWork(50, 20, -50, -50, -20, 0, -50, -20, -50, 50, 20, 100, 10)", "D": "Work(-80, -70, -45, 80, 70, 0, 80, 70, 0, -80, -70, 0, 10)\nWork(0, 0, 0, 60, -130, 90, 0, 0, 0, 0, 0, 0, 9)\nfor (let index = 0; index < 4; index++) {\n    Work(0, 0, 0, -40, 0, 0, 0, 0, 0, 0, 0, 0, 5)\n    Work(0, 0, 0, 40, 0, 0, 0, 0, 0, 0, 0, 0, 5)\n}\nWork(0, 0, 0, -60, 130, -90, 0, 0, 0, 0, 0, 0, 9)\nWork(80, 70, 45, -80, -70, 0, -80, -70, 0, 80, 70, 0, 10)", "E": "복귀()\nWork(-40, -70, 0, 40, 70, 0, 40, 70, 0, -40, -70, 0, 8)\nbasic.pause(1200)\nWork(60, 110, 0, -60, -110, 0, -60, -110, 0, 60, 110, 0, 6)\nbasic.pause(1000)\nWork(-110, 20, 0, 110, -20, 0, 110, -20, 0, -110, 20, 0, 1)\nbasic.pause(2500)\nfor (let index = 0; index < 2; index++) {\n    Work(-70, -40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7)\n    basic.pause(110)\n    Work(70, 40, 0, 70, 40, 0, 0, 0, 0, 0, 0, 0, 7)\n    basic.pause(110)\n    Work(0, 0, 0, -70, -40, 0, 70, 40, 0, 0, 0, 0, 7)\n    basic.pause(110)\n    Work(0, 0, 0, 0, 0, 0, -70, -40, 0, -70, -40, 0, 7)\n    basic.pause(110)\n    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 70, 40, 0, 7)\n    basic.pause(50)\n}\nbasic.pause(100)\nWork(110, -20, 0, -110, 20, 0, -110, 20, 0, 110, -20, 0, 1)\nbasic.pause(700)\nWork(-110, -80, 0, 110, 80, 0, 110, 80, 0, -110, -80, 0, 1)\nbasic.pause(700)\nWork(90, 40, 0, -90, -40, 0, -90, -40, 0, 90, 40, 0, 1)\nbasic.pause(400)\n복귀()", "F": "Work(1, 1, 40, 1, 1, 1, 1, 1, -40, 1, 1, 1, 2)\nWork(1, 1, 1, 1, 1, 1, 1, -50, 1, 1, 50, 1, 2)\nWork(-60, -60, 1, 60, 60, 1, 1, 1, 1, 1, 1, 1, 2)\nWork(1, 1, 30, 1, 1, -30, 1, 1, 1, 1, 1, 1, 2)\nWork(1, 1, 1, 1, 1, 1, 35, 90, 1, -35, -90, 1, 2)\nWork(1, 1, 1, 1, 1, 1, 1, 1, 50, 1, 1, -50, 1)\nWork(-60, 20, 1, 60, -20, 1, -10, 1, 1, 10, 1, -10, 1)\nbasic.pause(500)\nWork(0, 0, -120, 0, 0, 120, 0, 0, 0, 0, 0, 0, 25)\nbasic.pause(2500)\nWork(0, 0, 120, 0, 0, -120, 0, 0, 0, 0, 0, 0, 25)\nWork(1, 1, 1, 1, 1, 1, -40, 1, 1, 40, 1, 1, 1)\nWork(113, 33, -77, -127, -47, 22, 9, -47, -16, -21, 33, 54, 10)", "G": "// G 칸이 비어 있으면 «속도 조절» 이에요. 여기에 코드를 넣어 보내면 속도 조절 대신 이 동작을 해요.\nWork(20, 40, 0, -20, -40, 0, -20, -40, 0, 20, 40, 0, 10)\nWork(-20, -40, 0, 20, 40, 0, 20, 40, 0, -20, -40, 0, 10)", "5": "", "6": "", "7": "", "8": ""};

  const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40) || '코드';

  const MIN_SPEED = 0.25, MAX_SPEED = 3;
  const parseSp = (value, fallback = 1) => { const speed = Number(value); return speed >= MIN_SPEED && speed <= MAX_SPEED ? speed : fallback; };

  const cardCommand=card=>card.code.replace(/\/\/.*$/m,'').trim();
  const duringTrack=card=>NeoPalette.read(cardCommand(card))?.during?'neo':StudioMatrix.read(cardCommand(card))?.during?'matrix':null;

  window.updateInputThreshold=(source,value)=>{
    const rows=source.split('\n');
    const first=rows.findIndex(line=>line.trim());
    if(first<0)return source;
    const line=rows[first];
    const command=readMotionInput(inputLine(line));
    if(command?.type==='handler'){
      const threshold=command.code(value).split('\n')[0];
      rows.splice(first,0,/^[ \t]*/.exec(line)[0]+threshold);
    }else if(command?.type==='threshold'||command?.input==='sound'){
      const comment=line.indexOf('//'), before=comment<0?line:line.slice(0,comment);
      rows[first]=before.replace(/\d+(?=\s*\)\s*;?\s*$)/,String(value))+line.slice(before.length);
    }
    return rows.join('\n');
  };

  const stripSetup = /^\s*(?:(?:let|const|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^)]*\)\s*;?\s*(?:\/\/.*)?$/;
  const workLine = /^(\s*(?:await\s+)?Work\s*\()([^)]*)(\))/;
  const pauseLine = /^(\s*(?:await\s+)?(?:basic\s*\.\s*)?pause\s*\(\s*)(\d+(?:\.\d+)?|\.\d+)(\s*\))/;

  function repeatBody(body, count, keepLoop = false) {
    if (count === 1 && !keepLoop) return body;
    if (count > 1 && /^\s*WorkLst\s*=/m.test(body)) return Array(count).fill(body).join('\n');
    let name = 'r', suffix = 2;
    while (new RegExp('\\b' + name + '\\b').test(body)) name = 'r' + suffix++;
    return 'for (let ' + name + ' = 0; ' + name + ' < ' + count + '; ' + name + '++) {\n'
      + body.split('\n').map(line => line.trim() ? '    ' + line : line).join('\n') + '\n}';
  }

  function rewriteSpeed(row, target) {
    if (row.speed === 1) return row.text;
    const work = row.syntax.match(workLine);
    if (work) {
      const values = work[2].split(',');
      if (values.length < 12 || values.length > 13 || !values.slice(0, 12).every(value => value.trim() && Number.isFinite(Number(value)))) return row.text;
      const raw = values.length === 13 ? values[12].trim() : '10';
      if (!raw || !Number.isFinite(Number(raw))) return row.text;
      const speed = target ?? Math.max(1, Math.round((Math.max(1, Math.floor(Number(raw))) + 1) / row.speed) - 1);
      const close = work[0].length - 1;
      if (values.length === 12) {
        const separator = /^\s/.test(values[1]) ? ', ' : ',';
        return row.text.slice(0, close) + separator + speed + row.text.slice(close);
      }
      const at = close - values[12].length + values[12].indexOf(raw);
      return row.text.slice(0, at) + speed + row.text.slice(at + raw.length);
    }
    const pause = row.syntax.match(pauseLine);
    if (!pause) return row.text;
    const ms = target ?? Math.max(1, Math.round(Number(pause[2]) / row.speed));
    return row.text.slice(0, pause[1].length) + ms + row.text.slice(pause[1].length + pause[2].length);
  }

  function canRepeatLine(line) {
    if (!line || motionReset.test(line)) return true;
    const call = line.match(/^(?:await\s+)?(?:Work|(?:basic\s*\.\s*)?pause|strip\s*\.\s*setBrightness)\s*\(([^()]*)\)\s*;?$/);
    if (call) return call[1].split(',').every(arg => arg.trim() && Number.isFinite(Number(arg)));
    return /^(?:delay\s*=\s*\d+|복귀\s*\(\s*\)|strip\s*\.\s*showColor\s*\(\s*neopixel\s*\.\s*rgb\s*\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)\s*\))\s*;?$/.test(line);
  }

  // 같은 for 줄에서 서로 다른 단계 수가 필요할 때만 해당 반복을 다시 쓴다.
  function renderVariableLoops(rows) {
    const root = { children: [], safe: true };
    const stack = [root];
    function add(node) {
      const parent = stack[stack.length - 1];
      parent.children.push(node);
      parent.varies = parent.varies || node.varies;
      parent.safe = parent.safe && node.safe;
    }
    for (const row of rows) {
      const line = row.syntax.trim();
      const loop = line.match(motionFor);
      if (loop) {
        if (loop[1] !== loop[3] || loop[1] !== loop[6]) return null;
        stack.push({
          opener: row.text, count: Math.max(0, Number(loop[5]) - Number(loop[2]) + (loop[4] === '<=' ? 1 : 0)),
          children: [], safe: !/\/\*|\*\//.test(row.text),
        });
      } else if (line === '}' && stack.length > 1) {
        const closed = stack.pop();
        closed.closer = row.text;
        closed.safe = closed.safe && !/\/\*|\*\//.test(row.text);
        if (closed.varies && !closed.safe) return null;
        add(closed);
      } else {
        row.varies = row.plan.some(value => value !== row.plan[0]);
        row.safe = canRepeatLine(line);
        add(row);
      }
    }
    if (stack.length !== 1) return null;

    function render(nodes) {
      return nodes.map(node => {
        if (!node.children) {
          const value = node.varies ? node.plan[node.next++] : node.plan[0];
          return rewriteSpeed(node, value);
        }
        if (!node.varies) return [node.opener, render(node.children), node.closer].join('\n');
        const chunks = [];
        for (let i = 0; i < node.count; i++) {
          const body = render(node.children);
          const last = chunks[chunks.length - 1];
          if (last && last.body === body) last.count++;
          else chunks.push({ body, count: 1 });
        }
        return chunks.map(chunk => repeatBody(chunk.body, chunk.count)).join('\n');
      }).join('\n');
    }
    return render(root.children);
  }

  function scaleProgram(rows) {
    const source = rows.map(row => row.text).join('\n');
    if (rows.every(row => row.speed === 1)) return source;
    const steps = parseMotion(source, Number(($('pDelay') || {}).value) || 25);
    const syntax = noBlockCmt(source).split('\n');
    rows.forEach((row, i) => { row.syntax = syntax[i].replace(/\/\/.*$/, ''); row.plan = []; row.next = 0; });
    if (steps.cutLine) return rows.map(row => rewriteSpeed(row)).join('\n');

    let previousSpeed = 1, remainingMs = 0;
    for (const step of steps) {
      if (step.t !== 'work' && step.t !== 'pause') continue;
      const row = rows[step.ln];
      if (step.t === 'pause' && !pauseLine.test(row.syntax)) continue;
      if (row.speed !== previousSpeed) remainingMs = 0;
      previousSpeed = row.speed;
      if (row.speed === 1) continue;

      const isWork = step.t === 'work';
      const originalUnits = isWork ? Math.floor(step.sp) + 1 : step.ms;
      const ideal = originalUnits / row.speed;
      const unitMs = isWork ? step.ms / originalUnits : 1;
      const minimum = isWork ? 2 : 1;
      const low = Math.max(minimum, Math.floor(ideal)), high = Math.max(minimum, Math.ceil(ideal));
      // Choose the closest running total, accounting for the duration of this command's unit.
      const units = remainingMs + (ideal - (low + high) / 2) * unitMs >= -1e-9 ? high : low;
      remainingMs += (ideal - units) * unitMs;
      row.plan.push(isWork ? units - 1 : units);
    }

    if (rows.some(row => row.plan.some(value => value !== row.plan[0]))) {
      // Keep unsupported loop bodies intact and use the original one-line rounding there.
      return renderVariableLoops(rows) ?? rows.map(row => rewriteSpeed(row)).join('\n');
    }
    return rows.map(row => rewriteSpeed(row, row.plan[0])).join('\n');
  }

  window.scaleClipText = (source, speed) => scaleProgram(source.split('\n').map(text => ({text,speed})));
  function compile(list, prefix = '', suffix = '', keepSpeed = false) {
    let setup = '';
    const hasSetup = (prefix + '\n' + suffix).split('\n').some(line => stripSetup.test(line));
    const rows = [];
    const add = (text, speed = 1) => text.split('\n').forEach(line => rows.push({ text: line, speed }));
    if (prefix) add(prefix);
    for (const card of list) {
      const body = (card.children ? compile(card.children,'','',keepSpeed) : card.code).split('\n').filter(line => {
        if (!stripSetup.test(line)) return true;
        if (!setup) setup = line.trim();
        return false;
      }).join('\n').replace(/\s+$/, '').replace(/^\s*\n/, '');
      add('// ▼ ' + card.name);
      const speed=card.children || card.n===0 ? 1 : parseSp(card.sp);
      if(card.group==='during'){
        add(card.code);
        if(body)add(body);
        add(NeoPalette.doneCode(duringTrack(card),card.end));
      }else if(card.group==='input'){
        add(card.code);
        if(body)add(body.split('\n').map(line=>line.trim()?'    '+line:line).join('\n'));
        add(card.close);
      }else if (keepSpeed && card.n===1 && speed!==1) {
        add('// @clip-speed '+JSON.stringify([speed,body]));
        add(window.scaleClipText(body,speed));
      } else add(repeatBody(body,card.n,card.group==='repeat'),speed);
      add('// ▲');
    }
    if (setup && !hasSetup) rows.unshift({ text: setup, speed: 1 });
    const placed = scaleProgram(rows);
    return suffix ? placed + '\n' + suffix : placed;
  }

  const motionCategories = {
    이동: ['앞으로 걷기', '뒤로 걷기', '왼쪽 돌기', '오른쪽 돌기', '앞으로 기어가기', '왼쪽으로 이동', '오른쪽으로 이동', '옆으로 비켜가기'],
    자세: ['앉았다 서기', '앉아 벌리기', '기본 자세로 돌아가기'],
    표현: ['손인사 1', '손인사 2'],
    묘기: ['서서 벌리기', '일어나 만세'],
    안무: [],
    미션: ['장애물 넘어가기', '장애물 연속 넘기', '높은 곳 잔해물 치우기', '창작 예시']
  };
  const extraMotions = {'옆으로 비켜가기':SLOTEX.A, '장애물 연속 넘기':SLOTEX.B, '창작 예시':SLOTEX.E};
  const categories=Object.keys(motionCategories);
  const paletteCategories=[...categories,'불빛','표정·LED','쉬기','반복','입력','내 블록','동작 사전'];
  const categoryColors={이동:'#79b7ff', 자세:'#69e2d0', 표현:'#ffa8d9', 묘기:'#ffd174', 안무:'#b9a8ff', '춤 예제':'#b9a8ff', 미션:'#e2e984',
    불빛:'#ff967e', 쉬기:'#c1cadb', 반복:'#87e889', '표정·LED':'#f5a3ff', 입력:'#7fdac7', '내 블록':'#83d6ff', '동작 사전':'#ddbd9a'};
  const categoryIcons={
    이동:'👣', 자세:'🧍', 표현:'👋', 묘기:'🤸', 안무:'🎵', '춤 예제':'🎵', 미션:'🎯',
    불빛:'💡', 쉬기:'⏸️', 반복:'🔁', '표정·LED':'🙂', 입력:'👂', '내 블록':'🧩', '동작 사전':'📚'
  };
  function decorateCategoryButton(button,category){
    colorize(button,category);
    const icon=document.createElement('span');
    icon.className='blockCategoryIcon';
    icon.setAttribute('aria-hidden','true');
    icon.textContent=categoryIcons[category];
    const label=document.createElement('span');      /* 글씨를 따로 감싼다 — 칸이 좁아지면 글씨는 숨기고 아이콘만 크게 */
    label.className='blockCategoryLabel';
    label.append(...[...button.childNodes]);
    button.append(icon,label);
    if(!button.title)button.title=category;
  }
  function colorize(node,category){
    if(!categoryColors[category])return;
    node.dataset.blockCategory=category;
    node.style.setProperty('--category-color',categoryColors[category]);
  }
  const danceGroups = () => (window.MOTION_DICT || []).filter(group => group.no > 0 && group.items.length);
  const danceKey = (group, clip) => group.title + ' · ' + clip.id;
  const danceName = (group, item, index) => group.title + ' · ' + window.motionClipName(item,index);
  window.robotClipLibrary = {
    preview: (code, what) => preview(String(code || ''), what, true),
    stopPreview,
    categories,
    paletteCategories,
    decorateCategoryButton,
    colorize,
    customClips:()=>myBlocks.map(card=>({name:card.name,code:compile([card],'','',true)})),
    categoryOf(name) {
      return categories.find(category => motionCategories[category].includes(name)) ||
        (danceGroups().some(group => group.items.some((clip,index) => name === clean(danceName(group,clip,index)) || name === danceKey(group,clip) || name.startsWith(danceKey(group,clip)+' · '))) ? '안무' : null);
    },
    has(name) { return Boolean(this.categoryOf(name)); },
    isCustom(name){return myBlocks.some(card=>card.name===name);},
    fill(category, parent, makeTile) {
      if (category !== '안무') {
        for (const name of motionCategories[category]) {
          parent.append(makeTile({name, code:name === '기본 자세로 돌아가기' ? '복귀()' : extraMotions[name] ?? MACROS[name]}));
        }
        return;
      }
      const songs = danceGroups();
      const song = document.createElement('select'), clips = document.createElement('div');
      song.className = 'clipSongPicker';
      song.setAttribute('aria-label','안무 곡 선택');
      clips.className = 'clipDanceChoices';
      for (const group of songs) song.add(new Option(group.title, String(group.no)));
      function showClips() {
        clips.replaceChildren();
        const group = songs.find(group => String(group.no) === song.value);
        if (!group) return;
        group.items.forEach((clip,index)=>{
          clips.append(makeTile({name:danceName(group,clip,index),label:window.motionClipName(clip,index),code:window.dictCode?.(clip.code) ?? clip.code}));
        });
      }
      song.onchange = showClips;
      window.__clipNeoRefresh = () => { if (clips.isConnected) showClips(); };      // 네오픽셀을 켜고 끄면 색 줄이 들어갈지도 바뀐다 (리스너는 한 번만 달고, 지금 열린 목록만 다시 그린다)
      if (!window.__clipNeoBound) { window.__clipNeoBound = true; document.getElementById('bNeo')?.addEventListener('click', () => setTimeout(() => window.__clipNeoRefresh?.(), 0)); }
      parent.append(song, clips);
      showClips();
    }
  };
window.robotClipLibrary.paletteCategories=paletteCategories.filter(c=>!window.BlocksHost.hide.includes(c));

(() => {
  'use strict';
  const text = document.getElementById('pText'), sourceBox = text?.closest('.taWrap');
  const panel = document.getElementById('codeBlocks'), modes = document.getElementById('codeEditorModes');
  if (!sourceBox || !panel || !modes) return;
  // 블록 ↔ 자바스크립트 단추: 마이크로비트 MakeCode 처럼 3D 화면 위쪽(맨 윗줄 바로 아래)에 따로 둔다 — 옆 패널 안에 묻혀 눈에 안 띄던 것 (2026-12-18 선생님)
  const main = document.getElementById('main');
  // → 코드 주머니 창 맨 위(제목줄 바로 아래)로 (2026-12-18 선생님: 편집기와 같은 자리에서 바로 바꾸게)
  const row = document.createElement('div'); row.id = 'codeModeRow'; row.append(modes);
  const dock = () => { const box = document.getElementById('pouchBox'), bar = box?.querySelector(':scope > .pcBar'); if (!bar) return false; if (row.parentElement !== box || row.previousElementSibling !== bar) bar.after(row); return true; };
  if (!dock()) { const pb = document.getElementById('pouchBox') || main || document.body; new MutationObserver((_, ob) => { if (dock()) ob.disconnect(); }).observe(pb, { childList: true, subtree: true }); }

  const waitStyles = document.createElement('style');
  waitStyles.textContent = '#codeBlocks .clipWaitPresets{display:none;gap:3px}'
    + '#codeBlocks .codeBlock.is-open>.codeBlockRow.hasPre{flex-wrap:wrap}'
    + '#codeBlocks .codeBlock.is-open>.codeBlockRow>.clipWaitPresets{display:inline-flex}'
    + '#codeBlocks .clipWaitPresets button{padding:1px 5px;font-size:12px;white-space:nowrap}'
    + '#codeBlocks .clipWaitPresets button[aria-pressed="true"]{background:#24518a;color:#fff;border-color:var(--acc)}';
  document.head.append(waitStyles);

  const number = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;
  const lines = source => source.match(/[^\n]*\n|[^\n]+$/g) || [];
  const trail = '[ \\t]*;?[ \\t]*(?://[^\\n]*)?(?:\\n|$)';
  const call = (start, end = '') => new RegExp('^([ \\t]*' + start + '[ \\t]*)([^()\\n]*?)(' + end + trail + ')$');
  const syntax = {
    work: call('(?:await[ \\t]+)?Work[ \\t]*\\(', '\\)'),
    pause: call('(?:await[ \\t]+)?(?:basic\\.)?pause[ \\t]*\\(', '\\)'),
    light: call('strip\\.showColor[ \\t]*\\([ \\t]*neopixel\\.rgb[ \\t]*\\(', '\\)[ \\t]*\\)'),
    bright: call('strip\\.setBrightness[ \\t]*\\(', '\\)'),
  };
  const loopSyntax = /^([ \t]*for\s*\(\s*(?:(?:let|var|const)\s+)?(\w+)\s*=\s*(\d+)\s*;\s*\2\s*(<=|<)\s*)(\d+)(\s*;\s*\2\s*(?:\+\+|\+=\s*1)\s*\)\s*\{[ \t]*(?:\/\/[^\n]*)?(?:\n|$))$/;
  const endLoop = /^[ \t]*}[ \t]*(?:\/\/[^\n]*)?(?:\n|$)$/;
  const home = /^[ \t]*(?:await[ \t]+)?복귀\s*\(\s*\)[ \t]*;?[ \t]*(?:\/\/[^\n]*)?(?:\n|$)$/;
  const stripInitializer = /^\s*(?:(?:let|const|var)\s+)?strip\s*=\s*neopixel\.create\s*\([^()\n]+\)\s*;?\s*(?:\/\/[^\n]*)?$/;
  const isLightSetup = node => node.kind === 'text' && stripInitializer.test(node.raw.trim());
  const kinds = { matrix:'표정·LED', neoanim:'불빛', work: '동작', pause: '쉬기', light: '불빛', bright: '밝기', home: '기본 자세 담기', repeat: '반복' };
  const emptyRepeat = 'for (let i = 0; i < 1; i++) {\n}';
  function readCall(line, input) {
    const command=line.replace(/\/\/.*$/m,'').trim();
    if(input?.type==='wait'&&!Number.isNaN(input.thr))return {kind:'inputWait',raw:line,input};
    const done=NeoPalette.readDone(command);
    if(done)return {kind:"duringDone",raw:line,track:done[1],end:done[3]};
    const matrix=StudioMatrix.read(command);
    if(matrix)return {kind:'matrix',raw:line,matrix};
    const neoanim=NeoPalette.read(command);
    if(neoanim)return {kind:'neoanim',raw:line,neoanim};
    const light=NeoPalette.command(command);
    if(light){
      if(light.mask || /^neo\.off/.test(command))return {kind:'text',raw:line};
      const m=line.match(/^(\s*neo\.\w+\s*\()([^)]*)(\)[\s\S]*)$/);
      if(m){
        const args=m[2].split(','),tail=light.target?','+args.pop():'';
        return {kind:light.t==='led'?'light':'bright',raw:line,args,prefix:m[1],suffix:tail+m[3],pin:light.target?NeoPalette.pins[Math.log2(light.target)]:0};
      }
    }
    for (const [kind, pattern] of Object.entries(syntax)) {
      const match = line.match(pattern);
      if (!match) continue;
      const args = match[2].split(',');
      if (!args.every(arg => number.test(arg.trim()) && Number.isFinite(Number(arg)))) continue;
      const argsOK = kind === 'work' ? args.length === 12 || args.length === 13
        : kind === 'pause' ? args.length === 1 && /^[0-9.]+$/.test(args[0].trim())
        : kind === 'bright' ? args.length === 1 && /^\d+$/.test(args[0].trim()) && Number(args[0]) <= 255
        : args.length === 3 && args.every(arg => /^\d+$/.test(arg.trim()) && Number(arg) <= 255);
      if (argsOK) return { kind, raw: line, args, prefix: match[1], suffix: match[3] };
    }
    return home.test(line) ? { kind: 'home', raw: line } : null;
  }
  function decode(source) {
    const sourceLines = lines(source), masked = lines(noBlockCmt(source));
    const stack = [{ children: [] }];
    let opaqueDepth = 0;
    for (const [i, line] of sourceLines.entries()) {
      const parent = stack.at(-1);
      // Keep comments, unsupported syntax and unfinished constructs as exact source.
      if (line !== masked[i]) {
        parent.children.push({ kind: 'text', raw: line });
        continue;
      }
      const loop = line.match(loopSyntax);
      const command = inputLine(line.trimEnd());
      const parsedInput = readMotionInput(command);
      const previous = parent.children.at(-1);
      const threshold = parsedInput?.type==='handler' && parsedInput.input==='sound' &&
        previous?.kind==='text' && previous.raw===sourceLines[i-1] &&
        readMotionInput(inputLine(previous.raw.trimEnd()));
      const handler = parsedInput?.type==='handler' &&
        !(threshold?.type==='threshold' && Number.isNaN(threshold.thr));
      const uncommented = line.replace(/(["'`])(?:\\.|(?!\1).)*\1|\/\/[^\n]*/g, '');
      const opens = (uncommented.match(/\{/g) || []).length, closes = (uncommented.match(/\}/g) || []).length;
      if (opaqueDepth > 0 || (opens > closes && ((!loop && !handler) || stack.length > 24))) {
        opaqueDepth = Math.max(0, opaqueDepth + opens - closes);
        parent.children.push({ kind: 'text', raw: line });
      } else if (loop && stack.length <= 24) {
        const node = { kind: 'repeat', raw: line, loop, start: Number(loop[3]), end: Number(loop[5]), children: [] };
        stack.push(node);
      } else if (handler && stack.length <= 24) {
        const hasThreshold=threshold?.type==='threshold';
        const raw=(hasThreshold?parent.children.pop().raw:'')+line;
        const input=hasThreshold?{...parsedInput,thr:threshold.thr}:parsedInput;
        stack.push({kind:'inputHandler',raw,input,children:[]});
      } else if (stack.length > 1 && (parent.kind==='inputHandler' ? inputClose.test(command) : endLoop.test(line))) {
        parent.close = line;
        stack.pop();
        stack.at(-1).children.push(parent);
      } else {
        parent.children.push(readCall(line, parsedInput) || { kind: 'text', raw: line });
      }
    }
    while (stack.length > 1) {
      const unclosed = stack.pop();
      stack.at(-1).children.push({ kind: 'text', raw: unclosed.raw + encode(unclosed.children) });
    }
    function group(nodes) {
      const root = [], parents = [root];
      for (const node of nodes) {
        const open = node.kind === 'text' && node.raw.match(/^[ \t]*\/\/ ▼ ([^\r\n]+)(?:\r?\n|$)$/);
        const close = node.kind === 'text' && /^[ \t]*\/\/ ▲[ \t]*(?:\r?\n|$)$/.test(node.raw);
        if (open) {
          const packet = {kind:'bundle', name:open[1], raw:node.raw, close:'', children:[]};
          parents.at(-1).push(packet);
          parents.push(packet.children);
        } else if (close && parents.length > 1) {
          parents.pop();
          parents.at(-1).at(-1).close = node.raw;
        } else {
          if (node.children) node.children = group(node.children);
          const list = parents.at(-1), previous = list.at(-1);
          const metadata = node.kind === 'text' && /^[ \t]*\/\/ @clip-speed (.+?)[ \t]*(?:\n|$)$/.exec(node.raw);
          const bundle = parents.length > 1 && parents.at(-2).at(-1);
          if(metadata && bundle && !list.length){
            try{
              const [speed,base] = JSON.parse(metadata[1]);
              if(typeof base==='string' && Number.isFinite(speed) && speed>=.25 && speed<=3){
                bundle.speed={value:speed,base};
                bundle.raw+=node.raw;
                continue;
              }
            }catch(_){}
          }

          if (node.kind === 'text' && previous?.kind === 'text' && !isLightSetup(node) && !isLightSetup(previous)) previous.raw += node.raw;
          else list.push(node);
        }
      }
      // Older card exports have a heading without an end marker. Treat each such
      // heading as a new card so consecutive older exports stay independently editable.
      function closeLegacy(list) {
        for (let i = 0; i < list.length; i++) {
          const packet = list[i];
          if (packet.kind !== 'bundle' || packet.close) continue;
          const firstNext = packet.children.findIndex(child => child.kind === 'bundle');
          if (firstNext >= 0) {
            const next = packet.children.splice(firstNext);
            list.splice(i + 1, 0, ...next);
          }
        }
      }
      closeLegacy(root);
      return root;
    }
    function groupDuring(children){
      const root={children:[]}, scopes=[root];
      for(const node of children){
        if(node.children)node.children=groupDuring(node.children);
        const parent=scopes.at(-1);
        if(node.neoanim?.during||node.matrix?.during){
          scopes.push({...node,kind:'during',track:node.neoanim?'neo':'matrix',children:[]});
        }else if(node.kind==='duringDone'&&parent.track===node.track&&margin(parent.raw)===margin(node.raw)){
          parent.end=node.end;
          parent.close=node.raw;
          scopes.pop();
          scopes.at(-1).children.push(parent);
        }else parent.children.push(node.kind==="duringDone"?{kind:"text",raw:node.raw}:node);
      }
      while(scopes.length>1){
        const unclosed=scopes.pop();
        scopes.at(-1).children.push({kind:'text',raw:unclosed.raw},...unclosed.children);
      }
      return root.children;
    }
    const result = groupDuring(group(stack[0].children));
    // 이전 안내가 저장한 예시만 묶는다. 학생이 수정한 줄과 원문은 보존한다.
    const oldHint = '// 예시: 앉았다 서기 — 숫자 하나를 바꿔서 다시 실행해 봐요';
    if (result[0]?.raw.trim() === oldHint && typeof MACROS !== 'undefined') {
      const original = MACROS['앉았다 서기']?.trim();
      const count = original?.split('\n').length;
      if (count && result.slice(1, count + 1).map(n => n.raw).join('').trim() === original) {
        const [hint,...children] = result.splice(0, count + 1);
        result.unshift({kind:'bundle', name:'앉았다 서기', raw:hint.raw, children, close:''});
      }
    }
    return result;
  }
  function encode(nodes, onSpan, startLine = 0) {
    let out = '', line = startLine;
    function append(source) {
      out += source;
      if (onSpan) line += (source.match(/\n/g) || []).length;
    }
    for (const node of nodes) {
      if (out && !out.endsWith('\n')) append('\n');
      const first = line;
      append(node.raw);
      if (node.children) {
        const inner = encode(node.children, onSpan, line);
        append(inner + (inner && node.close && !inner.endsWith('\n') ? '\n' : '') + node.close);
      }
      if (onSpan) onSpan(node, first, line - Number(out.endsWith('\n')));
    }
    return out;
  }
  const groupedSongs=new WeakMap();
  window.groupSongExample=song=>{
    if(groupedSongs.has(song))return groupedSongs.get(song);
    const source=song.t, nodes=decode(source), ranges=[];
    const top=new Set(nodes), byFirst=new Map(), delay=Number(source.match(/delay\s*(\d+)\s*ms/)?.[1]||25);
    const workKey=step=>step.t==='home'?'H':step.t==='work'&&step.d.some(Boolean)?step.d.join(','):null;
    const steps=parseMotion(source,delay);
    encode(nodes,(node,first,last)=>{if(top.has(node))ranges.push({node,first,last,steps:[],keys:[]});});
    const byLine=[];
    for(const range of ranges)for(let line=range.first;line<=range.last;line++)byLine[line]=range;
    for(const step of steps){
      const range=byLine[step.ln];
      if(!range)continue;
      range.steps.push(step);
      const key=workKey(step);
      if(key)range.keys.push(key);
    }
    const songNo=Number(song.n.match(/^\d+/)?.[0]);
    const matches=(window.MOTION_DICT||[]).flatMap(group=>group.items.flatMap((item,index)=>{
      if(!item.name&&group.no!==songNo)return [];
      return [{name:window.motionClipName(item,index),code:item.code}];
    }));
    for(const [name,code] of Object.entries(MACROS))matches.push({name,code});
    for(const {name,code} of matches){
      const keys=parseMotion(code,delay).map(workKey).filter(Boolean);
      if(keys.length<2)continue;
      const options=byFirst.get(keys[0])||[];
      options.push({name,keys});
      byFirst.set(keys[0],options);
    }
    for(const options of byFirst.values())options.sort((a,b)=>
      b.keys.length-a.keys.length||Number(/^구간 /.test(a.name))-Number(/^구간 /.test(b.name)));
    function matchAt(start){
      for(const match of byFirst.get(ranges[start].keys[0])||[]){
        let offset=0;
        for(let end=start;end<ranges.length;end++){
          const {keys}=ranges[end];
          if(!keys.every((key,index)=>key===match.keys[offset+index]))break;
          offset+=keys.length;
          if(offset===match.keys.length)return {name:match.name,end:end+1};
        }
      }
      return null;
    }
    const firstMove=ranges.findIndex(range=>range.keys.length);
    if(firstMove<0)return source;
    let first=0;
    for(let i=0;i<firstMove;i++)if(isLightSetup(ranges[i].node))first=i+1;
    const grouped=nodes.slice(0,first);
    let pending=[], balance=Array(12).fill(0), moved=false, motionNumber=0;
    const flush=name=>{
      if(!pending.length)return;
      grouped.push(namedBundle(name||'동작 '+(++motionNumber),pending,''));
      pending=[];balance.fill(0);moved=false;
    };
    for(let i=first;i<ranges.length;){
      const range=ranges[i], match=range.keys.length?matchAt(i):null;
      if(match){
        if(moved)flush();
        pending.push(...nodes.slice(i,match.end));
        flush(match.name);
        i=match.end;
        continue;
      }
      pending.push(range.node);
      for(const step of range.steps){
        if(step.t==='home'){balance.fill(0);moved=true;}
        else if(step.t==='work'&&step.d.some(Boolean)){
          step.d.forEach((value,motor)=>{balance[motor]+=value;});
          moved=true;
        }
      }
      if(moved&&balance.every(angle=>Math.abs(angle)<0.05))flush();
      i++;
    }
    if(moved)flush();
    else if(pending.length){
      const last=grouped.at(-1);
      if(last?.kind==='bundle')last.children.push(...pending);
      else grouped.push(...pending);
    }
    const output=encode(grouped);
    groupedSongs.set(song,output);
    return output;
  };
  const area = document.getElementById('codeBlockList');
  const announce = document.getElementById('codeBlockStatus');
  let view = 'blocks', nodes = [], applying = false, draft = null, textHistory = false;
  const undo = [], redo = [], expandedBundles = new WeakSet(), collapsedRepeats = new WeakSet();
  const blockPositions = new WeakMap(), clipSlots = new WeakMap();
  let picker = null, keyboardMove = null;
  let activeNode = null, activeBlock = null, openNode = null;      // openNode: 두 번 눌러 세부 내용을 펼친 블록
  document.addEventListener('pointerdown', event => {      // 빈 바탕을 누르면 열어 둔 블록이 닫힌다
    if (!activeBlock || !event.target.closest?.('#codeBlocks') || event.target.closest('.codeBlock,#pouchOptions,button,input,select')) return;
    activeBlock.querySelector(':scope > .codeBlockRow > .codeBlockFace')?.setAttribute('aria-expanded', 'false');
    activeBlock.classList.remove('is-active', 'is-open');
    openNode = null;
    selectBlock(null, null);
  }, true);
  // 블록을 눌러도 편집 모드와 미션은 유지한다. 줄 번호는 실행 강조와 같은 인코더에서 얻는다.
  let linkedBlock;
  function linkBlock(node, block) {
    panel.querySelector('.linkedCode')?.remove();
    linkedBlock = null;
    if (!node || !block) return;
    let range;
    encode(nodes, (item,first,last) => { if(item===node) range={first,last}; });
    if(!range)return;
    const rows=text.value.split('\n');
    let {first,last}=range;
    const meta=line=>/^\s*(?:\/\/\s*(?:[▼▲]|@clip-speed)|$)/.test(line);
    while(first<last && meta(rows[first]))first++;
    while(last>first && meta(rows[last]))last--;
    linkedBlock={source:text.value,first,last};
    const pre=element('pre','','linkedCode');
    pre.setAttribute('aria-label','선택한 블록의 자바스크립트');
    pre.tabIndex=0;
    for(let i=first;i<=last;i++){
      if(!meta(rows[i]) || first===last)pre.append(element('mark',(i+1)+'  '+rows[i]));
    }
    block.querySelector(':scope > .codeBlockRow').after(pre);
  }
  function selectBlock(node, block) {
    if (activeBlock && activeBlock !== block) {
      activeBlock.classList.remove('is-active', 'is-open');
      if (openNode !== node) openNode = null;
      activeBlock.querySelector(':scope > .codeBlockRow > .codeBlockFace')?.setAttribute('aria-expanded','false');
    }
    activeNode = node;
    activeBlock = block;
    linkBlock(node,block);
    if (block) {
      block.classList.add('is-active');
      block.querySelector(':scope > .codeBlockRow > .codeBlockFace')?.setAttribute('aria-expanded','true');
    }
  }
  try { if (WorkStorage.getItem('robot_code_editor') === 'text') view = 'text'; } catch (_) {}
  const supportsBlocks=()=>['code','lab','show'].includes(document.body.dataset.mode);
  const visible=()=>supportsBlocks()&&view==='blocks'&&!text.readOnly;
  let editedScope;
  function syncEditorScope(){
    const mode=document.body.dataset.mode, key=mode==='show'?'show:'+text.dataset.studioClip:mode==='lab'?'code':mode;
    if(editedScope===key)return;
    editedScope=key;
    draft=null;
    textHistory=false;
    undo.length=redo.length=0;
  }
  const element = (tag, label, className) => {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  };
  function button(label, action, ariaLabel = label) {
    const b = element('button', label);
    b.type = 'button'; b.setAttribute('aria-label', ariaLabel);
    b.onclick = action;
    return b;
  }
  function store(next, keepHistory = true, undoFocus = null) {
    if (text.value === next) return;
    if (keepHistory) {
      undo.push({source:text.value, focus:undoFocus, at:window.nextClipHistoryStep()});
      if (undo.length > 30) undo.shift();
      redo.length=0;
      window.pouchHistory.clearRedo();
    }
    draft = next;
    applying = true;
    try {
      text.value = next;
      text.dispatchEvent(new Event('input', { bubbles: true }));
      window.__flushDraft?.();
    } finally { applying = false; }
  }
  function changed(message, target, undoFocus) {
    store(encode(nodes), true, undoFocus);
    if(linkedBlock)linkBlock(activeNode,activeBlock);
    if (message) announce.textContent = message;
    if (target) { render(); area.querySelector('[data-block-focus="' + target + '"]')?.focus(); }
  }
  function field(label, value, limits, edit, defaultValue) {
    const wrap = element('label', label, 'codeBlockField');
    const input = element('input');
    input.type = 'number'; input.value = value === defaultValue ? '' : value;
    for (const [key, val] of Object.entries(limits)) input[key] = val;
    let lastValue = input.value;
    input.onchange = () => {
      const useDefault = defaultValue !== undefined && input.value === '' && !input.validity.badInput;
      if (!useDefault && (!input.value.trim() || !input.checkValidity() || !Number.isFinite(input.valueAsNumber))) {
        announce.textContent = label + '에 입력할 수 있는 숫자를 써 주세요.';
        input.value = lastValue;
        return;
      }
      lastValue = input.value;
      edit(useDefault ? String(defaultValue) : lastValue);
    };
    wrap.append(input);
    return wrap;
  }
  function modifyArg(node, i, val) {
    if (i === node.args.length) node.args.push(' ' + val);
    else node.args[i] = node.args[i].replace(numberToken, val);
    node.raw = node.prefix + node.args.join(',') + node.suffix;
    changed();
  }
  const numberToken = /[+-]?(?:\d+(?:\.\d+)?|\.\d+)/;

  const repeatCount = node => Math.max(0, node.end - node.start + (node.loop[4] === '<=' ? 1 : 0));
  const repeatOf = node => node.kind === 'repeat' ? node :
    node.kind === 'bundle' && node.children.length === 1 && node.children[0].kind === 'repeat' ? node.children[0] : null;
  const duringOf = node => node.kind === "during" ? node :
    node.kind === "bundle" && node.children.length === 1 && node.children[0].kind === "during" ? node.children[0] : null;
  const handlerOf = node => node.kind==='inputHandler' ? node :
    node.kind==='bundle' && node.children.length===1 ? handlerOf(node.children[0]) : null;
  const groupOf = node => repeatOf(node)||duringOf(node)||handlerOf(node);
  const inputOf = node => handlerOf(node)?.input ||
    (node.kind==='bundle' && node.children.length===1 ? node.children[0].input : node.input);
  const margin = line => /^[ \t]*/.exec(line)[0];
  const neoAnimName = ({k}) => '✨ '+NeoPalette.animations[k].label;
  const neoAnimDetail = ({ms,speed,wait}) => [
    ms ? ms/1000+'초' : '',
    speed!==1 ? speed+'배' : '',
    wait ? '끝까지 대기' : '동작과 함께',
  ].filter(Boolean).join(' · ');
  const duringName = node => (node.neoanim?neoAnimName(node.neoanim):'🙂 '+node.matrix.label)+' 하는 동안';
  const blockName = node => {
    const during=duringOf(node);
    return inputOf(node)?.label || (during?duringName(during):node.name || (node.kind === 'neoanim' ? neoAnimName(node.neoanim) : node.kind === 'repeat' ? '반복 묶음' : kinds[node.kind]) || '텍스트');
  };
  function namedBundle(name, children, indent) {
    return {kind:'bundle', name, raw:indent + '// ▼ ' + name + '\n', children, close:indent + '// ▲\n'};
  }
  function openRepeatFields(repeat, position, target, nameLabel) {
    let {node} = position;
    const {list, index} = position;
    const label = element('label', '묶음 이름', 'codeBlockField');
    const name = element('input');
    name.type = 'text';
    name.className = 'clipRepeatName';
    name.value = blockName(node);
    name.maxLength = 40;
    name.onchange = () => {
      const value = name.value.trim();
      if (!value || value === blockName(node)) { name.value = blockName(node); return; }
      if (node.kind === 'bundle') {
        node.raw = node.raw.replace(/(\/\/ ▼ )[^\r\n]+/, (_, prefix) => prefix + value);
        node.name = value;
      } else {
        const bundle = namedBundle(value, [node], /^[ \t]*/.exec(node.raw)[0]);
        if (collapsedRepeats.has(node)) collapsedRepeats.add(bundle);
        position.node = activeNode = node = list[index] = bundle;
        clipFaces.set(bundle, clipFaces.get(repeat));
      }
      nameLabel.textContent = value;
      updateLabel();
      changed('묶음 이름을 바꿨어요.');
    };
    label.append(name);
    const countField = field('반복 횟수', repeatCount(repeat), {min:0, max:4000, step:1}, value => {
      const end = repeat.start + Number(value) - (repeat.loop[4] === '<=' ? 1 : 0);
      const prefix = end < 0 ? repeat.loop[1].replace(/<=\s*$/, '< ') : repeat.loop[1];
      repeat.end = Math.max(0, end);
      repeat.raw = prefix + repeat.end + repeat.loop[6];
      repeat.loop = repeat.raw.match(loopSyntax);
      updateLabel();
      changed('반복 횟수를 바꿨어요.');
    });
    const updateLabel = () => {
      const block = target.parentElement, count = repeatCount(repeat);
      block.dataset.repeat = String(count);
      const heading = block.querySelector(':scope > .codeBlockRow > .codeBlockFace');
      let badge = heading.querySelector('.codeBlockBadge');
      if (!badge) { badge = element('span', '', 'codeBlockBadge'); heading.append(badge); }      /* 1회 이상이면 처음에 배지를 안 붙여서, 횟수를 바꾸면 오류가 나 코드에 반영되지 않았다 (2026-12-10 선생님) */
      badge.textContent = count ? '' : '0회 · 건너뜀';      /* 횟수는 옆 칸에 있으니 0 일 때만 */
      heading.setAttribute('aria-label', blockName(node) + (badge.textContent ? ' · ' + badge.textContent : ''));
    };
    countField.classList.add('repeatCountField');
    if (countField.firstChild && countField.firstChild.nodeType === 3) countField.firstChild.textContent = '';
    countField.append(element('span', '번'));      /* 주머니 카드처럼 «반복 [1] 번» */
    return countField;      /* 이름 칸은 두지 않는다 — 횟수는 접어 둔 줄에서도 바로 고친다 */
  }

  const hexColor = node => '#' + node.args.map(value => Number(value).toString(16).padStart(2, '0')).join('').toUpperCase();
  let draggedChoice = null;
  const choiceDragType = 'application/x-robot-clip-choice';
  const leadingSetup = () => nodes[0] && isLightSetup(nodes[0]) ? 1 : 0;
  const freeLoopVar = () => {      // 이미 쓰는 반복 변수(i)와 겹치지 않게 (중첩 반복에서 let i 중복 선언 방지)
    const src = text.value;
    for (const v of ['i', 'j', 'k', 'm', 'n']) if (!new RegExp('\\b' + v + '\\b').test(src)) return v;
    let n = 2; while (new RegExp('\\br' + n + '\\b').test(src)) n++;
    return 'r' + n;
  };
  window.freeLoopVar = freeLoopVar;
  const repeatClip = () => namedBundle('반복 묶음', decode(emptyRepeat.replace(/\bi\b/g, freeLoopVar())), '');
  const motionClip = ({name, code}) => namedBundle(name, decode(window.firstExampleHint?.(code) ?? code), '');
  const simpleClip = source => decode(source)[0];
  const bareName = label => String(label || '').replace(/[^\p{L}\p{N}]/gu, '');
  const soloWrap = (node, name) => {      /* 이름표가 안의 블록 하나와 같으면(주머니에서 꺼낸 «👆 로고를 누르면 이어서» 등) «안쪽 클립»을 보이지 않는다 (2026-12-11 선생님) */
    const inner = node.children.filter(child => child.kind !== 'text' || child.raw.trim());
    return inner.length === 1 && inner[0].kind !== 'bundle' && bareName(blockName(inner[0])) === bareName(name);
  };
  function speedHeader(node, value, base) {
    const opener = node.raw.split('\n')[0] + '\n';
    node.speed = value===1 ? null : {value,base};
    node.raw = opener + (node.speed ? '// @clip-speed '+JSON.stringify([value,base])+'\n' : '');
  }
  const comparableCode = code => code.split('\n').map(line=>line.trim()).join('\n').trim();
  function originalClipCode(node){
    const live=encode(node.children).trimEnd(), prior=node.speed;
    return prior && comparableCode(window.scaleClipText(prior.base,prior.value))===comparableCode(live)?prior.base:live;
  }
  function changeClipSpeed(node, value){
    const base = originalClipCode(node);
    node.children = decode(window.scaleClipText(base,value));
    speedHeader(node,value,base);
  }
  let keepRepeat = null;      // 반복 블록을 골라 둔 채 왼쪽에서 동작을 고르면 그 반복 «안»에 차례로 들어간다
  function canvasTarget(target) {
    if (target) return target;
    const selected = activeBlock && blockPositions.get(activeBlock);
    if (!selected) return {list:nodes, index:nodes.length, path:[]};
    const loop = groupOf(selected.node);
    if (loop) {
      keepRepeat = selected.node;
      collapsedRepeats.delete(selected.node);
      return {list:loop.children, index:loop.children.length, path:[...selected.path, selected.list.indexOf(selected.node)]};
    }
    return {...selected, index:selected.list.indexOf(selected.node) + 1};
  }
  function addClip(target, make) {
    if (!visible() || text.readOnly) return false;
    const {list, index, path} = target;
    const position = target.replace ? list.indexOf(target.replace) : index;
    if (position < 0) return false;
    const node = make(path,position);
    if(target.replace)list.splice(position,1);
    insertClips(list,position,[node]);
    closeLegacyBundles(list);
    if (node.setup) ensureSetup(node.setup);
    activeNode = keepRepeat; keepRepeat = null;
    commitClip(blockName(node) + ' 클립을 놓았어요.', node, [...path, position].join('-'));
    return true;
  }
  function insertClips(list,index,clips){
    const handlers=takeInputHandlers(clips);
    const tail=list.findIndex(handlerOf);
    list.splice(tail<0?index:Math.min(index,tail),0,...clips);
    nodes.push(...handlers);
  }
  function takeInputHandlers(list){
    const handlers=[];
    for(let i=0;i<list.length;){
      const node=list[i];
      if(handlerOf(node))handlers.push(...list.splice(i,1));
      else{
        if(node.kind==='bundle')handlers.push(...takeInputHandlers(node.children));
        i++;
      }
    }
    return handlers;
  }
  window.orderInputHandlers=source=>{
    if(!hasInputCommands(source)||!splitMotionInputs(source).issues.length)return source;
    const list=decode(source), handlers=takeInputHandlers(list);
    return handlers.length?encode([...list,...handlers]):source;
  };
  function inheritNeoColor(node,path,index){
    if(node.kind==='bundle'&&node.children.length===1)node=node.children[0];
    if(!node.neoanim||node.neoanim.k==='rainbow')return;
    const scopes=[];
    let list=nodes;
    for(const parentIndex of path){
      scopes.push({list,index:parentIndex});
      const parent=list[parentIndex];
      list=(groupOf(parent)||parent).children;
    }
    scopes.push({list,index});
    for(const scope of scopes.reverse()){
      const color=NeoPalette.lastColor(encode(scope.list.slice(0,scope.index)));
      if(!color)continue;
      const {k,wait,ms,speed}=node.neoanim;
      const code=NeoPalette.playCode(k,color,node.neoanim.during?'동안':wait,ms,speed);
      node.raw=/^[ \t]*/.exec(node.raw)[0]+code+(node.raw.endsWith('\n')?'\n':'');
      node.neoanim=NeoPalette.read(code);
      break;
    }
  }
  const makeNeoClip = code => (path,index) => {
    const node=simpleClip(code);
    inheritNeoColor(node,path,index);
    return node;
  };
  function makeDuring(track,path,index){
    const code=track==='neo'?NeoPalette.playCode('blink',[255,221,0],'동안'):StudioMatrix.duringCode();
    const node=simpleClip(code+'\n'+NeoPalette.doneCode(track));
    if(track==='neo')inheritNeoColor(node,path,index);
    return namedBundle(duringName(node),[node],'');
  }
  function wrapNext(position,action){
    const {list,index,node}=position;
    const track=action.kind==='neoanim'?'neo':'matrix';
    const start=action.neoanim?NeoPalette.playCode(action.neoanim.k,action.neoanim.c,"동안",0,action.neoanim.speed):StudioMatrix.duringCode(action.matrix.key);
    const indent=margin(node.raw), comment=action.raw.match(/[ \t]*\/\/[^\n]*/)?.[0]||'';
    const during=simpleClip(indent+start+comment+'\n'+indent+NeoPalette.doneCode(track));
    let next=list.findIndex((child,i)=>i>index&&hasContent(child));
    if(next>=0&&/pauseUntil|input\s*\.\s*(?:onLogoEvent|onSound|setSoundThreshold)/.test(encode([list[next]])))next=-1;      /* 입력 블록은 감싸지 않는다 — 동안 안에 들어가면 오류 (GPT 검토) */
    if(next>=0)during.children=list.splice(index+1,next-index);
    const bundle=namedBundle(duringName(during),[during],indent);
    list[index]=bundle;
    openNode=activeNode=bundle;
    commitClip(duringName(during)+' 블록으로 바꿨어요.',bundle);
  }
  const makeBright = () => simpleClip(NeoPalette.brightCode());
  const makeLight = hex => simpleClip(NeoPalette.apply('', 0, hex).code);
  function ensureSetup(setup) {
    if (!text.value.split('\n').some(line => stripInitializer.test(line))) {
      nodes.unshift({kind:'text', raw:setup + '\n'});
      return true;
    }
    return false;
  }
  function commitClip(message, node, undoFocus) {
    changed(message, null, undoFocus);
    render();
    const heading = clipFaces.get(node);
    heading?.focus();
  }
  const clipFaces = new WeakMap(), replaceActions = new WeakMap();
  /* 📸 로 담은 모션의 작은 사진 — 코드에는 못 적으니 각도 12개를 이름으로 이 브라우저에 둔다 */
  const THUMBS='robot_pose_thumbs';
  let thumbs={};
  try{thumbs=JSON.parse(localStorage.getItem(THUMBS)||'{}')||{};}catch(_){}
  const thumbKey=code=>/Work\s*\(([^)]*)\)/.exec(code)?.[1].split(',').slice(0,12).map(Number).join(',');
  window.rememberPoseThumb=(code,image)=>{
    const key=thumbKey(code);
    if(!key||!image)return;
    delete thumbs[key];
    thumbs[key]=image;
    for(const old of Object.keys(thumbs).slice(0,-40))delete thumbs[old];
    try{localStorage.setItem(THUMBS,JSON.stringify(thumbs));}catch(_){}
  };
  const poseThumb=node=>{
    const image=node.kind==='bundle'&&/^모션 \d+$/.test(node.name)&&node.children.length===1&&node.children[0].kind==='work'&&thumbs[thumbKey(node.children[0].raw)];
    return /^data:image\/(?:jpeg|png);base64,/.test(image||'')?image:null;
  };
  function closePicker(returnFocus = false) {
    if (!picker) return;
    const {anchor, menu} = picker;
    picker = null;
    menu.remove();
    anchor.setAttribute('aria-expanded', 'false');
    anchor.closest('.codeBlock')?.classList.remove('ctxOpen');
    if (returnFocus && anchor.checkVisibility?.() !== false) anchor.focus();
  }
  function positionPicker() {
    if (!picker) return;
    const {anchor, menu}=picker;
    const from=anchor.getBoundingClientRect(), limit=area.getBoundingClientRect();
    if (from.bottom<=limit.top || from.top>=limit.bottom || from.bottom<=0 || from.top>=innerHeight) {
      if (!draggedChoice) closePicker();
      return;
    }
    menu.style.left=Math.max(8,Math.min(from.right+6,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top=Math.max(8,Math.min(from.top,innerHeight-menu.offsetHeight-8))+'px';
  }
  document.addEventListener('scroll',event=>{
    if(picker && !picker.menu.contains(event.target))positionPicker();
  },true);
  window.addEventListener('resize',positionPicker);
  function openPicker(anchor, destination, replacement = null) {
    if (picker?.anchor === anchor) { closePicker(true); return; }
    closePicker();
    const library=window.robotClipLibrary;
    const menu=element('div','','clipPicker'), categories=element('div','','blockPaletteCategories');
    const items=element('div','','clipChoices');
    categories.setAttribute('role','group');
    categories.setAttribute('aria-label','블록 종류');
    menu.setAttribute('role','group');
    menu.setAttribute('aria-label',replacement?'바꿀 동작 고르기':'추가할 블록 고르기');
    menu.append(categories,items);
    anchor.after(menu);
    anchor.setAttribute('aria-expanded','true');
    picker={anchor,menu};
    const put=make=>{
      closePicker();
      addClip({...destination,replace:replacement},make);
    };
    function draggable(tile,make){
      if(replacement)return;
      tile.draggable=true;
      tile.ondragstart=event=>{
        draggedChoice=make;
        menu.classList.add('draggingChoice');
        event.dataTransfer.effectAllowed='copy';
        event.dataTransfer.setData(choiceDragType,'clip');
      };
    }
    function hoverPreview(tile,code,label){
      if(typeof code!=='string'||!code.trim()||!library.preview)return;
      let timer=0, playing=false;
      const stop=()=>{clearTimeout(timer);if(playing){playing=false;library.stopPreview();}};
      const start=()=>{clearTimeout(timer);timer=setTimeout(()=>{playing=true;library.preview(code,label);},250);};
      tile.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')start();});
      tile.addEventListener('focus',start);
      for(const type of ['pointerleave','blur','pointerdown','dragstart'])tile.addEventListener(type,stop);
    }
    function choice(label,make,category,previewCode){
      const tile=button(label,()=>put(make));
      tile.className='clipChoice blockPaletteChoice';
      library.colorize(tile,category);
      draggable(tile,make);
      hoverPreview(tile,previewCode,label);
      return tile;
    }
    function focusPicker(control){
      if(!control)return;
      control.focus({preventScroll:true});
      control.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    function duringTile(host,track){
      const make=(path,index)=>makeDuring(track,path,index);
      const tile=button(track==='neo'?'✨ ○○ 하는 동안':'🙂 ○○ 하는 동안',()=>put(make));      /* 종류는 놓은 뒤 블록을 눌러 고른다 (2026-12-10 선생님) */
      tile.title='놓은 뒤 블록을 누르면 '+(track==='neo'?'불빛':'애니메이션')+' 종류를 바꿀 수 있어요';
      draggable(tile,make);
      host.append(tile);
    }
    let animationPanel;      // 같은 창에서 다른 갈래를 보고 돌아와도 펼침을 기억한다
    function show(category,focus=false) {
      items.replaceChildren();
      for(const control of menu.querySelectorAll('.clipCategory')) {
        if(control.hasAttribute('aria-expanded'))control.setAttribute('aria-expanded',String(control.dataset.blockCategory===category));
      }
      if(library.categories.includes(category)){
        library.fill(category,items,clip=>choice(clip.label||clip.name,()=>motionClip(clip),category,clip.code));
      }else if(category==='쉬기'){
        const duration=element('label','쉬는 시간 ','clipWait'), input=element('input');
        Object.assign(input,{type:'number',min:0.001,step:0.001,inputMode:'decimal',required:true,value:'0.5'});
        duration.append(input,element('span','초'));
        const make=()=>simpleClip('basic.pause('+Math.round(input.valueAsNumber*1000)+')');      // 화면에는 초, 코드에는 밀리초로 넣어요
        const add=button('쉬기 넣기',()=>{if(input.reportValidity())put(make);});
        add.title='동작 사이에 잠깐 멈출 때 입력한 시간만큼 쉬는 블록을 넣어요';
        draggable(add,make);
        add.addEventListener('dragstart',event=>{if(!input.reportValidity())event.preventDefault();});
        items.append(duration,add);
      }else if(category==='입력'){
        for(const input of motionInputs){
          const source=input.code()+(input.type==='handler'?'\n})':'');
          items.append(choice(input.label,()=>simpleClip(source),category));
        }
      }else if(category==='불빛'){
        NeoPalette.pick(items,(_,hex)=>put(()=>makeLight(hex)),(tile,hex)=>draggable(tile,()=>makeLight(hex)));
        animationPanel=NeoPalette.pickAnimations(items,(_,code)=>put(makeNeoClip(code)),
          (tile,_,code)=>draggable(tile,makeNeoClip(code)),host=>duringTile(host,"neo"),animationPanel?.open);
        animationPanel.ontoggle=positionPicker;
        { const b=button('☀ 밝기',()=>put(makeBright)); b.classList.add('pcBrightTile'); b.title='불빛 밝기를 바꿔요 (0~255, 처음 '+NeoPalette.BRIGHT+')'; draggable(b,makeBright); animationPanel.append(b); }
      }else if(category==='표정·LED'){
        StudioMatrix.pick(items,(_,code)=>put(()=>simpleClip(code)),(tile,code)=>draggable(tile,()=>simpleClip(code())),null,null,host=>duringTile(host,"matrix"));
      }else if(category==='내 블록'){
        const clips=library.customClips();
        for(const {name,code} of clips)items.append(choice(name,()=>{
          const parsed=decode(code), setup=parsed.find(isLightSetup), clip=parsed.find(node=>node!==setup);
          if(setup)clip.setup=setup.raw.trim();
          return clip;
        },category));
        if(!clips.length)items.append(button('내 블록 저장하는 곳 열기',()=>{
          closePicker();
          window.openPouchCustomBlocks();
        }));
      }
      positionPicker();
      if(focus)focusPicker(items.querySelector('select,input:not([type="color"]),button'));
    }
    function openDictionary(){
      const slot=anchor.closest('.codeClipSlot');
      closePicker();
      window.openMotionDict(anchor, item=>{
        if(!slot?.isConnected || !visible())return;
        const target=clipSlots.get(slot);
        addClip(target,()=>motionClip(item));
      });
    }
    for(const category of library.paletteCategories){
      if(replacement&&!library.categories.includes(category))continue;
      const action={반복:()=>put(repeatClip),'동작 사전':openDictionary}[category];
      const control=button(category,action||(()=>show(category,true)));
      control.className='clipCategory';
      library.decorateCategoryButton(control,category);
      if(!action)control.setAttribute('aria-expanded','false');
      if(category==='반복')draggable(control,repeatClip);
      categories.append(control);
    }
    const existing=replacement&&library.categoryOf(blockName(replacement));
    anchor.scrollIntoView({block:'nearest',inline:'nearest'});
    show(existing||'이동');
    focusPicker(categories.querySelector('[aria-expanded="true"]'));
  }
  function syncBundleName(owner, action, name) {      // 안쪽 값(색·표정)을 바꾸면 바깥 «// ▼ 이름» 제목도 같이 바꾼다
    if (!owner || owner === action || owner.kind !== 'bundle' || !name) return;
    owner.name = name;
    owner.raw = owner.raw.replace(/(\/\/ ▼ )[^\r\n]+/, (_, prefix) => prefix + name);
  }
  function duringFields(node,target,owner){
    const controls=element('div','','matrixControls');
    const select=(label,values,current,change)=>{
      const field=element('label',label+' '), input=element('select');
      for(const [value,caption] of values)input.add(new Option(caption,value));
      input.value=String(current);
      input.onchange=()=>change(input.value);
      field.append(input); controls.append(field);
    };
    const update=code=>{
      const comment=node.raw.match(/[ \t]*\/\/[^\n]*/)?.[0]||"";
      node.raw=margin(node.raw)+code+comment+"\n";
      if(node.neoanim)node.neoanim=NeoPalette.read(code);
      else node.matrix=StudioMatrix.read(code);
      if(owner.kind==="bundle"){
        owner.name=duringName(node);
        owner.raw=owner.raw.replace(/(\/\/ ▼ )[^\r\n]+/,(_,prefix)=>prefix+owner.name);
      }
      changed(); render();
    };
    if(node.neoanim){
      const {k,c,speed}=node.neoanim;
      select("종류",Object.entries(NeoPalette.animations).map(([key,anim])=>[key,anim.label]),k,
        key=>update(NeoPalette.playCode(key,k==="rainbow"?undefined:c,"동안",0,speed)));
      select("속도",NeoPalette.speeds.map(value=>[value,value+"배"]),speed,
        value=>update(NeoPalette.playCode(k,c,"동안",0,Number(value))));
      if(k!=="rainbow")NeoPalette.pick(controls,(_,hex)=>update(NeoPalette.playCode(k,NeoPalette.channels(hex),"동안",0,speed)),null,"바꾸기",true);
    }else{
      select("패턴",Object.entries(StudioMatrix.patterns).map(([key,pattern])=>[key,pattern[0]]),
        node.matrix.key==="heart"?"pulse":node.matrix.key,key=>update(StudioMatrix.duringCode(key)));
    }
    if(node.neoanim){ const group=NeoPalette.animationDetails(true); group.append(controls); target.append(group); }      // 이미 쓰는 움직이는 불빛은 펼쳐 둔다
    else target.append(controls);
  }
  function dimensions(node, target, owner, wrap) {
    if (node.kind === 'work') target.append(field('나눌 단계', Number(node.args[12] ?? 10), { min: 1, step: 'any', title: '클수록 천천히 움직여요' }, val => modifyArg(node, 12, val)));      // 모터 각도 숫자는 보이지 않는다 — 몇 개가 움직이는지는 블록 이름 옆에
    if (node.kind === 'light') {
      const choose = (_, picked) => {      // 정해 둔 몇 가지 색만 동그라미로 — 색을 누르면 바로 바뀐다
        const hex = picked.toUpperCase(), rgb = hex.slice(1).match(/../g).map(v => String(parseInt(v, 16)));
        node.args = node.args.map((value, i) => value.replace(numberToken, rgb[i]));
        node.suffix = node.suffix.replace(/(\/\/\s*)#[0-9a-f]{6}\b/i, '$1' + hex);
        node.raw = node.prefix + node.args.join(',') + node.suffix;
        syncBundleName(owner, node, '불빛 ' + (window.NeoPalette?.colors.find(([, value]) => value === hex)?.[0] || hex));
        changed();
        target.dispatchEvent(new Event('change', {bubbles: true}));
      };
      window.NeoPalette.pick(target, choose, null, '바꾸기', true);
      target.querySelector('.pcOtherColor')?.remove();
    }
    if(node.kind==='matrix')StudioMatrix.pick(target,(name,code)=>{
      const ending=node.raw.endsWith('\n')?'\n':'';
      node.matrix=StudioMatrix.read(code);
      node.raw=/^[ 	]*/.exec(node.raw)[0]+code+ending;
      syncBundleName(owner, node, name);
      changed(name+' 표시로 바꿨어요.');
      render();
    },null,node.matrix,wrap);
    if(node.kind==='neoanim'){
      const {k,c,wait,ms,speed}=node.neoanim;
      const group=NeoPalette.animationDetails(true);      // 이미 고른 움직이는 불빛 설정을 바로 보여 준다
      const kind=element('select'), timing=element('select'), rate=element('select');
      const controls=element('div','','matrixControls');
      const kindLabel=element('label','종류 '), timingLabel=element('label','재생 '), rateLabel=element('label','속도 ');
      const update=(nextKind,nextColor,nextWait,nextMs=ms,nextSpeed=speed)=>{
        const code=NeoPalette.playCode(nextKind,nextColor,nextWait,nextMs,nextSpeed);
        const comment=node.raw.match(/[ \t]*\/\/[^\n]*/)?.[0] || '';
        const ending=node.raw.endsWith('\n')?'\n':'';
        node.raw=/^[ \t]*/.exec(node.raw)[0]+code+comment+ending;
        node.neoanim=NeoPalette.read(code);
        const name=neoAnimName(node.neoanim);
        syncBundleName(owner,node,name);
        changed(name+' 블록을 바꿨어요.');
        render();
      };
      for(const [key,{label}] of Object.entries(NeoPalette.animations))kind.add(new Option(label,key));
      kind.value=k;
      kind.onchange=()=>update(kind.value,k==='rainbow'?undefined:c,wait);
      timing.add(new Option('동작과 함께','false'));
      timing.add(new Option('끝까지 대기','true'));
      timing.add(new Option('⬇ 다음 동작 하는 동안','wrap'));
      timing.value=String(wait);
      timing.onchange=()=>timing.value==='wrap'?wrap():update(k,c,timing.value==='true');
      const seconds=field('시간 ',ms/1000,{min:0,max:60,step:0.5,title:'0초는 한 번 재생해요'},
        value=>update(k,c,wait,Math.round(Number(value)*1000)));
      seconds.append('초');
      for(const value of NeoPalette.speeds)rate.add(new Option(value+'배',value));
      rate.value=String(speed);
      rate.onchange=()=>update(k,c,wait,ms,Number(rate.value));
      kindLabel.append(kind);
      timingLabel.append(timing);
      rateLabel.append(rate);
      controls.append(kindLabel,timingLabel,seconds,rateLabel);
      target.append(group); group.append(controls);
      if(k!=='rainbow'){
        NeoPalette.pick(group,(_,hex)=>update(k,NeoPalette.channels(hex),wait),null,'바꾸기',true);
        group.querySelector('.pcOtherColor')?.remove();
      }
    }
    if (node.kind === 'text') {
      const details = element('details', '', 'codeBlockRaw');
      details.append(element('summary', '원문 보기'), element('pre', node.raw));
      target.append(details);
    }
  }
  function closeLegacyBundles(list) {
    for (const item of list) {
      if (item.kind === 'bundle' && !item.close) item.close = /^[ \t]*/.exec(item.raw)[0] + '// ▲';
    }
  }
  function canDrop(moving, target) {
    if (!visible() || text.readOnly || !target) return false;
    if (!moving) return true;
    const {list, node} = moving;
    const index = list.indexOf(node);
    if(handlerOf(node) && target.list!==nodes)return false;
    return index >= 0 && !isLightSetup(node) && !moving.block.contains(target.element) &&
      (list !== target.list || (target.index !== index && target.index !== index + 1));
  }
  function moveClip(moving, target) {
    if (!canDrop(moving, target)) return false;
    const {list, node, path} = moving, index = list.indexOf(node);
    list.splice(index, 1);
    const at=target.index-Number(list===target.list&&index<target.index);
    const tail=target.list.findIndex(handlerOf);
    const boundary=tail<0?target.list.length:tail;
    target.list.splice(handlerOf(node)?Math.max(at,boundary):Math.min(at,boundary),0,node);
    closeLegacyBundles(target.list);
    activeNode = null;
    commitClip(blockName(node) + ' 클립을 옮겼어요.', node, [...path, index].join('-'));
    return true;
  }
  function selectDestination(position) {
    keyboardMove = position;
    area.classList.add('movingClip');
    const next = [...area.querySelectorAll('.clipSlotButton')].find(btn =>
      btn.getClientRects().length && canDrop(position, clipSlots.get(btn.parentElement)));
    if (next) {
      announce.textContent = '옮길 자리의 ＋를 눌러 주세요.';
      next.focus();
    } else cancelMove(true);
  }
  function cancelMove(returnFocus = false) {
    const previous = keyboardMove;
    keyboardMove = null;
    area.classList.remove('movingClip');
    if (returnFocus) clipFaces.get(previous?.node)?.focus();
  }
  function drawSlot(list, index, path, ordered) {
    const slot = element('li', '', 'codeClipSlot');
    const destination = {list, index, path, element:slot};
    const visibleIndex = index - (list === nodes ? leadingSetup() : 0);
    const label = list.length === (list === nodes ? leadingSetup() : 0) ? '클립 추가' : (visibleIndex + 1) + '번째 자리에 클립 추가';
    const add = button('＋', () => {
      if (keyboardMove) {
        if (canDrop(keyboardMove, destination)) moveClip(keyboardMove, destination);
        else announce.textContent = '다른 자리를 골라 주세요.';
      } else openPicker(add, destination);
    }, path.length ? '묶음 안 ' + label : label);
    add.title = '블록을 넣거나 옮길 때 ＋로 이 자리를 골라요';
    add.className = 'clipSlotButton';
    if (!path.length && !ordered.children.length) slot.classList.add('topSlot');
    add.setAttribute('aria-expanded','false');
    slot.append(add);
    clipSlots.set(slot, destination);
    ordered.append(slot);
  }
  function drawList(list, parent, path = [], indent = '') {
    const ordered = element('ol', '', 'codeBlockItems');
    list.forEach((node, index) => {
      const nextPath = [...path, index], id = nextPath.join('-'), name = blockName(node);
      const block = element('li', '', 'codeBlock');
      block.dataset.kind = node.kind;
      if (!path.length && isLightSetup(node)) return;
      if(node.kind==='text'&&!node.raw.trim())return;
      drawSlot(list, index, path, ordered);
      const position = {list, index, node, path, block};
      blockPositions.set(block, position);
      const row = element('div', '', 'codeBlockRow');
      const heading = button('', () => {
        if (activeNode === position.node) {
          block.classList.remove('is-active');
          heading.setAttribute('aria-expanded','false');
          selectBlock(null, null);
        } else selectBlock(position.node, block);
      }, name);
      heading.className = 'codeBlockFace';
      heading.draggable = true;
      heading.title = '눌러서 자바스크립트 보기 · 끌어서 순서 바꾸기 · Alt + ↑/↓';
      heading.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown');
      heading.dataset.blockFocus = id;
      heading.setAttribute('aria-expanded', 'false');
      const nameLabel = element('strong', name), thumb = poseThumb(node);
      if (thumb) { const image = element('img', '', 'pcMotionThumb'); image.src = thumb; image.alt = ''; image.draggable = false; heading.append(image); }
      heading.append(nameLabel);
      clipFaces.set(node, heading);
      const repeat = repeatOf(node), during=duringOf(node), handler=handlerOf(node), group=repeat||during||handler;
      const input=inputOf(node);
      const child = node.kind === 'bundle' && node.children.length === 1 ? node.children[0] : node;
      const action = ['pause','light','bright','matrix','neoanim'].includes(child.kind) ? child : node;
      const library=window.robotClipLibrary;
      const category=input?'입력':repeat?'반복':during?(during.neoanim?'불빛':'표정·LED'):
        library.categoryOf(name) || (library.isCustom(name)?'내 블록':{
          work:'이동',home:'자세',pause:'쉬기',light:'불빛',bright:'불빛',neoanim:'불빛',matrix:'표정·LED'
        }[action.kind]);
      library.colorize(block,category);
      block.dataset.clipType = group ? 'repeat' : action.kind === 'bundle' ? 'motion' : action.kind;
      const badge = element('span', '', 'codeBlockBadge');
      if (action.kind === 'work') badge.textContent = action.args.slice(0, 12).filter(arg => Number(arg)).length + '개 움직임';
      if (action.kind === 'light') {
        const hex = hexColor(action);
        badge.style.setProperty('--block-light', hex);      // 색 이름 글씨 없이 동그라미만 — 제목·이름이 겹쳐 보이지 않게
        nameLabel.textContent = '불빛'+(action.pin?' P'+action.pin:'');
      }
      if(action.kind==='matrix'){
        badge.textContent=action.matrix.frameMs?(action.matrix.wait?'끝까지 대기':'동작과 함께'):'';
        heading.append(StudioMatrix.thumbnail(action.matrix.frames[0]));
      }
      if(action.kind==='neoanim'){
        const {k,c}=action.neoanim;
        if(k==='rainbow')heading.append(element('span','🌈'));
        else {
          badge.classList.add('neoAnimColor');
          badge.style.setProperty('--block-light','#'+c.map(value=>value.toString(16).padStart(2,'0')).join(''));
        }
        badge.textContent=neoAnimDetail(action.neoanim);
      }
      if(during){
        if(during.neoanim){
          const {k,c,speed}=during.neoanim;
          if(k==='rainbow')heading.append(element('span','🌈'));
          else{
            badge.classList.add('neoAnimColor');
            badge.style.setProperty('--block-light','#'+c.map(value=>value.toString(16).padStart(2,'0')).join(''));
          }
          if(speed!==1)badge.textContent=speed+'배';
        }else heading.append(StudioMatrix.thumbnail(during.matrix.frames[0]));
      }
      if(group)block.classList.add('repeatPacket');
      if (repeat) {
        block.dataset.repeat = String(repeatCount(repeat));
        badge.textContent = repeatCount(repeat) ? '' : '0회 · 건너뜀';
      }
      if (badge.textContent || action.kind === 'light' || badge.classList.contains('neoAnimColor')) {
        heading.append(badge);
        heading.setAttribute('aria-label', name + (badge.textContent ? ' · ' + badge.textContent : ''));
      }
      row.append(heading);
      const editor = element('div', '', 'codeBlockEditor');
      if(during){
        duringFields(during,editor,node);
        const ending=element('label','','codeBlockField duringEnd'), select=element('select');      /* 좁은 창에서 «끝나면» 글자가 세로로 쪼개져 선택지 안에 넣었다 */
        select.setAttribute('aria-label','끝나면');
        select.add(new Option('끝나면 켜 두기','켜두기')); select.add(new Option('끝나면 끄기','끄기'));
        select.value=during.end;
        select.onchange=()=>{
          during.end=select.value;
          during.close=during.close.replace(/^(\s*)(?:neo|matrix)\s*\.\s*done\s*\([^)]*\)/,(_,indent)=>indent+NeoPalette.doneCode(during.track,during.end));
          changed();
        };
        ending.append(select); row.append(ending);
      }else dimensions(action, editor, node,()=>wrapNext(position,action));
      if (repeat) { if (name === '반복 묶음') nameLabel.textContent = '반복'; row.append(openRepeatFields(repeat, position, editor, nameLabel)); }
      if (!group && node.kind==='bundle' && (node.speed || /\bWork\s*\(/.test(encode(node.children)))) {
        const speed=field('속도',node.speed?.value ?? 1,{
          min:.25,max:3,step:'any',inputMode:'decimal',placeholder:'1배',title:'속도 (비우면 1배)'
        },value=>{
          changeClipSpeed(node,Number(value));
          changed('속도를 바꿨어요.');
          render();      // 안쪽 블록이 새로 만들어졌으니 화면도 새로 잇는다
        },1);
        speed.classList.add('clipSpeed');
        speed.firstChild.textContent = '';      // «속도» 글씨는 빼고 칸만 (placeholder 1배 + 설명으로 충분)
        speed.querySelector('input').setAttribute('aria-label', '속도');
        row.append(speed);
      }
      if (!repeat && action.kind === 'pause') {      /* 쉬는 시간은 펼치지 않고 바로 옆 칸에서 고친다 (2026-12-10 선생님) */
        const wait = field('쉬는 시간', Number(action.args[0]) / 1000, {min:0, step:'any', inputMode:'decimal', title:'쉬는 시간(초) — 숫자를 바로 고쳐요'},
          value => modifyArg(action, 0, String(Math.round(Number(value) * 1000))));
        wait.classList.add('clipWaitField');
        wait.firstChild.textContent = '';
        const seconds = wait.querySelector('input'), presets = element('span', '', 'clipWaitPresets');
        seconds.setAttribute('aria-label', '쉬는 시간(초)');
        wait.append(element('span', '초'));
        for (const time of [0.5, 1, 2]) {
          const preset = button(time + '초', () => {
            seconds.value = time;
            seconds.dispatchEvent(new Event('change', {bubbles:true}));      // 숫자칸과 같은 방식으로 고치고 되돌린다
          });
          const mark = () => preset.setAttribute('aria-pressed', String(Number(action.args[0]) === time * 1000));
          seconds.addEventListener('change', mark); mark();
          presets.append(preset);
        }
        row.append(wait, presets);
      }
      if (!repeat && action.kind === 'bright') {      /* 밝기도 바로 옆 칸에서 고친다 */
        nameLabel.textContent = '☀ 밝기';
        const level = field('밝기', Number(action.args[0]), {min:0, max:255, step:1, inputMode:'numeric', title:'불빛 밝기 0~255 (0 = 꺼짐)'},
          value => modifyArg(action, 0, String(Math.max(0, Math.min(255, Math.round(Number(value) || 0))))));
        level.classList.add('clipWaitField');
        level.firstChild.textContent = '';
        level.querySelector('input').setAttribute('aria-label', '밝기 (0~255)');
        row.append(level);
      }
      if(input?.input==='sound'){
        const inputNode=handler||child;
        const level=field('소리 기준',input.thr,{min:0,max:255,step:1,inputMode:'numeric',title:'소리 기준 (0~255)'},value=>{
          input.thr=Number(value);
          inputNode.raw=window.updateInputThreshold(inputNode.raw,input.thr);
          changed();
        });
        level.classList.add('clipWaitField');
        level.firstChild.textContent='';
        level.querySelector('input').setAttribute('aria-label','소리 기준 (0~255)');
        row.append(level);
      }
      editor.addEventListener('change', () => {
        if (repeat) return;
        if (action.kind === 'light') badge.style.setProperty('--block-light', hexColor(action));
        if (badge.textContent) heading.setAttribute('aria-label', name + ' · ' + badge.textContent);
      });
      const actions = element('div', '', 'codeBlockActions');
      if (!repeat && node.kind === 'bundle' && window.robotClipLibrary.has(name)) {
        const replace = button('동작 바꾸기', () => openPicker(replace, {list, index, path}, node));
        replace.title = '이 블록에 다른 동작을 쓰고 싶을 때 목록에서 골라요';
        replace.setAttribute('aria-expanded', 'false');
        actions.append(replace);
        replaceActions.set(block, () => {      // «동작 바꾸기»는 오른쪽 단추 메뉴에서 연다
          if (activeNode !== position.node) selectBlock(position.node, block);
          block.classList.add('ctxOpen');
          if (picker?.anchor !== replace) replace.click();
        });
      }
      const remove=button('×', () => {
        list.splice(index, 1);
        if (activeNode === position.node) activeNode = null;
        const neighbor = list.length ? [...path, Math.min(index, list.length - 1)].join('-') : path.join('-');
        changed(name + ' 블록을 삭제했어요.');
        render();
        (area.querySelector('[data-block-focus="' + neighbor + '"]') || area.querySelector('.clipSlotButton'))?.focus();
      }, name + ' 블록 삭제');
      remove.className='clipDelete';
      remove.title=name+' 삭제 · Ctrl+Z로 되돌리기';
      editor.append(actions); block.append(row); if (repeat || action.kind !== 'pause') block.append(editor); ordered.append(block);
      if (activeNode === node) selectBlock(node, block);
      if (openNode === node) block.classList.add('is-open');
      const toggleOpen = () => {      // 두 번 누르면(키보드는 Enter) 세부 내용을 펼치고 접는다
        const open = !block.classList.contains('is-open');
        if (activeNode !== position.node) selectBlock(position.node, block);
        block.classList.toggle('is-open', open);
        openNode = open ? position.node : null;
      };
      if (during) heading.addEventListener('click', event => { event.stopImmediatePropagation(); if (event.detail <= 1) toggleOpen(); }, true);      /* 선택 클릭이 먼저 닫고 다시 열어 두 번째 클릭에 안 접혔다 (GPT 검토) — 동안 블록은 한 번 누름 = 펴기/접기만 */      /* «~하는 동안» 은 한 번 눌러 종류·색·속도를 연다 (2026-12-10 선생님) */
      else heading.addEventListener('dblclick', event => { event.preventDefault(); toggleOpen(); });
      heading.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.altKey) { event.preventDefault(); toggleOpen(); } });
      if (group) {
        const inside = element('div', '', 'repeatInside');
        inside.hidden = collapsedRepeats.has(node);
        const toggle = button(inside.hidden ? '펼치기' : '접기', () => {
          inside.hidden = !inside.hidden;
          if (inside.hidden) collapsedRepeats.add(position.node);
          else collapsedRepeats.delete(position.node);
          toggle.textContent = inside.hidden ? '펼치기' : '접기';
          toggle.setAttribute('aria-expanded', String(!inside.hidden));
        }, name + ' 안쪽 클립 보기');
        toggle.setAttribute('aria-expanded', String(!inside.hidden));
        toggle.className = 'clipRepeatToggle';
        row.append(toggle);
        block.append(inside);
        drawList(group.children, inside, nextPath, indent + '  ');
      } else if (node.kind === 'bundle' && !window.robotClipLibrary.has(name) && action === node && !soloWrap(node, name)) {
        const details = element('details', '', 'codeBundleDetails');
        details.open = expandedBundles.has(node);
        details.ontoggle = () => {
          if (details.open) expandedBundles.add(node);
          else expandedBundles.delete(node);
        };
        details.append(element('summary', '안쪽 클립'));
        block.append(details);
        drawList(node.children, details, nextPath, indent);
      }
      row.append(remove);
      /* CSS 의 :has( ) 대신 다는 표시 (느려져서 쓰지 않는다) */
      const kid = (name, on) => row.classList.toggle(name, on);
      kid('hasEnd', !!row.querySelector(':scope > .duringEnd')); kid('hasPre', !!row.querySelector(':scope > .clipWaitPresets'));
      kid('clap', !!heading.getAttribute('aria-label')?.startsWith('👏'));
      editor.classList.toggle('onlyActs', [...editor.children].every(e => e.classList.contains('codeBlockActions')));
    });
    drawSlot(list, list.length, path, ordered);
    ordered.classList.toggle('noBlocks', !ordered.querySelector(':scope > .codeBlock'));
    parent.append(ordered);
  }
  let playingClip = null, indexedSource = null, playingSpans = [], loopSpans = [], roundBadges = new Map();
  window.motorBlockFaces = rows => {
    const found = new Set(), pending = new Set(rows);
    encode(nodes, (node, first, last) => {
      const face = clipFaces.get(node);
      if(!face?.getClientRects().length)return;
      for(const line of pending) if(first<=line && line<=last){
        found.add(face);
        pending.delete(line);
      }
    });
    return [...found];
  };
  window.syncPlayingCodeClip = line => {
    let heading = null;
    if (Number.isInteger(line) && visible()) {
      if (indexedSource !== text.value) {
        indexedSource = text.value;
        playingSpans = [];
        loopSpans = [];
        encode(nodes, (node, first, last) => {
          const face = clipFaces.get(node);
          if (face?.isConnected) playingSpans.push({face, first, last});
          if (face?.isConnected && repeatOf(node)) loopSpans.push({face, first, last});
        });
      }
      // Children are indexed before their parent. A folded group is the visible fallback.
      heading = playingSpans.find(span => span.first <= line && line <= span.last &&
        span.face.getClientRects().length)?.face || null;
    }
    if (heading === playingClip) return;
    playingClip?.removeAttribute('aria-current');
    playingClip?.closest('.codeBlock')?.classList.remove('runningClip');
    playingClip = heading;
    if (!heading) return;
    const block = heading.closest('.codeBlock');
    heading.setAttribute('aria-current','step');
    block.classList.add('runningClip');
    const bounds = heading.getBoundingClientRect(), viewport = area.getBoundingClientRect();
    if (bounds.top < viewport.top || bounds.bottom > viewport.bottom) {
      area.scrollTop += bounds.top - viewport.top - area.clientHeight * 0.25;
    }
  };
  // 실행 중 반복 묶음 머리에 «🔁 2/3» — 지금 몇 번째 도는지 (2026-12-11 GPT 평가 2번)
  window.syncLoopRounds = rep => {
    const want = new Map();
    if (Array.isArray(rep) && indexedSource === text.value) for (const [ln, i, n] of rep) {
      const span = loopSpans.filter(s => s.first <= ln && ln <= s.last).sort((a, b) => (a.last - a.first) - (b.last - b.first))[0];
      if (span) want.set(span.face, i + '/' + n);
    }
    for (const [face, badge] of roundBadges) if (!want.has(face) || !face.isConnected) { badge.remove(); roundBadges.delete(face); }
    for (const [face, label] of want) {
      let badge = roundBadges.get(face);
      if (!badge) { badge = element('span', '', 'loopRound'); badge.setAttribute('aria-live', 'polite'); face.append(badge); roundBadges.set(face, badge); }
      if (badge.textContent !== label) { badge.textContent = label; badge.title = '반복 ' + label.replace('/', '번째 / 모두 ') + '번'; }
    }
  };
  function render() {
    roundBadges.forEach(b => b.remove()); roundBadges.clear();
    indexedSource = null;
    closePicker();
    cancelMove();
    activeBlock = null;
    linkedBlock = null;
    area.replaceChildren();
    if (!nodes.some(node => !isLightSetup(node) && (node.kind !== 'text' || node.raw.trim()))) area.append(element('p','왼쪽 목록에서 블록 종류를 누르고 첫 동작을 골라요.', 'codeCanvasEmpty'));
    drawList(nodes, area);
  }
  function refresh() {
    syncEditorScope();
    if (!visible() || draft === text.value) return;
    if (draft !== null) {
      undo.length=redo.length=0;
      window.pouchHistory.clearRedo();
    }
    activeNode = null;
    draft = text.value;
    nodes = decode(draft);
    render();
  }
  function sync() {
    syncEditorScope();
    modes.hidden=!supportsBlocks()||text.readOnly;
    panel.hidden=!visible();
    const blocks = visible();
    if (document.body.classList.contains('codeCanvasAvailable') !== blocks) {
      document.body.classList.toggle('codeCanvasAvailable', blocks);
      window.dispatchEvent(new Event('studio:block-view'));
    }
    if (!blocks) { closePicker(); cancelMove(); }
    else window.clearLinkedLines?.();
    sourceBox.classList.toggle('blockSourceHidden', visible());
    for (const b of modes.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.editor === view));
    if (visible()) refresh();
  }
  for (const b of modes.querySelectorAll('button')) b.onclick = () => {
    const changed = view !== b.dataset.editor;
    view = b.dataset.editor;
    try { WorkStorage.setItem('robot_code_editor', view); } catch (_) {}
    sync();
    if (changed) window.dispatchEvent(new CustomEvent('studio:editor-change', { detail: view }));
    if (changed && view === 'text' && linkedBlock?.source === text.value)
      window.showLinkedLines?.(linkedBlock.first,linkedBlock.last);
  };
  window.clearCanvasRedo=()=>{redo.length=0;};
  window.applyCodeEditorText=source=>{
    if(!supportsBlocks()||text.readOnly)return false;
    syncEditorScope();
    textHistory=!visible();
    store(source);
    nodes=decode(source);
    activeNode=null;
    render();
    return true;
  };
  function restoreClip(fromPocket,reapply,canvasOnly=false) {
    const from=reapply?redo:undo, to=reapply?undo:redo;
    const canvasTime=supportsBlocks()&&!text.readOnly ? from.at(-1)?.at ?? -1 : -1;
    if (!canvasOnly && window.pouchHistory.time(reapply) > canvasTime && (visible() || fromPocket)) {
      const oldFocus=document.activeElement;
      window.pouchHistory.restore(reapply);
      if(!oldFocus?.isConnected)document.querySelector('#pouchList .pcClipFace, #pouchDock')?.focus();
      return true;
    }
    if (canvasTime<0) return false;
    const previous=from.pop();
    to.push({source:text.value,focus:document.activeElement?.dataset.blockFocus,at:window.nextClipHistoryStep()});
    store(previous.source, false);
    nodes = decode(previous.source);
    activeNode = null;
    render();
    announce.textContent=reapply?'코드 변경을 다시 적용했어요.':'이전 코드로 되돌렸어요.';
    const restored = previous.focus && area.querySelector('[data-block-focus="' + previous.focus + '"]');
    if (restored) {
      for (let parent = restored.parentElement; parent && parent !== area; parent = parent.parentElement) {
        if (parent.matches('.codeBundleDetails')) parent.open = true;
        if (parent.matches('.repeatInside[hidden]')) parent.parentElement.querySelector(':scope > .codeBlockRow > .clipRepeatToggle')?.click();
      }
      restored.focus();
    } else if(visible()&&!document.activeElement?.closest('#pouchBox')) area.querySelector('.clipSlotButton')?.focus();
    return true;
  }
  document.addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();      /* Ctrl+Z 되돌리기 · Ctrl+Shift+Z / Ctrl+Y 다시 하기 */
    if(!(event.ctrlKey||event.metaKey)||event.altKey||(key!=='z'&&key!=='y'))return;
    const redo=event.shiftKey||key==='y';
    const target=event.target;
    if(target.closest('#pocketCustomDraft')||document.querySelector('#pouchBox.editingMine'))return;      // 내 블록 만들기 칸에서 누른 Ctrl+Z 가 본 코드를 되돌리던 것 (Codex 전체 검토 #6)
    const fromPocket=Boolean(target.closest('#pouchBox'));
    if(!fromPocket&&!supportsBlocks())return;
    const inText=target===text&&textHistory&&text.value===draft;
    if(!inText&&target.closest('input,textarea,select,[contenteditable]'))return;
    if(!inText&&!fromPocket&&!['code','lab'].includes(document.body.dataset.mode))return;      // 코드 탭이면 3D 화면·왼쪽 칸을 누른 뒤에도 된다 (글 입력칸 안은 그 칸의 되돌리기)
    if(restoreClip(fromPocket,redo))event.preventDefault();
  });
  window.pouchStep=reapply=>restoreClip(true,Boolean(reapply));
  window.canvasHistory=reapply=>restoreClip(false,Boolean(reapply),true);
  function selectedBlock(target){
    if(!visible()||!['code','lab'].includes(document.body.dataset.mode)||document.querySelector('#pouchBox.editingMine'))return null;
    if(!(area.contains(target)||target===document.body))return null;
    if(target.closest?.('input,textarea,select,[contenteditable]'))return null;
    return target.closest?.('.codeBlock')||(activeBlock?.isConnected?activeBlock:null);
  }
  document.addEventListener('keydown',event=>{      // Delete 키 = 고른 블록의 × (2026-12-11 선생님) — 블록을 누른 뒤 포커스가 페이지로 빠져도
    if(event.key!=='Delete'||event.ctrlKey||event.altKey||event.metaKey||event.defaultPrevented)return;
    if(text.readOnly)return;
    const block=selectedBlock(event.target);
    const del=block&&[...block.querySelectorAll('.clipDelete')].find(b=>b.closest('.codeBlock')===block);
    if(del){event.preventDefault();del.click();}
  });
  document.addEventListener('keydown',event=>{      // 고른 블록 복사(Ctrl+C) · 복제(Ctrl+D)
    const key=event.key.toLowerCase();
    if(!(event.ctrlKey||event.metaKey)||event.altKey||event.shiftKey||event.defaultPrevented)return;
    if(key!=='c'&&key!=='d')return;
    if(window.getSelection()?.toString())return;
    const block=selectedBlock(event.target);
    if(!block)return;
    if(key==='c'){event.preventDefault();copyBlock(blockPositions.get(block));}
    else if(!text.readOnly){event.preventDefault();duplicateBlock(blockPositions.get(block));}
  });
  const canvasDragType = 'application/x-robot-canvas-block';
  const pouchDragType = 'application/x-robot-pouch-card';
  let draggedBlock = null, dropSlot = null;
  const flushIndent=code=>{      /* 반복 안쪽에서 꺼낸 코드의 앞 빈칸을 없앤다 */
    const rows=code.split('\n'), indent=Math.min(...rows.filter(row=>row.trim()).map(row=>/^[ \t]*/.exec(row)[0].length));
    return Number.isFinite(indent)?rows.map(row=>row.slice(indent)).join('\n').trimEnd():code;
  };
  function pocketCards(list, source){      /* 블록 → 주머니 카드 */
    const setup=source.split('\n').find(line=>stripInitializer.test(line));
    const flush=flushIndent;
    function pocketCard(node){
      const repeat=repeatOf(node), name={repeat:'반복',home:'기본 자세로 돌아가기'}[node.kind]||blockName(node);
      const during=duringOf(node);
      if(during)return {...window.makePouchCard(name,during.raw.trim()),group:'during',end:during.end,children:during.children.filter(hasContent).map(pocketCard)};
      const handler=handlerOf(node);
      if(handler)return {...window.makePouchCard(name,flush(handler.raw)),group:'input',
        close:handler.close.trim(),children:handler.children.filter(hasContent).map(pocketCard)};
      if(repeat) return {
        ...window.makePouchCard(name,'',repeatCount(repeat)),
        group:'repeat',
        children:repeat.children.filter(hasContent).map(pocketCard)
      };
      if(isComposite(node)) return {...window.makePouchCard(name,''),group:'custom',children:node.children.filter(hasContent).map(pocketCard)};
      if(node.kind==='pause' && !node.suffix.includes('//')) return window.makePouchCard(name,'basic.pause('+node.args[0]+')');
      const code=node.speed?originalClipCode(node):flush(encode(node.kind==='bundle'?node.children:[node]));
      const needsSetup=setup && !code.split('\n').some(line=>stripInitializer.test(line)) && /\bstrip\s*\.\s*(?:showColor|setBrightness)\s*\(/.test(noBlockCmt(code));
      const made=window.makePouchCard(name,(needsSetup?setup.trim()+'\n':'')+code,1,node.speed?.value), thumb=!node.speed&&poseThumb(node);
      return thumb?{...made,thumb}:made;
    }
    return list.map(pocketCard);
  }
  function saveToPouch(position, target){
    window.pouchInsertCard(pocketCards([position.node],text.value)[0],target);
  }
  /* 블록 여러 개로 이루어진 블록(꺼내 놓은 내 블록) — 안쪽 블록을 살려 둔다 */
  const isComposite=node=>node.kind==='bundle' && !node.speed && !window.robotClipLibrary.has(node.name) && !groupOf(node) &&
    node.children.some(child=>child.kind==='bundle'||child.kind==='repeat'||child.kind==='during') &&
    node.children.every(child=>child.kind!=='work'&&child.kind!=='home'&&(child.kind!=='text'||!child.raw.trim()));
  function saveBlock(position){
    const name=blockName(position.node);
    window.saveCodeAsMine(pocketCards([position.node],text.value),
      position.node.kind!=='bundle'||window.robotClipLibrary.has(name)||/^(동작( \d+)?|반복|쉬기|복귀|기본 자세 담기|표정·LED|불빛.*)$/.test(name)?'':name);
  }
  function blockCode(node){
    const setup=text.value.split('\n').find(line=>stripInitializer.test(line));
    const code=flushIndent(encode([node]));
    const needsSetup=setup && !code.split('\n').some(line=>stripInitializer.test(line)) &&
      /\bstrip\s*\.\s*(?:showColor|setBrightness)\s*\(/.test(noBlockCmt(code));
    return (needsSetup?setup.trim()+'\n':'')+code;
  }
  const afterSlot=position=>{
    if(!position)return null;
    const at=position.list.indexOf(position.node);
    return at<0?null:{list:position.list,index:at+1,path:position.path};
  };
  function selectPlaced(){
    const placed=document.activeElement?.closest?.('.codeBlock');
    if(placed&&area.contains(placed)&&blockPositions.has(placed))selectBlock(blockPositions.get(placed).node,placed);
  }
  async function writeClipboard(code){
    try{
      if(navigator.clipboard?.writeText){
        await navigator.clipboard.writeText(code);
        return true;
      }
    }catch(_){}
    const box=document.createElement('textarea');
    box.value=code;
    box.setAttribute('readonly','');
    box.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';
    document.body.append(box);
    const prev=document.activeElement;
    box.select();
    let ok=false;
    try{ok=document.execCommand('copy');}catch(_){}
    box.remove();
    if(prev?.isConnected)prev.focus({preventScroll:true});
    return ok;
  }
  let unsavedCopy=null;      /* 클립보드에 못 쓴 복사 — 다음 붙여넣기는 이걸 쓴다 (2026-12-11: 예전 «쉬기» 가 붙던 일) */
  const pasteText=copied=>{ const own=unsavedCopy; unsavedCopy=null; return own??copied; };
  async function copyBlock(position){
    if(!position)return false;
    const code=blockCode(position.node);
    const ok=await writeClipboard(code);
    unsavedCopy=ok?null:code;
    if(!ok){toast('블록을 복사했어요 — 이 화면에서 Ctrl+V 로 붙여요');return true;}
    toast(ok?'블록을 복사했어요 — 붙일 곳에서 오른쪽 단추 → 붙여넣기':'클립보드에 복사하지 못했어요.');
    return ok;
  }
  function duplicateBlock(position){
    if(!position||!visible()||text.readOnly)return false;
    const slot=afterSlot(position);
    if(!slot)return false;
    if(!window.placeOnCodeCanvas(blockCode(position.node),blockName(position.node),slot))return false;
    selectPlaced();
    toast('블록을 복제했어요.');
    return true;
  }
  const hasContent=node=>node.kind!=='text'||Boolean(node.raw.trim());
  const isRobotCode=list=>list.some(node=>node.kind==='bundle'?isRobotCode(node.children):node.kind!=='text');
  /* 이름표(// ▼) 없이 적힌 코드도 동작 블록으로 묶는다. 이미 묶인 블록·반복·혼자 있는 줄은 그대로 둔다 */
  function groupLoose(list, count={n:0}){
    const out=[];
    let run=[];      /* 맨 앞·맨 뒤의 쉬기·불빛은 따로 둔다 */
    const aside=node=>['pause','light','bright','matrix','neoanim'].includes(node.kind);
    const flush=()=>{
      const rest=run, tail=[];
      run=[];
      if(rest.filter(node=>node.kind==='work'||node.kind==='home').length<2){out.push(...rest);return;}
      while(aside(rest[0]))out.push(rest.shift());
      while(aside(rest.at(-1)))tail.unshift(rest.pop());
      const grouped=decode(window.groupSongExample({n:'',t:encode(rest)})), short=grouped.length<=12;      /* 긴 곡은 쉬기까지 떼면 블록이 너무 많아진다 */
      for(const node of grouped){
        const after=[];
        if(node.kind==='bundle'){
          if(short){
            while(node.children.length>1&&aside(node.children[0]))out.push(node.children.shift());
            while(node.children.length>1&&aside(node.children.at(-1)))after.unshift(node.children.pop());
          }
          const indent=/^[ \t]*/.exec(node.children[0]?.raw||'')[0];
          if(/^동작 \d+$/.test(node.name))node.name='동작 '+(++count.n);
          node.raw=indent+'// ▼ '+node.name+'\n';
          node.close=indent+'// ▲\n';
        }
        out.push(node,...after);
      }
      out.push(...tail);
    };
    for(const node of list){
      const group=groupOf(node);
      if(!group&&node.kind!=='bundle'&&node.kind!=='inputWait'&&!isLightSetup(node)){run.push(node);continue;}
      flush();
      if(group)group.children=groupLoose(group.children,count);
      out.push(node);
    }
    flush();
    return out;
  }
  const readPasted=source=>{
    const list=groupLoose(decode(String(source||'').replace(/\r\n?/g,'\n')));
    return isRobotCode(list)?list:[];
  };
  // 미션에서는 기본 동작 하나를 내부 Work 줄 수와 관계없이 한 블록으로 센다.
  window.countMissionBlocks = source => {
    const count = nodes => nodes.reduce((total, node) => {
      if (node.kind === 'text') return total;
      const group = groupOf(node);
      return total + 1 + (group ? count(group.children) : 0);
    }, 0);
    return count(decode(source));
  };
  window.codeToPouchCards=source=>pocketCards(readPasted(source).filter(node=>!isLightSetup(node)&&hasContent(node)),String(source||''));
  const notCode=()=>toast('로봇 코드를 찾지 못했어요. Work(…) 나 basic.pause(…) 가 있는 코드를 복사해 주세요.');
  function pasteOnCanvas(source,target){
    const list=readPasted(source);
    if(!list.length){notCode();return false;}
    const count=list.filter(node=>!isLightSetup(node)&&hasContent(node)).length;
    if(!window.placeOnCodeCanvas(encode(list),'붙여넣은',target))return false;
    toast('코드를 블록 '+count+'개로 바꿔 넣었어요.');
    return true;
  }
  document.addEventListener('paste',event=>{
    if(event.defaultPrevented||!visible()||text.readOnly||!event.clipboardData)return;
    if(event.target.closest?.('input,textarea,select,[contenteditable]')||window.getSelection()?.toString())return;
    const block=selectedBlock(event.target);
    if(!block&&!area.contains(event.target))return;
    event.preventDefault();
    const slot=block?afterSlot(blockPositions.get(block)):undefined;
    if(pasteOnCanvas(pasteText(event.clipboardData.getData('text/plain')),slot)&&block)selectPlaced();
  });
  window.copyDraggedClipToPouch = index => {
    if (!draggedBlock?.isConnected) return false;
    saveToPouch(blockPositions.get(draggedBlock), index);
    return true;
  };
  window.codePouchClipInfo = code => {
    const parts = decode(code).filter(node => !isLightSetup(node));
    if (parts.length !== 1) return null;
    const repeat = repeatOf(parts[0]);
    if (repeat) return {detail:repeatCount(repeat) + '회', kind:'repeat'};
    const clip = parts[0];
    if (clip.kind === 'matrix') return {detail:clip.matrix.label,kind:'matrix'};
    if (clip.kind === 'neoanim') return {detail:neoAnimDetail(clip.neoanim),kind:'neoanim'};
    if (clip.kind === 'pause') return {detail:Number(clip.args[0]) / 1000 + '초', kind:'pause'};
    if (clip.kind === 'bright') return {detail:'밝기 ' + Number(clip.args[0]), kind:'bright'};
    if (clip.kind === 'light') {
      const color = hexColor(clip);
      return {detail:window.NeoPalette?.colors.find(([, value]) => color === value)?.[0] || color, kind:'light', color};
    }
    return null;
  };
  window.placeSpeedClip = (name, source, speed, target) => {
    if (!visible() || text.readOnly) return false;
    const lines = source.split('\n'), setup = lines.find(line => stripInitializer.test(line));
    const base = lines.filter(line => !stripInitializer.test(line)).join('\n').trimEnd();
    const destination = canvasTarget(target);
    return addClip(destination,()=>{
      const clip = namedBundle(name,decode(window.scaleClipText(base,speed)),'');
      clip.setup=setup;
      speedHeader(clip,speed,base);
      return clip;
    });
  };
  window.placeOnCodeCanvas = (source, name, target, inheritColor = false) => {
    if (!visible() || text.readOnly) return false;
    const incoming = decode(source), setup = incoming.find(isLightSetup);
    const clips = incoming.filter(node => node !== setup);
    if (!clips.length) return false;
    const first = clips[0];
    const {list, index, path} = target==='end' ? {list:nodes, index:nodes.length, path:[]} : canvasTarget(target);
    if(inheritColor&&clips.length===1)inheritNeoColor(clips[0],path,index);
    insertClips(list,index,clips);
    closeLegacyBundles(list);
    if (setup) ensureSetup(setup.raw.trim());
    activeNode = keepRepeat; keepRepeat = null;
    commitClip(name + ' 클립을 놓았어요.', first);
    if(target==='end') area.scrollTop=area.scrollHeight;
    return true;
  };
  function clearDrop() {
    dropSlot?.classList.remove('dropHere');
    dropSlot = null;
  }
  function placement(event) {
    const direct = event.target.closest('.codeClipSlot');
    if (direct) return clipSlots.get(direct);
    const block = event.target.closest('.codeBlock');
    const row = block?.querySelector(':scope > .codeBlockRow');
    if (row && event.target.closest('.codeBlockItems') === block.parentElement) {
      const bounds = row.getBoundingClientRect();
      const slot = event.clientY < bounds.top + bounds.height / 2 ? block.previousElementSibling : block.nextElementSibling;
      return clipSlots.get(slot);
    }
    const ordered = event.target.closest('.codeBlockItems') || area.querySelector(':scope > .codeBlockItems');
    const slots = [...ordered.children].filter(child => clipSlots.has(child));
    const closest = slots.reduce((best, slot) =>
      Math.abs(slot.getBoundingClientRect().top - event.clientY) < Math.abs(best.getBoundingClientRect().top - event.clientY) ? slot : best, slots[0]);
    return clipSlots.get(closest);
  }
  area.addEventListener('dragstart', event => {
    const face = event.target.closest('.codeBlockFace[draggable="true"]');
    if (!face || !visible() || text.readOnly) return;
    draggedBlock = face.closest('.codeBlock');
    draggedBlock.classList.add('moving');
    event.dataTransfer.effectAllowed = 'copyMove';
    event.dataTransfer.setData(canvasDragType, 'block');
  });
  function dragSource(event) {
    const {types} = event.dataTransfer;
    if (draggedBlock?.isConnected && types.includes(canvasDragType)) return blockPositions.get(draggedBlock);
    return types.includes(pouchDragType) || types.includes(choiceDragType) ? null : undefined;
  }
  area.addEventListener('dragover', event => {
    const moving = dragSource(event);
    if (moving === undefined) return;
    const target = placement(event);
    if (!canDrop(moving, target)) { clearDrop(); return; }
    event.preventDefault();
    event.dataTransfer.dropEffect = moving ? 'move' : 'copy';
    if (dropSlot === target.element) return;
    clearDrop();
    dropSlot = target.element;
    dropSlot.classList.add('dropHere');
  });
  area.addEventListener('dragleave', event => {
    if (!area.contains(event.relatedTarget)) clearDrop();
  });
  area.addEventListener('drop', event => {
    const moving = dragSource(event);
    if (moving === undefined) return;
    event.preventDefault();
    const target = placement(event);
    clearDrop();
    if (!canDrop(moving, target)) return;
    if (moving) moveClip(moving, target);
    else if (event.dataTransfer.types.includes(choiceDragType) && draggedChoice) addClip(target, draggedChoice);
    else window.placeDraggedPouchCard?.(target);
  });
  document.addEventListener('dragend', () => {
    clearDrop();
    draggedBlock?.classList.remove('moving');
    draggedBlock = null;
    draggedChoice = null;
    picker?.menu.classList.remove('draggingChoice');
  });
  document.addEventListener('pointerdown', event => {
    if (picker && !picker.menu.contains(event.target) && !picker.anchor.contains(event.target)) closePicker();
  });
  panel.addEventListener('keydown', event => {
    const face = event.target.closest('.codeBlockFace');
    if (face && event.altKey && ['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const position = blockPositions.get(face.closest('.codeBlock'));
      const up = event.key === 'ArrowUp';
      const adjacent = up ? position.block.previousElementSibling?.previousElementSibling : position.block.nextElementSibling?.nextElementSibling;
      const target = clipSlots.get(up ? adjacent?.previousElementSibling : adjacent?.nextElementSibling);
      if (!moveClip(position, target))
        announce.textContent = event.key === 'ArrowUp' ? '이미 맨 위에 있어요.' : '이미 맨 아래에 있어요.';
    } else if (face && ['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const visibleFaces = [...area.querySelectorAll('.codeBlockFace')].filter(item => item.getClientRects().length);
      const offset = event.key === 'ArrowUp' ? -1 : 1;
      visibleFaces[visibleFaces.indexOf(face) + offset]?.focus();
    }
    if (event.key === 'Escape' && (picker || keyboardMove)) {
      event.preventDefault();
      closePicker(true);
      cancelMove(true);
    }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      document.getElementById(document.body.dataset.mode==='show'?'edPlay':'pRun').click();
    }
  });
  let clearMenu=null;
  function closeClearMenu(focus=false){
    if(!clearMenu)return;
    const {node,anchor}=clearMenu;
    clearMenu=null;
    node.remove();
    if(focus&&anchor.isConnected)anchor.focus({preventScroll:true});
  }
  function textEditCommands(){
    const {value,selectionStart:start,selectionEnd:end}=text;
    const selected=value.slice(start,end);
    const mode=document.body.dataset.mode;
    const replace=next=>{
      if(text.readOnly||text.value!==value||document.body.dataset.mode!==mode)return;
      const source=value.slice(0,start)+next+value.slice(end);
      if(!window.applyCodeEditorText(source)){
        text.setRangeText(next,start,end,'end');
        text.dispatchEvent(new Event('input',{bubbles:true}));
      }
      text.setSelectionRange(start+next.length,start+next.length);
    };
    const copy=async ()=>{
      try{await navigator.clipboard.writeText(selected);return true;}
      catch(_){return document.execCommand('copy');}
    };
    return [
      ['잘라내기',async()=>{if(await copy())replace('');},Boolean(selected)&&!text.readOnly],
      ['복사',copy,Boolean(selected)],
      ['📋 붙여넣기',async()=>{
        try{replace(await navigator.clipboard.readText());}
        catch(_){toast('Ctrl+V로 붙여넣어 주세요.');}
      },!text.readOnly],
      ['모두 선택',()=>text.select(),Boolean(value)]
    ];
  }
  /* 클립보드에 넣을 코드가 없으면 «붙여넣기» 를 회색으로 끈다.
     브라우저가 클립보드 읽기를 아직 허락받지 않았으면 메뉴를 열 때마다 묻게 되므로 그때는 켜 둔다 */
  const codeLike=/\/\/|\b(?:for|while|if|let|const|var|function|await)\b|\w\s*\(|^[\s\d.,+\-*\/(){};=<>]+$/;
  async function checkPaste(item,scope){
    try{
      if((await navigator.permissions.query({name:'clipboard-read'})).state!=='granted')return;
      const copied=await navigator.clipboard.readText();
      const usable=Boolean(copied.trim())&&(isRobotCode(decode(copied.replace(/\r\n?/g,'\n')))||(scope==='text'&&codeLike.test(copied)));
      item.disabled=!usable;
      item.title=usable?'':'복사해 둔 코드가 없어요';
    }catch(_){}
  }
  function openClearMenu(event,scope){
    const pouch=scope==='pouch', textMode=scope==='text';
    const clear=pouch ? window.pouchCardActions.clear : ()=>window.clearStudioCode();
    const card=pouch?window.pouchCardActions.target(event):null;
    const canClear=pouch ? window.pouchCardActions.canClear(card) : !text.readOnly&&Boolean(text.value);
    const slot=scope==='canvas'&&event.type!=='keydown'?placement(event):undefined;
    const block=scope==='canvas'?event.target.closest('.codeBlock'):null;
    event.preventDefault();
    closeClearMenu();
    closePicker();
    const anchor=textMode?text:
      (event.target.closest('button')||document.getElementById(pouch?'pouchTray':'codeBlockList'));
    const node=element('div','','codeClearMenu');
    node.setAttribute('role','menu');
    node.tabIndex=-1;
    node.setAttribute('aria-label',textMode?'여러 줄 입력 메뉴':'코드 주머니 메뉴');
    const commands=textMode?textEditCommands():[['📋 붙여넣기',async()=>{
      let copied;
      try{copied=await navigator.clipboard.readText();}
      catch(_){ if(!pouch&&unsavedCopy){pasteOnCanvas(pasteText(''),slot);return;} toast('Ctrl+V로 붙여넣어 주세요.');return;}
      if(!pouch)copied=pasteText(copied);
      if(pouch)window.pouchCardActions.paste(copied,card);
      else pasteOnCanvas(copied,slot);
    },pouch||!text.readOnly]];
    if(card?.card){
      commands.unshift(['복사',()=>window.pouchCardActions.copy(card),true]);
      if(!window.pouchCardActions.editing())commands.unshift(['🧩 내 블록으로 저장',()=>window.pouchCardActions.saveMine(card),true]);
    }
    if(block){
      const position=blockPositions.get(block);
      commands.unshift(
        ['🧩 내 블록으로 저장',()=>saveBlock(position),true],
        ['📋 복사',()=>copyBlock(position),true],
        ['⧉ 복제하기',()=>duplicateBlock(position),!text.readOnly]
      );
      if(replaceActions.has(block))commands.unshift(['🔁 동작 바꾸기',replaceActions.get(block),!text.readOnly]);
    }
    commands.push(['모두 지우기',clear,canClear]);
    for(const [label,action,enabled] of commands){
      const item=button(label,()=>{closeClearMenu(true);action();});
      item.setAttribute('role','menuitem');
      item.disabled=!enabled;
      node.append(item);
      if(enabled&&label.includes('붙여넣기'))checkPaste(item,scope);
    }
    document.body.append(node);
    clearMenu={node,anchor};
    const keyboard=event.type==='keydown'||(!event.clientX&&!event.clientY);
    const bounds=anchor.getBoundingClientRect();
    const x=keyboard?bounds.left:event.clientX, y=keyboard?bounds.bottom:event.clientY;
    node.style.left=Math.min(Math.max(4,x),innerWidth-node.offsetWidth-4)+'px';
    node.style.top=Math.min(Math.max(4,y),innerHeight-node.offsetHeight-4)+'px';
    const usable=()=>[...node.querySelectorAll('button:not(:disabled)')];
    if(textMode&&!keyboard){      /* 마우스로 연 입력창 메뉴: 초점을 입력창에 두어 «모두 선택» 한 파란 표시가 사라지지 않게 (2026-12-10 선생님) */
      node.addEventListener('mousedown',down=>down.preventDefault());
      const esc=key=>{ if(!clearMenu||clearMenu.node!==node){text.removeEventListener('keydown',esc,true);return;} if(key.key==='Escape'){key.preventDefault();closeClearMenu(true);} };
      text.addEventListener('keydown',esc,true);
    }else (usable()[0]||node).focus({preventScroll:true});
    node.onkeydown=key=>{
      if(key.key==='Escape'){key.preventDefault();closeClearMenu(true);return;}
      if(key.key==='Tab'){closeClearMenu(true);return;}
      const items=usable(), index=items.indexOf(document.activeElement);
      const next={ArrowDown:index+1,ArrowUp:index-1,Home:0,End:items.length-1}[key.key];
      if(next!=null&&items.length){
        key.preventDefault();
        items[(next+items.length)%items.length].focus();
      }
    };
  }
  area.tabIndex=-1;
  for(const [region,scope] of [[text,'text'],[area,'canvas'],[document.getElementById('pouchTray'),'pouch'],[document.getElementById('pocketDraftItems'),'pouch']]){
    region.addEventListener('contextmenu',event=>{
      if(event.shiftKey)return;
      if(scope!=='text'&&event.target.closest('input,textarea,select,[contenteditable]'))return;
      openClearMenu(event,scope);
    });
    region.addEventListener('keydown',event=>{
      if(event.key!=='ContextMenu'&&!(event.shiftKey&&event.key==='F10'))return;
      if(scope!=='text'&&event.target.closest('input,textarea,select,[contenteditable]'))return;
      openClearMenu(event,scope);
    });
  }
  document.addEventListener('pointerdown',event=>{
    if(clearMenu&&!clearMenu.node.contains(event.target))closeClearMenu();
  },true);
  window.addEventListener('resize',()=>closeClearMenu());
  text.addEventListener('input', () => {
    if(applying)return;
    syncEditorScope();
    textHistory=false;
    if(visible())refresh();
    else if(text.value!==draft){
      undo.length=redo.length=0;
      window.pouchHistory.clearRedo();
    }
  });
  const observer=new MutationObserver(()=>{closeClearMenu();sync();});
  observer.observe(document.body,{attributes:true,attributeFilter:['data-mode']});
  observer.observe(text,{attributes:true,attributeFilter:['readonly','data-studio-clip']});
  sync();
})();

})();
