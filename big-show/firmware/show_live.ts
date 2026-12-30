/* ========================================================================== */
/* 실시간 공연 — 컴퓨터에 꽂은 조종기가 보내는 동작을 받아요 (docs/메시지.md)        */
/*  · 동작은 «몇 도 움직여라» 가 아니라 «이 시각에 이 자세로 가라» 예요.             */
/*    그래서 하나를 놓쳐도 다음 동작에서 저절로 제자리를 찾아요.                     */
/*  · 1~2초 먼저 받아 두었다가 정해진 시각에 Work 로 움직여요.                      */
/* ========================================================================== */
let 판 = 0                  // 지금 받는 공연 번호. 다시 시작하거나 자리를 옮기면 바뀌어요
let 실시간 = false
let 동작칸: Buffer[] = []   // 아직 하지 않은 동작 (시각 순서)
let 불빛칸: Buffer[] = []
let 받은번호: number[] = []
let 그림칸 = [0, 0, 0, 0, 0]
let 끝번호 = 0              // 조종기가 지금까지 보낸 개수
let 한번호 = 0              // 마지막으로 한 동작
let 건너뜀 = 0
let 답할시각 = 0
let 쉼 = false              // 로봇의 A+B 로 멈추면, 컴퓨터에서 «깨우기» 를 누를 때까지 쉬어요

function 둘(b: Buffer, i: number) { return b[i] + (b[i + 1] << 8) }
function 넷(b: Buffer, i: number) { return 둘(b, i) + (b[i + 2] << 16) + (b[i + 3] << 24) }
function 시각읽기(b: Buffer) { return 둘(b, 4) * 4 - 2000 }
function 번호읽기(b: Buffer) { return b[1] + ((b[2] & 15) << 8) }

function 넣기(칸: Buffer[], b: Buffer) {
    칸.push(b)
    let i = 칸.length - 1
    /* 시각이 같으면 번호 순서대로 — 그림 조각이 «그림 시작» 보다 늦게 와도 먼저 해요 */
    while (i > 0 && (시각읽기(칸[i - 1]) > 시각읽기(b) || (시각읽기(칸[i - 1]) == 시각읽기(b) && 번호읽기(칸[i - 1]) > 번호읽기(b)))) {
        칸[i] = 칸[i - 1]
        i -= 1
    }
    칸[i] = b
}
function 실시간비우기() {
    동작칸 = []
    불빛칸 = []
    받은번호 = []
    for (let i = 0; i < 64; i++) { 받은번호.push(0) }
    한번호 = 0
}

/* 목표 자세까지 남은 만큼을 셈해서 스튜디오의 Work 로 움직여요 */
function 실시간동작(b: Buffer, 늦은: number) {
    delay = (b[0] & 1) == 1 ? 25 : 20
    let 단계 = b[6]
    /* 조금 늦었으면 조금 빨리 끝내 따라잡아요 (원래의 절반보다 빨라지지는 않게) */
    if (늦은 > 20) { 단계 = Math.max(Math.idiv(단계 + 1, 2), 단계 - Math.idiv(늦은, delay + 5)) }
    const 위 = b[3] + ((b[2] & 240) << 4)
    const d: number[] = []
    for (let i = 0; i < 12; i++) {
        d.push(보정값[i] + b[7 + i] + ((위 >> i) & 1) * 256 - 256 - WorkLst[i])
    }
    /* 긴 동작은 1초쯤씩 나눠서 해요. 그 사이에 멈춤이 오거나 무선이 끊기면 거기서 서요 (걸리는 시간은 같아요) */
    const 번 = Math.max(1, Math.idiv(단계 + 1 + 29, 30))
    let 남은 = 단계 + 1 - 번
    const 이판 = 판
    for (let k = 번; k > 0; k--) {
        if (k < 번 && (!실시간 || 판 != 이판 || input.runningTime() - 마지막수신 > 3000)) { return }
        const 이번 = k == 1 ? 남은 : Math.idiv(남은, k)
        const 몫 = k == 1 ? 1 : 이번 / 남은
        Work(d[0] * 몫, d[1] * 몫, d[2] * 몫, d[3] * 몫, d[4] * 몫, d[5] * 몫, d[6] * 몫, d[7] * 몫, d[8] * 몫, d[9] * 몫, d[10] * 몫, d[11] * 몫, 이번)
        for (let i = 0; i < 12; i++) { d[i] -= d[i] * 몫 }
        남은 -= 이번
    }
}
function 실시간불빛(b: Buffer) {
    const 종류 = b[2] >> 4
    if (종류 == 0) {
        strip.configure(b[6])
    } else if (종류 == 1) {
        strip.showColor(neopixel.rgb(b[6], b[7], b[8]), false, b[9])
    } else if (종류 == 2) {
        불빛밝기(b[6], b[7])
    } else if (종류 == 3) {
        neoStart(b[6], b[7], b[8], b[9], 둘(b, 10) + (b[12] << 16), b[13])
    } else if (종류 == 4) {
        for (let i = 0; i < 3; i++) { if (b[6] + i < 5) { 그림칸[b[6] + i] = 넷(b, 7 + i * 4) } }
    } else if (종류 == 5) {
        그림칸[0] = 넷(b, 12)
        matrixStart(둘(b, 6), 그림칸.slice(0, b[11]), 둘(b, 8) + (b[10] << 16))
    } else if (종류 == 6) {
        matrixFinish(true)
    }
}
function 실시간한번() {
    if (input.runningTime() - 마지막수신 > 3000) { 실시간 = false; return }
    상태 = 3
    const 때 = input.runningTime() - 시작시각
    /* 다음 동작을 할 때가 벌써 됐으면 앞의 것은 건너뛰고 이어가요 */
    while (동작칸.length > 1 && 시각읽기(동작칸[1]) <= 때) {
        동작칸.shift()
        건너뜀 += 1
    }
    if (동작칸.length > 0 && 시각읽기(동작칸[0]) <= 때) {
        const b = 동작칸.shift()
        const 늦은 = 때 - 시각읽기(b)
        늦음 = Math.max(늦음, 늦은)
        한번호 = 번호읽기(b) + 1
        실시간동작(b, 늦은)
    } else {
        basic.pause(동작칸.length > 0 ? Math.max(1, Math.min(5, 시각읽기(동작칸[0]) - 때)) : 5)
    }
}

/* 쉬다가 다시 함께할 때, 쉬는 동안 지나간 동작은 하지 않아요 */
function 지난것버리기() {
    const 때 = input.runningTime() - 시작시각
    while (동작칸.length > 0 && 시각읽기(동작칸[0]) < 때 - 1000) { 한번호 = 번호읽기(동작칸.shift()) + 1 }
}
function 나만멈춤() {
    쉼 = true
    실시간 = false
    정지요청 = true      // Work 가 하던 단계에서 바로 멈춰요
}

/* 0.25초마다 오는 시계: 곡 시각 · 역할 · 참여. 방금 켠 로봇도 이것만 받으면 바로 따라가요 */
function 시계받기(b: Buffer) {
    const 지금 = input.runningTime()
    const 온판 = (b[0] >> 2) & 15
    const 곡시각 = 둘(b, 1) + (b[3] << 16) - 10000
    const 흐름 = (b[12] & 1) == 1
    const 넣어둔곡 = (b[12] & 2) == 2
    const 차 = 지금 - 곡시각 - 시작시각
    마지막수신 = 지금
    if ((b[12] & 8) == 8) {
        참여 = 내비트(둘(b, 10))
        if (상태 != 2) { 역할 = 내비트(둘(b, 8)) }
        if (참여 == 0) { 쉼 = false }      // 컴퓨터도 쉬는 것을 알았어요. 다시 부르면 함께해요
    }
    끝번호 = 역할 == 1 ? 둘(b, 6) : 둘(b, 4)
    if (온판 != 판) {
        판 = 온판
        실시간비우기()
        if (상태 != 2) {
            시작시각 += 차
            /* 곡이나 자리가 바뀌면 앞 곡의 불빛·표정 반복을 끝내요 */
            neoStop()
            matrixFinish(true)
        }
    } else if (흐름) {
        /* 무선은 늦게 올 수는 있어도 일찍 올 수는 없어요 — 가장 일찍 온 것을 믿고, 크게 다르면 바로 맞춰요 */
        if (차 < 0 || 차 > 40 || !(실시간 || 상태 == 2)) { 시작시각 += 차 } else if (차 > 0) { 시작시각 += 1 }
    }
    const 하던중 = 실시간
    실시간 = 흐름 && !넣어둔곡 && 판 > 0 && !쉼 && 참여 == 1 && 상태 != 2 && !대기 && !손보는중()
    if (실시간 && !하던중) {
        초기점등 = 0
        지난것버리기()
    }
    if (흐름 && 넣어둔곡 && 곡시각 < 100) {
        준비(b[13], 0 - 곡시각)
        if (대기) { 시계받음 = true }
    }
    if ((b[12] & 4) == 4) { 답할시각 = 지금 + 로봇번호 * 12 }
}
/* 상황 보고: 무엇을 받았고 얼마나 늦었는지 조종기에 알려요. 못 받은 동작은 조종기가 다시 보내 줘요 */
function 보고() {
    const b = control.createBuffer(19)
    b[0] = 193 + 판 * 4
    b[1] = 로봇번호 + 역할 * 16 + 참여 * 32
    b[2] = 상태 + (쉼 ? 8 : 0) + 16      // 앞자리 1 = 약속 번호, 8 = 로봇 단추로 멈춰 쉬는 중
    b[3] = 한번호 & 255
    b[4] = 한번호 >> 8
    b[5] = 끝번호 & 255
    b[6] = 끝번호 >> 8
    for (let i = 0; i < 40; i++) {
        const n = 끝번호 - 1 - i
        if (n >= 0 && 받은번호[n % 64] == n + 1) { b[7 + (i >> 3)] = b[7 + (i >> 3)] | (1 << (i & 7)) }
    }
    b[12] = Math.min(255, Math.idiv(Math.max(0, 늦음), 4))
    늦음 = 0
    b[13] = 건너뜀 & 255
    b[14] = (건너뜀 >> 8) & 255
    b[15] = 공연지문 & 255
    b[16] = 공연지문 >> 8
    b[17] = Math.min(255, Math.idiv(input.runningTime(), 1000))
    b[18] = 곡개수
    radio.sendBuffer(b)
}
radio.onReceivedBuffer(function (b) {
    if (b.length != 19 || 상태 == 0) { return }
    const 종류 = b[0] >> 6
    if (종류 == 3) {
        if ((b[0] & 3) == 0) { 시계받기(b) } else if ((b[0] & 3) == 2) { 멈춤() }
        return
    }
    if (종류 == 0 || ((b[0] >> 2) & 15) != 판 || ((b[0] >> 1) & 1) != 역할 || 참여 == 0) { return }
    const n = 번호읽기(b)
    if (받은번호[n % 64] == n + 1) { return }
    받은번호[n % 64] = n + 1
    넣기(종류 == 1 ? 동작칸 : 불빛칸, b)
})
control.inBackground(function () {
    while (true) {
        while (실시간 && 불빛칸.length > 0 && 시각읽기(불빛칸[0]) <= input.runningTime() - 시작시각) { 실시간불빛(불빛칸.shift()) }
        if (답할시각 > 0 && input.runningTime() >= 답할시각) { 답할시각 = 0; 보고() }
        basic.pause(5)
    }
})
