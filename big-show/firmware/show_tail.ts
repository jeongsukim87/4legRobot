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
strip.setBrightness(20)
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
