/* ========================================================================== */
/* 보정 — USB 로 꽂으면 빅 공연 «🎚 보정» 탭에서 기본 자세를 맞춰요                 */
/*  HELLO              → HB,3,로봇번호,역할,팀번호,보정값 12개                    */
/*  PING               → OK        (꽂아 두고 맞추는 동안 계속 와요)              */
/*  CALH,a1..a12       보정값을 바꾸고 그 자세로 → OK   (스튜디오와 같은 말)       */
/*  POSE,d1..d12,단계   기본 자세에서 d 만큼 움직인 자세로 → OK                    */
/*  ACC                → ACC,x,y,z  기울기 센서값 (수평 확인. 스튜디오와 같은 말)  */
/*  STOP               움직이던 것을 그 자리에서 멈추기 → ERR,STOP                */
/*  전원을 끄면 바꾼 값은 사라져요. 남기려면 프로그램을 다시 넣어요.                */
/* ========================================================================== */
let 손본때 = -9999          // 마지막으로 보정 화면의 말을 들은 때
let 보정받은글 = ""
let 자세요청 = 0            // 아직 하지 않은 자세의 단계 수. 0 이면 없어요
let 자세멈춤 = false        // 비상 멈춤·A+B 를 누른 뒤. 다음 점검 자세는 하지 않아요
const 넣은역할 = 역할       // 프로그램에 넣어 준 역할 (공연 중에는 조종기가 정해 준 역할로 바뀌어요)
let 자세차이 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

/* 맞추는 동안에는 공연 신호가 와도 움직이지 않아요 — 손으로 받치고 있으니까요 */
function 손보는중() { return input.runningTime() - 손본때 < 4000 }

function 자세로() {
    const 갈곳: number[] = []
    const d: number[] = []
    let 큰 = 0
    for (let i = 0; i < 12; i++) {
        갈곳.push(각도제한(보정값[i] + 자세차이[i]))
        d.push(갈곳[i] - WorkLst[i])
        큰 = Math.max(큰, Math.abs(d[i]))
    }
    /* 많이 움직일수록 천천히: 한 단계(약 0.03초)에 4도까지만 */
    const 단계 = Math.max(자세요청, Math.idiv(큰, 4) + 1)
    자세요청 = 0
    /* 네 단계씩 나눠 움직여요 — 손으로 받치고 있을 때 멈춤을 누르면 바로 그 자리에 서게 */
    const 이전지연 = delay
    delay = 20
    전부쓰기 = true
    const 번 = Math.idiv(단계 + 3, 4)
    for (let k = 번; k > 0 && !자세멈춤; k--) {
        for (let i = 0; i < 12; i++) { d[i] = (갈곳[i] - WorkLst[i]) / k }
        Work(d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7], d[8], d[9], d[10], d[11], 4)
    }
    전부쓰기 = false
    delay = 이전지연
    serial.writeLine(자세멈춤 ? "ERR,STOP" : "OK")
}
/* 손보는 동안의 멈춤: 프로그램을 다시 켜지 않고 (맞추던 값이 남게) 그 자리에 서요 */
function 자세그만() {
    if (자세요청 > 0) { 자세요청 = 0; serial.writeLine("ERR,STOP") }
    자세멈춤 = true
}
function 보정한줄(글: string) {
    const 칸 = 글.split(",")
    const 말 = 칸[0]
    if (말 == "HELLO") {
        손본때 = input.runningTime()
        serial.writeLine("HB,3," + 로봇번호 + "," + 넣은역할 + "," + 팀번호 + "," + 보정값.join(","))
    } else if (말 == "PING") {
        손본때 = input.runningTime()
        serial.writeLine("OK")
    } else if (말 == "ACC") {
        손본때 = input.runningTime()
        serial.writeLine("ACC," + input.acceleration(Dimension.X) + "," + input.acceleration(Dimension.Y) + "," + input.acceleration(Dimension.Z))
    } else if (말 == "STOP") {
        손본때 = input.runningTime()
        자세그만()
    } else if (말 == "CALH" || 말 == "POSE") {
        손본때 = input.runningTime()
        const 값: number[] = []
        for (let i = 1; i <= 12; i++) {
            const v = i < 칸.length ? parseFloat(칸[i]) : 999
            if (v >= (말 == "CALH" ? 0 : -180) && v <= 180) { 값.push(v) }
        }
        if (값.length != 12) {
            serial.writeLine("ERR,CAL")
        } else if (상태 != 1 || 대기 || 실시간) {
            serial.writeLine("ERR,BUSY")
        } else if (말 == "POSE" && 자세멈춤) {
            자세멈춤 = false
            serial.writeLine("ERR,STOP")
        } else {
            자세멈춤 = false
            if (말 == "CALH") {
                보정값 = 값
                자세차이 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
                자세요청 = 4
            } else {
                자세차이 = 값
                자세요청 = 칸.length > 13 && parseFloat(칸[13]) >= 1 ? Math.min(60, parseFloat(칸[13])) : 10
            }
        }
    }
}
serial.redirectToUSB()
serial.setBaudRate(BaudRate.BaudRate115200)
serial.setRxBufferSize(200)
serial.setTxBufferSize(120)
control.inBackground(function () {
    while (true) {
        보정받은글 = 보정받은글 + serial.readString()
        let n = 보정받은글.indexOf("\n")
        while (n >= 0) {
            if (상태 != 0) { 보정한줄(보정받은글.substr(0, n)) }
            보정받은글 = 보정받은글.substr(n + 1)
            n = 보정받은글.indexOf("\n")
        }
        if (보정받은글.length > 180) { 보정받은글 = "" }
        basic.pause(20)
    }
})
