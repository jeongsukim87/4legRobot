/* ========================================================================== */
/* 공연 진행                                                                    */
/* ========================================================================== */
function 구간(ms: number) {
    늦음 = Math.max(늦음, input.runningTime() - 시작시각 - ms)
    while (input.runningTime() - 시작시각 < ms) {
        basic.pause(Math.max(1, Math.min(20, ms - (input.runningTime() - 시작시각))))
    }
}
/* 멈춤 = 다시 켜기. 어떤 줄을 하고 있든 바로 멈추고 기본 자세로 돌아와요. */
function 멈춤() {
    if (상태 >= 2 || 실시간) { control.reset() }
    if (손보는중()) { 자세그만() }
    대기 = false
}
function 내비트(표: number) {
    return (표 >> (로봇번호 - 1)) & 1
}
function 준비(번호: number, 남은: number) {
    if (상태 != 1 || 대기 || 참여 == 0 || 자세요청 > 0 || 손보는중() || 번호 < 1 || 번호 > 곡개수) { return }
    초기점등 = 0
    곡번호 = 번호
    시작시각 = input.runningTime() + 남은
    마지막수신 = input.runningTime()
    대기 = true
}

/* 서보판은 배터리로 켜져요. USB 로 먼저 켠 로봇은 그때 서보판이 꺼져 있어서, 배터리를 켜도 서보판이 잠들어 있어요. */
/* 잠든 서보판을 찾으면 지금 자세의 각도를 먼저 적어 준 뒤 깨워요 — 가운데(90도)로 튀지 않고 바로 자세를 잡아요. */
const 서보판 = 0x6A
let 서보판본때 = 0
function 서보판쓰기(칸: number, 값: number) {
    const b = control.createBuffer(2)
    b[0] = 칸
    b[1] = 값
    return pins.i2cWriteBuffer(서보판, b)
}
function 서보판깨우기() {
    const b = control.createBuffer(1)
    b[0] = 0
    if (pins.i2cWriteBuffer(서보판, b) != 0) { return }                      // 아직 배터리가 꺼져 있어요
    if ((pins.i2cReadBuffer(서보판, 1)[0] & 16) == 0) { return }             // 벌써 깨어 있어요
    if (서보판쓰기(0xFE, 0x85) != 0) { return }                               // 1초에 50번
    전부쓰기 = true
    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)
    전부쓰기 = false
    서보판쓰기(0, 1)
}

function 번호표시() {
    led.stopAnimation()
    if (로봇번호 < 10) {
        basic.showNumber(로봇번호)
        return
    }
    basic.clearScreen()
    if (로봇번호 == 10) {
        for (let y = 0; y < 5; y++) {
            led.plot(0, y)
            led.plot(2, y)
            led.plot(4, y)
        }
        led.plot(3, 0)
        led.plot(3, 4)
        return
    }
    for (let i = 0; i < Math.idiv(로봇번호, 10); i++) {
        led.plot(0, i)
    }
    for (let i = 0; i < 로봇번호 % 10; i++) {
        led.plot(Math.idiv(i, 5) + 3, i % 5)
    }
}

/* [스튜디오 조종기] 기능 A~G(9~15) = 넣어 둔 1~7번 곡. 지금 쓰는 조종기 프로그램 그대로 시작할 수 있어요. */
radio.onReceivedNumber(function (받은수) {
    if (받은수 >= 9 && 받은수 <= 15 && !대기 && !실시간) { 시계받음 = false; 준비(받은수 - 8, 0) }
})
input.onButtonPressed(Button.AB, function () { if (상태 == 3 || 실시간) { 나만멈춤() } else { 멈춤() } })

실시간비우기()
strip.configure(15)              // 네 핀(P1·P2·P8·P13) 모두 켜요
strip.setBrightness(40)
strip.showColor(0)
if (!(팀번호 >= 0 && 팀번호 <= 50)) { 팀번호 = 0 }
radio.setGroup(4 * 팀번호)
radio.setTransmitPower(7)
보정값읽기()
복귀()
strip.showColor(neopixel.rgb(255, 0, 0))
초기점등 = 2
const 점등시각 = input.runningTime()
// 늦게 연결된 막대에 같은 색을 다시 보내요. 켤 때의 0.7초 대기와 실제 USB 보정은 구분해요.
control.inBackground(function () {
    for (let i = 0; i < 2; i++) {
        basic.pause(i == 0 ? 200 : 300)
        if (초기점등 != 2 || 손본때 >= 점등시각) { break }
        strip.show()
    }
    초기점등 = 0
})
번호표시()
손본때 = input.runningTime() - 3300      // 켜자마자 0.7초는 공연 신호를 기다리게 해요 — 방금 프로그램을 넣어 손에 들고 있을 수 있어요
상태 = 1

basic.forever(function () {
    // 동작 밖에서 누른 A+B가 다음 보정이나 곡을 막지 않게 해요.
    정지요청 = false
    if (대기 && input.runningTime() >= 시작시각) {
        대기 = false
        상태 = 2
        늦음 = 0
        마지막수신 = input.runningTime()
        basic.clearScreen()
        strip.configure(15)
        strip.setBrightness(40)
        곡실행(곡번호)
        neoStop()
        복귀()
        상태 = 1
        번호표시()
    } else if (실시간) {
        if (상태 != 3) { basic.clearScreen() }
        while (실시간) { 실시간한번() }
        neoStop()
        matrixFinish(true)
        if (정지요청) {
            정지요청 = false
            복귀()
        }
    } else if (상태 == 3) {
        상태 = 1
        번호표시()
    } else if (자세요청 > 0) {
        자세로()
    } else if (!대기 && input.runningTime() - 서보판본때 > 300) {
        서보판본때 = input.runningTime()
        서보판깨우기()
    }
    basic.pause(5)
})
/* 무선이 5초 끊기면 혼자 계속 움직이지 않게 멈춰요 */
control.inBackground(function () {
    while (true) {
        basic.pause(200)
        if (상태 == 2 && 시계받음 && input.runningTime() - 마지막수신 > 5000) { 멈춤() }
    }
})
