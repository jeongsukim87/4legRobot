/* 3D 부품 모양을 하나로 합친다 (원래 순서 그대로). 부품별 라이선스가 달라서 파일을 나눠 두었다:
   · parts_gpl.js — GNU GPL (regishsu 디자인에서 온 부품)   · parts_own.js — CC BY-NC-SA 4.0 (직접 모델링한 부품) */
window.PARTS=["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "W"].map(function(id){ return (window.PARTS_GPL||[]).concat(window.PARTS_OWN||[]).filter(function(p){ return p.id===id; })[0]; });
