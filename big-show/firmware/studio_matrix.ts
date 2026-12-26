// 로봇 스튜디오 펌웨어(26122401)에서 그대로 가져온 부분 — 여기서 고치지 않아요 (tools/sync_studio.py)
function matrixDraw(bits: number) {
    for (let i = 0; i < 25; i++) {
        const x = i % 5
        const y = Math.idiv(i, 5)
        if (((bits >> (24 - i)) & 1) != 0) {
            led.plot(x, y)
        } else {
            led.unplot(x, y)
        }
    }
}

function matrixStart(interval: number, frames: number[], loopMs: number = 0) {
    if (!frames.length || 정지요청) return
    const repeat = loopMs > 0
    if (repeat && (!matrixLoopTimeValid(loopMs) || !matrixIntervalValid(interval, frames.length))) return
    matrixGeneration += 1
    const generation = matrixGeneration
    const start = input.runningTime()
    const end = start + (repeat ? loopMs : frames.length == 1 ? 1100 : interval * frames.length)
    matrixShowing = true
    matrixHold = repeat
    matrixEndAt = end
    matrixDraw(frames[0])
    if (frames.length < 2) return
    const count = repeat ? Math.ceil(loopMs / interval) : frames.length
    control.inBackground(function () {
        for (let index = 1; index < count; index++) {
            const at = start + interval * index
            basic.pause(Math.max(0, at - input.runningTime()))
            if (generation != matrixGeneration || 정지요청) return
            if (repeat && input.runningTime() >= end) return
            matrixDraw(frames[index % frames.length])
        }
    })
}

function matrixFinish(now: boolean) {
    if (!matrixShowing || (matrixHold && !now)) return
    const remaining = matrixEndAt - input.runningTime()
    if (!now && remaining > 0) {
        const generation = matrixGeneration
        control.inBackground(function () {
            basic.pause(remaining)
            if (generation == matrixGeneration) matrixFinish(true)
        })
        return
    }
    matrixGeneration += 1
    matrixShowing = false
    matrixHold = false
    basic.clearScreen()
    표시상태 = 0
}

function matrixLoopTimeValid(ms: number): boolean {
    return ms >= 1 && ms <= 600000 && Math.floor(ms) == ms
}

function matrixIntervalValid(interval: number, count: number): boolean {
    return count >= 1 && count <= 5 && interval >= (count == 1 ? 0 : 1) && interval <= 1000
}
