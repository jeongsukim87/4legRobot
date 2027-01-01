import { h, act, btn, toast, copyText, confirmIdle } from './dom.js';

const PLACE = '🍎 사과,🍌 바나나,🍇 포도,🍉 수박,🍓 딸기,🥕 당근,🌽 옥수수,🍄 버섯,🌵 선인장,🍩 도넛,🍪 쿠키,🌟 별,🌙 달,🌈 무지개,🚀 로켓,🚗 자동차,⛵ 돛단배,🎈 풍선,🎁 선물,🎸 기타,🥁 북,🏀 농구공,☂ 우산,🔔 종'.split(',');
const FACE = ['🐰 토끼', '🐢 거북이', '🦊 여우', '🐧 펭귄', '🐱 고양이', '🐻 곰'];
export const place = room => PLACE[room % PLACE.length] + ' 방';
const help = path => h('a', { class: 'file', href: 'guide/' + path, target: '_blank', rel: 'noopener' }, '❓ 사용법');
const alone = () => h('a', { class: 'file', href: '?practice=1', title: '이 브라우저에만 저장돼요. 방에는 영향이 없어요' }, '🧪 혼자 연습하기');
const note = text => h('p', { class: 'small dim' }, text);
const grid = (...kids) => h('div', { class: 'roomGrid' }, kids);
const choice = (name, sub, go) => btn([h('span', {}, name.split(' ')[0]), h('b', {}, name.slice(name.indexOf(' ') + 1)),
  sub && h('small', {}, sub)], go, 'roomChoice', { 'aria-label': [name, sub].filter(Boolean).join(' · ') });

export function roomNames(rooms) {
  const all = rooms.map(r => place(r.room)), counts = new Map();
  return all.map(name => {
    if (all.indexOf(name) === all.lastIndexOf(name)) return name;
    const n = (counts.get(name) || 0) + 1;
    counts.set(name, n);
    return name + ' ' + n;
  });
}

export function setRoomUI(store, { box, card, field, draw, leave, enter }) {
  let timer, manageOpen = false, manageRoom = null;
  function stop() { clearInterval(timer); }
  function choices(rooms, choose) {
    const names = roomNames(rooms);
    return grid(rooms.map((r, i) => choice(names[i], [r.ban, r.title, r.open === false && '닫힘'].filter(Boolean).join(' · '),
      () => choose(r, names[i]))));
  }
  async function hostScreen() {
    if (!store.connected) return box('👑 방장', h('p', {}, '갤러리 시트를 열고 «🖼 갤러리 → 🎪 빅 공연 선생님 링크»를 눌러 다시 들어와요.'), h('div', { class: 'row' }, help('#path-class'), alone()));
    const rooms = await store.rooms(), { classes } = await store.links();
    const [label, title] = field('공연 이름', { required: true, maxLength: 40, placeholder: '우리 공연' });
    let busy = false; const once = async go => { if (busy) return; busy = true; try { await go(); } finally { busy = false; } };      // 방 둘을 잇달아 눌러도 한 곳에만
    const ban = h('select', {}, classes.map(c => h('option', { value: c.ban }, c.ban)));
    return h('div', {}, rooms.length > 0 && box('들어갈 방을 골라요', choices(rooms, r => once(async () => {
      await store.enter(r.room);
      await enter();
    }))), box('새 방', classes.length ? h('form', { onsubmit: act(() => once(async () => {
      if (!title.value.trim()) throw new Error('공연 이름을 써요.');
      await store.openRoom(title.value.trim(), ban.value);
      await enter();
    })) }, h('div', { class: 'row' }, label, h('label', { class: 'f' }, '반', ban)),
    h('button', { class: 'pri big' }, '🎪 방 열기')) : note('먼저 시트에 반을 넣어요.')),
    h('div', { class: 'row' }, help('#path-class'), alone(), h('span', { class: 'grow' }), btn('나가기', () => { if (confirmIdle('나가면 갤러리 시트의 «🎪 빅 공연 선생님 링크»로 다시 들어와야 해요. 나갈까요?')) return leave('logout'); })));
  }
  function studentScreen() {
    const panel = h('div'), list = h('div'), status = h('p', { class: 'empty', role: 'status' });
    const out = h('div', { class: 'row', hidden: true }, h('span', { class: 'small dim grow' }, '선생님이 방을 다시 열면 쓰던 별명으로 들어가요.'), btn('나가기', () => leave('logout')));
    let last, picking = false, joining = false;
    async function check() {
      if (picking || store.busy || document.hidden || !panel.isConnected) return;
      try {
        const rooms = await store.lobby();
        if (picking || !panel.isConnected || document.hidden) return;
        if (await store.resume(rooms)) return enter();
        out.hidden = !store.waiting;
        status.hidden = !!rooms.length;
        status.textContent = rooms.length ? '' : '선생님이 방을 열면 여기에 나와요';
        const key = JSON.stringify(rooms.map(r => [r.room, r.title]));
        if (key !== last) list.replaceChildren(choices(rooms, pick));
        last = key;
      } catch (e) {
        status.hidden = false;
        status.textContent = e.message;
        last = null;
        list.replaceChildren();
      }
    }
    function pick(r, name) {
      picking = true;
      stop();
      const join = async nick => {
        if (!nick.trim()) throw new Error('별명을 써요.');
        if (joining) return;
        joining = true;
        try { await store.join(r.room, nick.trim()); await enter(); }
        finally { joining = false; }
      };
      const [label, nick] = field('별명 (12글자까지)', { maxLength: 12, required: true, autocomplete: 'off' });
      panel.replaceChildren(box(name, note(r.title), h('b', {}, '별명을 누르면 들어가요.'),
        grid(FACE.map(face => choice(face, '', () => join(face.split(' ')[1])))),
        h('details', { class: 'tune' }, h('summary', {}, '직접 쓰기'), note('진짜 이름 대신 별명을 써요.'),
          h('form', { onsubmit: act(() => join(nick.value)) }, label, h('button', { class: 'pri big' }, '들어가기'))),
        btn('← 방 고르기', () => { if (!joining) return draw(); })));
    }
    status.textContent = '열린 방을 찾고 있어요.';
    panel.append(box(store.ban + ' · 들어갈 방을 골라요', status, list, out,
      btn('🔄 열린 방 다시 찾기', check), h('div', { class: 'row' }, help('#student'), alone())));
    setTimeout(check);
    timer = setInterval(check, 5000);
    return panel;
  }
  async function manage() {
    const info = store.roomInfo, show = await store.show(), members = await store.members(), songs = await store.songs();
    if (manageRoom !== info.room) { manageRoom = info.room; manageOpen = false; }
    const people = [{ id: 'host', nick: '👑 방장' }, ...members];
    const toggle = async () => {
      if (info.open) await store.closeRoom();
      else await store.reopenRoom();
      await draw();
    };
    const remove = () => {
      if (confirmIdle('«' + show.title + '» 방을 지울까요? 이 방의 참여자 명단과 곡, 공연 순서, 로봇 정보가 모두 지워져요. 되돌릴 수 없어요.')) return leave('removeRoom');
    };
    return [
      box('① 학생 들어오게 하기', note(info.open ? info.ban + ' 학생에게만 링크를 보내요.' : '방을 다시 열어야 학생이 들어올 수 있어요.'),
        btn('🔗 링크 복사', async () => {
          await copyText(await store.linkFor(info.ban));
          toast('학생 링크를 복사했어요.');
        }, 'pri big', { id: 'classCopy' })),
      box('② 참여자 ' + members.length + '명', h('div', { class: 'cards', id: 'participants' },
        members.length ? members.map(u => card(false, null, h('b', { class: 'grow' }, u.nick), btn('내보내기', async () => {
          if (!confirmIdle('«' + u.nick + '» 학생을 내보낼까요? 맡았던 곡은 방에 남아요. 다른 사람이 맡을 수 있어요.')) return;
          await store.kick(u.id);
          await draw();
        }, 'warn', { 'aria-label': u.nick + ' 내보내기' }))) : note('학생이 들어오면 별명이 여기에 나와요.'))),
      box('③ 곡 나눠 맡기', h('div', { class: 'cards', id: 'assignments' },
        songs.length ? songs.map(song => card(false, null, h('b', { class: 't' }, song.title),
          h('select', { 'aria-label': song.title + ' 맡은 사람', onchange: act(async e => {
            const select = e.target;
            select.disabled = true;
            try { await store.assign(song.id, select.value); await draw(); }
            catch (error) { select.value = song.owner; throw error; }
            finally { select.disabled = false; }
          }) }, h('option', { value: '' }, '아직 없어요'), people.map(u => h('option', { value: u.id, selected: u.id === song.owner }, u.nick))))) :
          note('«🎵 곡»에서 곡을 넣으면 맡을 사람을 고를 수 있어요.'))),
      box('④ 방 관리', h('details', { id: 'roomManage', class: 'tune', open: manageOpen, ontoggle: e => { manageOpen = e.target.open; } },
        h('summary', {}, place(info.room) + ' · ' + show.title + (info.open ? '' : ' (닫힘)')),
        h('div', { class: 'stack' }, note(info.open ? '방을 닫아도 들어온 학생은 계속 쓸 수 있어요.' : '방을 닫아 두었어요.'),
          h('div', { class: 'stack', id: 'roomActions' },
            h('div', { class: 'row' }, btn(info.open ? '방 닫기' : '다시 열기', toggle), btn('다른 방으로', () => leave('otherRoom'))),
            h('div', { class: 'row roomDanger' }, btn('방 지우기', remove, 'warn'))))))
    ];
  }
  return { login: () => store.isHost ? hostScreen() : studentScreen(), manage, stop };
}
