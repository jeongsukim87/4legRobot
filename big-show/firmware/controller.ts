/* ========================================================================== */
/* 빅 공연 조종기 — 컴퓨터에 USB 로 꽂아 두는 마이크로비트(V2)예요. 로봇에는 넣지 않아요. */
/*  · 컴퓨터가 준 동작을 무선으로 뿌리고, 로봇들의 보고를 컴퓨터에 전해요.           */
/*  · 0.25초마다 «지금 곡 시각» 을 알려 로봇들의 시계를 맞춰요.                     */
/*  · A = 재생/멈춤, B = 다음 곡, A+B = 비상 멈춤 (컴퓨터가 멈춰 있어도 돼요)        */
/* ========================================================================== */
let 보낼칸: Buffer[] = []
let 다시칸: Buffer[] = []      // 한 번 더 보낼 것
let 다시때: number[] = []
let 시계 = control.createBuffer(19)
let 시작 = 0                  // 곡 시각 0 이 되는 내 시계 값
let 흐름 = false
let 시계때 = 0
let 시계번 = 0
let 마지막글 = 0
let 보낸때 = 0
let 멈춤남음 = 0
let 받은글 = ""
let 그룹 = -1                 // 컴퓨터가 팀 번호를 알려 줄 때까지는 동작을 뿌리지 않아요 (옆 반 로봇이 움직이지 않게)

function 글자값(c: number) { return c < 58 ? c - 48 : c - 55 }
/* 16진수 38글자 + 확인값 2글자 → 19바이트. 글자가 빠졌으면 빈 것 */
function 풀기(글: string, 처음: number): Buffer {
    if (글.length != 처음 + 40) { return null }
    const b = control.createBuffer(19)
    let 합 = 0
    for (let i = 0; i < 20; i++) {
        const v = 글자값(글.charCodeAt(처음 + i * 2)) * 16 + 글자값(글.charCodeAt(처음 + i * 2 + 1))
        if (i < 19) { b[i] = v; 합 = (합 * 7 + v) & 255 } else if (v != 합) { return null }
    }
    return b
}
const 자 = "0123456789ABCDEF"
function 싸기(b: Buffer): string {
    let 글 = ""
    for (let i = 0; i < b.length; i++) { 글 = 글 + 자.charAt(b[i] >> 4) + 자.charAt(b[i] & 15) }
    return 글
}
function 비상멈춤() {
    보낼칸 = []
    다시칸 = []
    다시때 = []
    흐름 = false
    시계 = control.createBuffer(19)
    멈춤남음 = 20
}
function 한줄(글: string) {
    const c = 글.charAt(0)
    마지막글 = input.runningTime()
    if (c == "P") {
        const b = 풀기(글, 1)
        if (b && 멈춤남음 == 0) { 보낼칸.push(b) }
    } else if (c == "C") {
        /* C<시작 시각 12글자><시계 틀> */
        const b = 풀기(글, 13)
        const s = parseFloat(글.substr(1, 12))
        if (b && 멈춤남음 == 0 && (s >= 0 || s < 0)) {
            const 새것 = b[0] != 시계[0] || (b[12] & 11) != (시계[12] & 11)
            if (b[0] != 시계[0]) { 보낼칸 = []; 다시칸 = []; 다시때 = [] }
            시계 = b
            시작 = s
            흐름 = (b[12] & 1) == 1
            if (새것) { 시계때 = 0 }
        }
    } else if (c == "T") {
        serial.writeLine("T," + 글.substr(1) + "," + input.runningTime())
    } else if (c == "G") {
        const g = parseFloat(글.substr(1))
        if (g >= 0 && g <= 255 && g != 그룹) { 그룹 = g; radio.setGroup(g) }
    } else if (c == "S") {
        비상멈춤()
    } else if (c == "H") {
        serial.writeLine("H,BIGSHOW,1," + input.runningTime())
    }
}
function 시계보내기(지금: number) {
    if (흐름) {
        const ms = Math.max(0, 지금 - 시작 + 10000)
        시계[1] = ms & 255
        시계[2] = (ms >> 8) & 255
        시계[3] = (ms >> 16) & 255
    }
    시계번 += 1
    시계[12] = (시계[12] & 11) | (시계번 % 2 == 0 ? 4 : 0)
    if (시계[0] == 0) { 시계[0] = 192 }
    radio.sendBuffer(시계)
}
radio.onReceivedBuffer(function (b) {
    if (b.length == 19 && (b[0] >> 6) == 3 && (b[0] & 3) == 1) { serial.writeLine("R," + 싸기(b) + "," + radio.receivedPacket(RadioPacketProperty.SignalStrength)) }
})
input.onButtonPressed(Button.A, function () { serial.writeLine("B,A") })
input.onButtonPressed(Button.B, function () { serial.writeLine("B,B") })
input.onButtonPressed(Button.AB, function () { 비상멈춤(); serial.writeLine("B,AB") })

serial.redirectToUSB()
serial.setBaudRate(BaudRate.BaudRate115200)
serial.setRxBufferSize(250)
serial.setTxBufferSize(200)
radio.setGroup(0)
radio.setTransmitPower(7)
basic.showIcon(IconNames.Yes)
serial.writeLine("H,BIGSHOW,1," + input.runningTime())      // 방금 켜졌어요 — 컴퓨터가 팀 번호와 시계를 다시 알려 줘요

/* «무한 반복» 은 한 바퀴마다 20ms 를 쉬어서 1초에 47개밖에 못 뿌려요. 동작이 빽빽한 곡에서는 모자라서 직접 돌려요 */
function 한바퀴() {
    받은글 = 받은글 + serial.readString()
    let n = 받은글.indexOf("\n")
    while (n >= 0) {
        한줄(받은글.substr(0, n))
        받은글 = 받은글.substr(n + 1)
        n = 받은글.indexOf("\n")
    }
    if (받은글.length > 200) { 받은글 = "" }
    const 지금 = input.runningTime()
    /* 컴퓨터가 2.5초 조용하면(창이 닫힘·USB 빠짐) 로봇도 하던 동작까지만 하고 서요 */
    if (흐름 && 지금 - 마지막글 > 2500) { 흐름 = false; 시계[12] = 0; 보낼칸 = []; 다시칸 = []; 다시때 = [] }
    if (지금 - 보낸때 >= 8) {
        보낸때 = 지금
        if (멈춤남음 > 0) {
            const b = control.createBuffer(19)
            b[0] = 194
            radio.sendBuffer(b)
            멈춤남음 -= 1
            basic.pause(50)
        } else if (그룹 < 0) {
            보낼칸 = []
        } else if (지금 >= 시계때) {
            시계때 = 지금 + 250
            시계보내기(지금)
            led.toggle(4, 0)
        } else if (보낼칸.length > 0) {
            const b = 보낼칸.shift()
            radio.sendBuffer(b)
            다시칸.push(b)
            다시때.push(지금 + 60)
        } else if (다시때.length > 0 && 지금 >= 다시때[0]) {
            다시때.shift()
            radio.sendBuffer(다시칸.shift())
        }
    }
}
control.inBackground(function () {
    while (true) {
        한바퀴()
        basic.pause(3)
    }
})
