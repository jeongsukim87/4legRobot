// 로봇 스튜디오 펌웨어(26122401)에서 그대로 가져온 부분 — 여기서 고치지 않아요 (tools/sync_studio.py)
class 앞다리불빛 {
    bars: neopixel.Strip[]
    colors: number[]
    mask: number
    constructor() {
        this.bars = [neopixel.create(DigitalPin.P1, 8, NeoPixelMode.RGB), neopixel.create(DigitalPin.P2, 8, NeoPixelMode.RGB), neopixel.create(DigitalPin.P8, 8, NeoPixelMode.RGB), neopixel.create(DigitalPin.P13, 8, NeoPixelMode.RGB)]
        this.colors = [0,0,0,0]
        this.mask = 3
    }
    configure(mask: number) {
        if (mask < 1 || mask > 15 || mask == this.mask) return
        if ((mask & 4) && !this.bars[2]) this.bars[2] = neopixel.create(DigitalPin.P8, 8, NeoPixelMode.RGB)
        if ((mask & 8) && !this.bars[3]) this.bars[3] = neopixel.create(DigitalPin.P13, 8, NeoPixelMode.RGB)
        for (let i=0; i<4; i++) {
            if ((this.mask ^ mask) & (1 << i)) {
                this.colors[i] = 0
                this.bars[i].setBrightness(20)
                this.bars[i].showColor(0)
            }
        }
        this.mask = mask
    }
    showColor(c: number, keepMatrix: boolean = false, target: number = 0) {
        초기점등 = 0
        지금색 = [(c >> 16) & 255, (c >> 8) & 255, c & 255]
        neoStop()
        for (let i=0; i<4; i++) {
            if (this.mask & (target || 15) & (1 << i)) {
                this.colors[i] = c
                this.bars[i].showColor(c)
            }
        }
    }
    setPixelColor(i: number, c: number) {
        초기점등 = 0
        for (let j=0; j<4; j++) if (this.mask & (1 << j)) this.bars[j].setPixelColor(i,c)
    }
    show() {
        for (let i=0; i<4; i++) if (this.mask & (1 << i)) this.bars[i].show()
    }
    clear() {
        초기점등 = 0
        for (let i=0; i<4; i++) if (this.mask & (1 << i)) this.bars[i].clear()
    }
    setBrightness(v: number, target: number = 0, repaint: boolean = false) {
        초기점등 = 0
        for (let i=0; i<4; i++) {
            if (this.mask & (target || 15) & (1 << i)) {
                this.bars[i].setBrightness(v)
                if (repaint) this.bars[i].showColor(this.colors[i])
            }
        }
    }
}

function neoStop() {
    neoGeneration += 1
    neoPlaying = false
}

function 불빛색(r: number, g: number, b: number, keepMatrix: boolean = false) {
    지금색 = [r, g, b]
    strip.showColor(neopixel.rgb(r, g, b), keepMatrix)
}

function 불빛밝기(v: number, target: number = 0) {
    strip.setBrightness(Math.max(0, Math.min(255, Math.round(v))), target, !neoPlaying)
}

function 각도제한(angle: number) {
    if (!(angle >= 0 || angle < 0)) {
        return 90      // 숫자가 아닌 값(NaN)은 가운데로 — 서보에 이상한 값을 보내지 않습니다 (공통검토 #80)
    }
    if (angle > 180) {
        return 180
    } else if (angle < 0) {
        return 0
    } else {
        return angle
    }
}

function 보정값읽기() {
    보정값 = []
    for (let i = 0; i < 12; i++) {
        let 값 = parseFloat(보정문자.substr(i * 4, 3))
        if (!(값 >= 0 && 값 <= 180)) {
            값 = 90
        }
        let 오차 = parseFloat(미세보정문자.substr(i * 4, 3))
        if (!(오차 >= -30 && 오차 <= 30)) {
            오차 = 0
        }
        보정값.push(각도제한(값 + 오차))
    }
}

function Work(s1: number, s2: number, s3: number, s4: number, s5: number, s6: number, s7: number, s8: number, s9: number, s10: number, s11: number, s12: number, speed: number) {
    /* 속도에 소수(2.6 등)가 오면 마지막 단계가 목표의 77% 에서 멈추고 WorkLst 와 어긋났습니다. 단계 수(내림 + 1번)는 그대로 두고, 나누는 수도 내림한 값을 써서 마지막 단계에 꼭 목표 각도에 닿게 합니다. 0·숫자 아님은 1 (공통검토 #80) */
    if (!(speed >= 1)) {
        speed = 1
    }
    speed = Math.floor(speed)
    const 서보쓰기 = 전부쓰기 || s1 != 0 || s2 != 0 || s3 != 0 || s4 != 0 || s5 != 0 || s6 != 0 ||
        s7 != 0 || s8 != 0 || s9 != 0 || s10 != 0 || s11 != 0 || s12 != 0
    for (let index9 = 0; index9 <= speed; index9++) {
        // 컴퓨터에서 «정지» 가 오면 바로 멈춥니다
        if (정지요청) {
            if (서보쓰기 && index9 > 0) 서보정지시각 = input.runningTime()
            return
        }
        /* 서보마다 «시작 각도 + 변화량 × (지금 단계 / 전체 단계)» 로 각도를 정해 보냅니다. 변화량 0은 건너뜁니다. */
        if (s1 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo1, 각도제한(WorkLst[0] + s1 * index9 / speed))
        }
        if (s2 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo2, 각도제한(WorkLst[1] + s2 * index9 / speed))
        }
        if (s3 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo3, 각도제한(WorkLst[2] + s3 * index9 / speed))
        }
        if (s4 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo4, 각도제한(WorkLst[3] + s4 * index9 / speed))
        }
        if (s5 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo5, 각도제한(WorkLst[4] + s5 * index9 / speed))
        }
        if (s6 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo6, 각도제한(WorkLst[5] + s6 * index9 / speed))
        }
        if (s7 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo7, 각도제한(WorkLst[6] + s7 * index9 / speed))
        }
        if (s8 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo8, 각도제한(WorkLst[7] + s8 * index9 / speed))
        }
        if (s9 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo9, 각도제한(WorkLst[8] + s9 * index9 / speed))
        }
        if (s10 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo10, 각도제한(WorkLst[9] + s10 * index9 / speed))
        }
        if (s11 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo11, 각도제한(WorkLst[10] + s11 * index9 / speed))
        }
        if (s12 != 0 || 전부쓰기) {
            kitronik_i2c_16_servo.servoWrite(kitronik_i2c_16_servo.Servos.Servo12, 각도제한(WorkLst[11] + s12 * index9 / speed))
        }
        basic.pause(delay)
    }
    if (서보쓰기) 서보정지시각 = input.runningTime()
    /* 동작이 끝났으니 현재 각도를 새로 기억합니다. */
    WorkLst[0] = WorkLst[0] + s1
    WorkLst[1] = WorkLst[1] + s2
    WorkLst[2] = WorkLst[2] + s3
    WorkLst[3] = WorkLst[3] + s4
    WorkLst[4] = WorkLst[4] + s5
    WorkLst[5] = WorkLst[5] + s6
    WorkLst[6] = WorkLst[6] + s7
    WorkLst[7] = WorkLst[7] + s8
    WorkLst[8] = WorkLst[8] + s9
    WorkLst[9] = WorkLst[9] + s10
    WorkLst[10] = WorkLst[10] + s11
    WorkLst[11] = WorkLst[11] + s12
}

function 복귀() {
    WorkLst = 보정값.slice(0, 12)
    전부쓰기 = true /* 변화량이 0 이어도 12개 서보를 모두 기본 자세 각도로 보냅니다 */
    Work(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4)
    전부쓰기 = false
}
