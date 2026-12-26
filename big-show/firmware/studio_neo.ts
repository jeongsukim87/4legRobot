// 로봇 스튜디오 펌웨어(26122401)에서 그대로 가져온 부분 — 여기서 고치지 않아요 (tools/sync_studio.py)
const 은은표 = [64,65,67,71,77,84,92,102,112,123,135,147,160,173,185,197,208,218,228,236,243,249,253,255,256,255,253,249,243,236,228,218,208,197,185,173,160,147,135,123,112,102,92,84,77,71,67,65]

const 반짝순서 = [3, 6, 1, 7, 4, 0, 5, 2]

function neoDraw(kind: number, frame: number, count: number, r: number, g: number, b: number) {
    frame = frame % count
    const off = neopixel.rgb(0, 0, 0)
    let color = neopixel.rgb(r, g, b)
    if (kind == 1 && frame % 2 == 1) {
        color = off
    } else if (kind == 4) {
        const level = (frame < 16 ? frame + 1 : 32 - frame) / 16
        color = neopixel.rgb(Math.floor(r * level), Math.floor(g * level), Math.floor(b * level))
    } else if (kind == 6) {
        const L = 은은표[frame % 48]
        color = neopixel.rgb((r * L) >> 8, (g * L) >> 8, (b * L) >> 8)
    }
    for (let i = 0; i < 8; i++) {
        let pixel = color
        if ((kind == 2 && i > frame) || (kind == 3 && i != frame % 8)) {
            pixel = off
        } else if (kind == 5) {
            pixel = neopixel.hsl((i * 45 + frame * 18) % 360, 99, 50)
        } else if (kind == 7) {
            pixel = i == 반짝순서[frame % 8] ? neopixel.rgb(r, g, b) : neopixel.rgb((r * 51) >> 8, (g * 51) >> 8, (b * 51) >> 8)
        } else if ((kind == 8 && i != (frame < 8 ? frame : 14 - frame)) || (kind == 9 && (i < 4) != (frame % 2 == 0))) {
            pixel = off
        }
        strip.setPixelColor(i, pixel)
    }
    strip.show()
}

function neoStart(kind: number, r: number, g: number, b: number, ms: number = 0, s10: number = 10) {
    초기점등 = 0
    if (!(kind >= 1 && kind <= 9) || Math.floor(kind) != kind || 정지요청) return
    if (s10 != 5 && s10 != 10 && s10 != 15 && s10 != 20 && s10 != 30) s10 = 10
    const baseInterval = [200, 100, 80, 50, 80, 50, 100, 70, 250][kind - 1]
    const interval = Math.max(20, Math.round(baseInterval * 10 / s10))
    const count = [6, 8, 16, 32, 20, 48, 16, 14, 8][kind - 1]
    const duration = ms > 0 && ms <= 600000 && Math.floor(ms) == ms ? ms : interval * count
    neoGeneration += 1
    const generation = neoGeneration
    const start = input.runningTime()
    neoPlaying = true
    strip.clear()
    neoDraw(kind, 0, count, r, g, b)
    control.inBackground(function () {
        const end = start + duration
        for (let frame = 1; frame * interval < duration; frame++) {
            basic.pause(Math.max(0, start + frame * interval - input.runningTime()))
            if (generation != neoGeneration || 정지요청) return
            if (input.runningTime() >= end) break
            neoDraw(kind, frame, count, r, g, b)
        }
        const remaining = end - input.runningTime()
        if (remaining > 0) basic.pause(remaining)
        if (generation != neoGeneration || 정지요청) return
        neoPlaying = false
        if (kind != 5) 불빛색(r, g, b, true)
    })
}
