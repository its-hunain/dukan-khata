import { firebaseConfig } from './firebase-config.js';
import { today, addDays, monthOf, addMonths, monthName, dayName, dayLong, dayShort, rs, num, digits, norm } from './util.js';

import { addMic, playVoice } from './voice.js';

const $ = id => document.getElementById(id);
const h = (tag, cls, text, on) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (on) e.onclick = on; return e; };
const show = id => ['loading', 'login', 'blocked', 'app'].forEach(x => $(x).hidden = x !== id);

let toastT;
function toast(msg, bad) {
  const t = $('toast'); t.textContent = msg; t.className = bad ? 'on bad' : 'on';
  clearTimeout(toastT); toastT = setTimeout(() => t.className = '', bad ? 6000 : 2200);
}
function onError(e) {
  console.error(e);
  if (!user) return; // logout ke waqt purane listeners band hote hain
  toast(e.code === 'permission-denied' ? 'Save ya load nahi hua: is account ko ijazat nahi.' : 'Masla aa gaya: ' + (e.code || e.message), true);
}

const { createStore } = firebaseConfig.apiKey ? await import('./store-firebase.js') : await import('./store-demo.js');
const store = createStore(onError);

let user = null, tab = 'udhar', day = today(), month = monthOf(day), seenToday = day;
let members = [], memSub = null, monthDays = [], expenses = [];
let customers = [], dayDoc = {}, colDirty = false;
let viewSubs = [], custSub = null, ledgerSub = null;
const isOwner = () => user?.role === 'owner';
const stop = a => a.splice(0).forEach(f => f());
// Worker dekh sab sakta hai, lekin likhna ya mitana sirf aaj aur kal ka (rules mein bhi yehi hai)
const canWrite = d => isOwner() || d >= addDays(today(), -1);
const canWriteMonth = m => isOwner() || m >= addMonths(monthOf(today()), -1);

// ---------- login ----------
store.onUser(u => {
  const same = u && user && u.uid === user.uid && u.role === user.role;
  user = u?.role ? u : null;
  if (same) return;
  stop(viewSubs); custSub?.(); memSub?.(); custSub = memSub = null; closeLedger();
  if (!u) return show('login');
  if (!u.role) { $('uid').textContent = u.uid; return show('blocked'); }
  show('app');
  $('demoBar').hidden = !store.demo;
  document.querySelector('#v-mahina [data-logout]').hidden = store.demo;
  custSub = store.watchCustomers(c => { customers = c; drawCustomers(); drawSuggest(); drawMonthBaqi(); });
  memSub = store.watchMembers(m => { members = m; if (tab === 'mahina') drawMonth(); });
  tab = 'udhar'; day = today(); open();
  if (!store.demo) navigator.storage?.persist?.();
});
$('loginForm').onsubmit = async e => {
  e.preventDefault(); const f = e.target, b = f.querySelector('button');
  $('loginErr').textContent = ''; b.disabled = true;
  try { await store.login(f.user.value, f.password.value); f.reset(); }
  catch (x) {
    $('loginErr').textContent = x.code === 'auth/network-request-failed' ? 'Internet nahi hai. Pehli dafa login ke liye net chahiye.'
      : x.code === 'auth/too-many-requests' ? 'Bohat dafa ghalat hua. Thori der baad koshish karein.'
      : /invalid|user-not-found|wrong-password/.test(x.code) ? 'Login naam ya password ghalat hai.' : 'Login nahi hua: ' + x.code;
  }
  b.disabled = false;
};
document.querySelectorAll('[data-logout]').forEach(b => b.onclick = async () => {
  if (await ask('Logout karein?', 'Dobara kholne ke liye login naam aur password chahiye hoga.', 'Logout')) store.logout();
});

// ---------- tareekh aur tabs ----------
function open() {
  stop(viewSubs);
  const m = tab === 'mahina', t = today();
  for (const v of ['udhar', 'din', 'mahina']) $('v-' + v).hidden = v !== tab;
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('whenMain').textContent = m ? monthName(month) : day === t ? 'Aaj' : day === addDays(t, -1) ? 'Kal' : dayName(day);
  $('whenSub').textContent = m ? (month === monthOf(t) ? 'Ab tak ka hisaab' : 'Poore mahine ka hisaab') : `${dayLong(day)} ${Math.floor(day / 10000)}`;
  $('next').disabled = m ? month >= monthOf(t) : day >= t;
  $('prev').disabled = false;
  for (const f of ['udharForm', 'colForm', 'maalForm']) $(f).hidden = !canWrite(day);
  $('khForm').hidden = !canWriteMonth(month);
  if (tab === 'udhar') { drawUdhar([]); viewSubs.push(store.watchUdhar(day, drawUdhar)); }
  if (tab === 'din') {
    colDirty = false; drawDay({}); drawMaal([]);
    viewSubs.push(store.watchDay(day, drawDay), store.watchPurchases(day, drawMaal));
  }
  if (m) {
    monthDays = []; expenses = []; drawMonth(); drawLogs([]);
    viewSubs.push(store.watchLogs(month, drawLogs), store.watchMonth(month, d => { monthDays = d; drawMonth(); }), store.watchExpenses(month, x => { expenses = x; drawMonth(); }));
  }
}
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
function step(n) { if (tab === 'mahina') month = addMonths(month, n); else day = addDays(day, n); open(); }
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.tab; open(); scrollTo(0, 0); });
// App raat bhar khuli rahe to subah khud naye din par aa jaye
function rollover() {
  const t = today(); if (t === seenToday || !user) return;
  if (day === seenToday) day = t;
  if (month === monthOf(seenToday)) month = monthOf(t);
  seenToday = t; open();
}
document.addEventListener('visibilitychange', () => document.hidden || rollover());
setInterval(rollover, 60000);

// ---------- raqam ke khane ----------
document.querySelectorAll('.money input').forEach(i => i.addEventListener('input', () => {
  const d = digits(i.value); i.value = d ? num(+d) : '';
}));
function amountOf(f, zeroOk) {
  const d = digits(f.amount.value), n = +d;
  if (!d || (!n && !zeroOk)) { toast('Raqam likhein.', true); f.amount.focus(); return null; }
  return n;
}

// ---------- tabdeeliyan ----------
const wrote = e => e.by ? `, ${e.by} ne likhi thi` : '';
const logDay = (d, text, e) => ({ month: monthOf(d), text, info: `${dayLong(d)} ki entry${e ? wrote(e) : ''}` });
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
function drawLogs(l) {
  $('logList').replaceChildren(...(l.length ? l.sort(newest).map(x => {
    const li = h('li'), w = h('div', 'who'); w.append(h('strong', '', `${x.by || 'Kisi'} ne ${x.text}`), h('span', '', clock.format(x.at)), h('span', '', x.info)); li.append(w); return li;
  }) : [h('li', 'empty', 'Is mahine koi entry mitayi ya badli nahi gayi.')]));
}

// ---------- udhar ----------
const uf = $('udharForm'), uMic = addMic(uf.note, toast);
const findCust = () => customers.find(c => norm(c.name) === norm(uf.name.value));
uf.name.oninput = drawSuggest;
uf.querySelectorAll('[name=type]').forEach(r => r.onchange = () => {
  uf.querySelector('.primary').textContent = r.value === 'udhar' ? 'Udhar likhein' : 'Wapsi likhein'; drawSuggest();
});
function drawSuggest() {
  const q = norm(uf.name.value), box = $('suggest'), hit = q && findCust();
  box.replaceChildren();
  if (!q) return;
  if (hit) return box.append(h('p', '', hit.balance > 0 ? `Pehle ka baqi: ${rs(hit.balance)}` : hit.balance < 0 ? `Advance jama: ${rs(-hit.balance)}` : 'Pehle ka kuch baqi nahi.'));
  const m = customers.filter(c => norm(c.name).includes(q)).sort((a, b) => b.balance - a.balance).slice(0, 4);
  m.forEach(c => { const b = h('button', '', c.name, () => { uf.name.value = c.name; drawSuggest(); uf.amount.focus(); }); b.type = 'button'; box.append(b); });
  if (!m.length) box.append(h('p', '', uf.type.value === 'udhar' ? 'Naya naam. Khata khud ban jayega.' : 'Ye naam khate mein nahi hai.'));
}
uf.onsubmit = async e => {
  e.preventDefault();
  const type = uf.type.value, c = findCust(), name = c ? c.name : uf.name.value.trim().replace(/\s+/g, ' ');
  if (!name) { toast('Naam likhein.', true); return uf.name.focus(); }
  if (type === 'wapsi' && !c) { toast('Ye naam khate mein nahi hai.', true); return uf.name.focus(); }
  const amount = amountOf(uf); if (amount == null) return;
  const d = day, b = uf.querySelector('.primary'); if (b.disabled) return;
  b.disabled = true; const voice = await uMic.finish(); b.disabled = false;
  store.addUdhar({ day: d, customer: c, name, type, amount, note: uf.note.value.trim(), voice }); uMic.clear();
  toast(`${name}: ${rs(amount)} ${type === 'udhar' ? 'udhar' : 'wapsi'} likh di`.replace('udhar likh di', 'udhar likh diya'));
  uf.reset(); uf.querySelector('.primary').textContent = 'Udhar likhein'; drawSuggest(); // wapas 'Udhar diya' par document.activeElement.blur();
};
// Urdu note aur English naam ek line mein ulat palat na hon
const sub = e => [e.note && `\u2068${e.note}\u2069`, e.by].filter(Boolean).join(' · ');
function row(title, small, amt, cls, onDel, onOpen) {
  const li = h('li'), w = h(onOpen ? 'button' : 'div', 'who', null, onOpen);
  w.append(h('strong', '', title)); if (small) w.append(h('span', '', small));
  li.append(w, h('span', 'amt ' + cls, amt));
  if (onDel) { const d = h('button', 'del', '×', onDel); d.setAttribute('aria-label', `${title} ${amt} mitaen`); li.append(d); }
  return li;
}
function heard(li, e) {
  if (e.voice) li.querySelector('.who').append(h('button', 'play', '▶ Awaz sunein', () => playVoice(e.id, store.getVoice, toast)));
  return li;
}
const fill = (el, rows, empty) => el.replaceChildren(...(rows.length ? rows : [h('li', 'empty', empty)]));
const signed = e => (e.type === 'udhar' ? '' : '−') + num(e.amount);
const newest = (a, b) => b.at - a.at;
function udharRow(e, title, small) {
  return heard(row(title, small, signed(e), e.type === 'udhar' ? 'out' : 'in', canWrite(e.day) && (async () => {
    if (await ask('Ye entry mita dein?', `${e.name}, ${rs(e.amount)} ${e.type}, ${dayLong(e.day)}. Baqi raqam khud theek ho jayegi.`)) { store.deleteUdhar(e, logDay(e.day, `${e.name} ka ${rs(e.amount)} ${e.type} mitaya`, e)); toast('Entry mita di'); }
  })), e);
}
function drawUdhar(list) {
  const s = list.filter(e => e.type === 'udhar').reduce((a, e) => a + e.amount, 0);
  $('udharSum').textContent = s ? rs(s) + ' udhar' : '';
  fill($('udharList'), list.sort(newest).map(e => udharRow(e, e.name, [e.type === 'wapsi' && 'Wapsi', sub(e)].filter(Boolean).join(' · '))), 'Is din abhi koi udhar nahi likha.');
}
$('search').oninput = drawCustomers;
function drawCustomers() {
  const q = norm($('search').value), due = customers.filter(c => c.balance);
  $('baqiSum').textContent = rs(totalBaqi());
  $('search').hidden = due.length < 8 && !q;
  fill($('custList'), (q ? customers.filter(c => norm(c.name).includes(q)) : due).sort((a, b) => b.balance - a.balance)
    .map(c => row(c.name, c.balance < 0 ? 'Advance jama' : '', num(c.balance), c.balance > 0 ? 'out' : 'in', null, () => openLedger(c.id))), q ? 'Ye naam nahi mila.' : 'Kisi par kuch baqi nahi.');
  if (ledgerId) drawLedgerHead();
}
const totalBaqi = () => customers.reduce((a, c) => a + c.balance, 0);

// ---------- ek banday ka khata ----------
let ledgerId = null;
function openLedger(id) {
  ledgerId = id; drawLedgerHead(); $('lList').replaceChildren(); $('ledger').showModal();
  ledgerSub = store.watchLedger(id, l => fill($('lList'), l.sort((a, b) => b.day - a.day || newest(a, b))
    .map(e => udharRow(e, `${dayShort(e.day)} ${Math.floor(e.day / 10000)}`, [e.type === 'wapsi' ? 'Wapsi' : 'Udhar', sub(e)].filter(Boolean).join(' · '))), 'Koi entry nahi.'));
}
function drawLedgerHead() {
  const c = customers.find(c => c.id === ledgerId); if (!c) return;
  $('lName').textContent = c.name; $('lBal').textContent = c.balance < 0 ? `Advance jama: ${rs(-c.balance)}` : `Kul baqi: ${rs(c.balance)}`;
}
function closeLedger() { if ($('ledger').open) $('ledger').close(); }
$('lClose').onclick = closeLedger;
$('ledger').onclose = () => { ledgerSub?.(); ledgerSub = ledgerId = null; };

// ---------- din ka hisaab ----------
const cf = $('colForm'), mf = $('maalForm'), mMic = addMic(mf.note, toast);
const hasCol = d => d.collection != null;
function drawDay(d) {
  dayDoc = d; const maal = d.maal || 0;
  $('dCol').textContent = hasCol(d) ? rs(d.collection) : 'Abhi nahi likhi';
  $('dColBy').textContent = hasCol(d) && d.collectionBy ? `(${d.collectionBy} ne likhi)` : '';
  $('dMaal').textContent = maal ? '− ' + rs(maal) : rs(0);
  $('dNet').textContent = hasCol(d) ? rs(d.collection - maal) : '…';
  $('dNet').className = hasCol(d) && d.collection < maal ? 'out' : '';
  if (!colDirty) cf.amount.value = hasCol(d) ? num(d.collection) : '';
  cf.querySelector('.primary').textContent = hasCol(d) ? 'Collection badlein' : 'Collection save karein';
}
cf.amount.addEventListener('input', () => colDirty = true);
cf.onsubmit = async e => {
  e.preventDefault(); const n = amountOf(cf, true); if (n == null) return;
  const old = dayDoc.collection, d = day;
  if (old === n) return toast('Yehi raqam pehle se likhi hai');
  if (old != null && !await ask('Collection badal dein?', `${rs(old)} ki jagah ${rs(n)} ho jayegi.`, 'Badal dein')) return;
  colDirty = false; store.setCollection(d, n, old != null ? logDay(d, `collection ${rs(old)} se ${rs(n)} kar di`, { by: dayDoc.collectionBy }) : null); toast(`Collection ${rs(n)} save ho gayi`); document.activeElement.blur();
};
mf.onsubmit = async e => {
  e.preventDefault();
  const supplier = mf.supplier.value.trim(); if (!supplier) { toast('Maal walay ka naam likhein.', true); return mf.supplier.focus(); }
  const amount = amountOf(mf); if (amount == null) return;
  const d = day, b = mf.querySelector('.primary'); if (b.disabled) return;
  b.disabled = true; const voice = await mMic.finish(); b.disabled = false;
  store.addPurchase({ day: d, supplier, amount, note: mf.note.value.trim(), voice }); mMic.clear();
  toast(`${supplier}: ${rs(amount)} collection se minus`); mf.reset(); document.activeElement.blur();
};
function drawMaal(list) {
  const d = day;
  fill($('maalList'), list.sort(newest).map(p => heard(row(p.supplier, sub(p), num(p.amount), 'out', canWrite(d) && (async () => {
    if (await ask('Ye maal mita dein?', `${p.supplier}, ${rs(p.amount)}. Raqam collection mein wapas aa jayegi.`)) { store.deletePurchase(d, p, logDay(d, `${p.supplier} ki ${rs(p.amount)} payment mitayi`, p)); toast('Entry mita di'); }
  })), p)), 'Is din koi maal nahi aya.');
}

// ---------- mahina ----------
function drawMonth() {
  const days = monthDays, sum = k => days.reduce((a, d) => a + (d[k] || 0), 0), c = sum('collection'), m = sum('maal');
  const kh = expenses.reduce((a, e) => a + e.amount, 0), profit = c - m - kh, mon = month;
  $('mCol').textContent = rs(c); $('mMaal').textContent = m ? '− ' + rs(m) : rs(0);
  $('mKh').textContent = kh ? '− ' + rs(kh) : rs(0);
  $('mNetT').textContent = (profit < 0 ? 'Nuqsan' : 'Asal profit') + (month === monthOf(today()) ? ' (ab tak)' : '');
  $('mNet').textContent = rs(Math.abs(profit)); $('mNet').className = profit < 0 ? 'out' : '';
  const nm = (r, alt) => (members.find(x => x.role === r)?.name || alt) + (profit < 0 ? ' ka nuqsan' : ' ka hissa');
  $('s1n').textContent = nm('owner', 'Irfan'); $('s2n').textContent = nm('worker', 'Tahir');
  $('s1').textContent = $('s2').textContent = rs(Math.abs(profit) / 2);
  fill($('khList'), [...expenses].sort(newest).map(e => row(e.title, e.by, num(e.amount), 'out', canWriteMonth(mon) && (async () => {
    if (await ask('Ye kharcha mita dein?', `${e.title}, ${rs(e.amount)}, ${monthName(mon)}. Profit aur dono hissay khud theek ho jayenge.`)) { store.deleteExpense(mon, e, { month: mon, text: `${e.title} ka ${rs(e.amount)} kharcha mitaya`, info: `${monthName(mon)} ka kharcha${wrote(e)}` }); toast('Kharcha mita diya'); }
  }))), 'Is mahine abhi koi kharcha nahi likha.');
  $('mUdhar').textContent = rs(sum('udhar')); $('mWapsi').textContent = rs(sum('wapsi'));
  const used = days.filter(d => hasCol(d) || d.maal).sort((a, b) => b.day - a.day), missing = used.filter(d => !hasCol(d)).length;
  $('mWarn').hidden = !missing; $('mWarn').textContent = `${missing} din maal aya lekin collection nahi likhi gayi. Hissa baantne se pehle wo likh lein, warna profit kam nazar aayega.`;
  const head = h('div', 'h'); ['Din', 'Collection', 'Maal', 'Baqi'].forEach(t => head.append(h('span', '', t)));
  $('dayList').replaceChildren(...(used.length ? [head, ...used.map(d => {
    const b = h('button', '', null, () => { day = d.day; tab = 'din'; open(); scrollTo(0, 0); });
    b.append(h('span', '', dayShort(d.day)), h('span', '', hasCol(d) ? num(d.collection) : '—'), h('span', '', num(d.maal || 0)),
      h('span', 'net' + ((d.collection || 0) < (d.maal || 0) ? ' out' : ''), num((d.collection || 0) - (d.maal || 0))));
    return b;
  })] : [h('p', 'empty', 'Is mahine abhi kuch nahi likha.')]));
  drawMonthBaqi();
}
function drawMonthBaqi() { $('mBaqi').textContent = rs(totalBaqi()); }

const kf = $('khForm');
['Kiraya', 'Bijli', 'Gas', 'Pani', 'Safai'].forEach(t => { const b = h('button', '', t, () => { kf.title.value = t; kf.amount.focus(); }); b.type = 'button'; $('khChips').append(b); });
kf.onsubmit = e => {
  e.preventDefault();
  const title = kf.title.value.trim(); if (!title) { toast('Kharche ka naam likhein.', true); return kf.title.focus(); }
  const amount = amountOf(kf); if (amount == null) return;
  store.addExpense({ month, title, amount }); toast(`${title}: ${rs(amount)} kharcha likh diya`); kf.reset(); document.activeElement.blur();
};

// ---------- chhoti cheezein ----------
function ask(title, text, yes = 'Mita dein') {
  const d = $('ask'); $('askT').textContent = title; $('askP').textContent = text; $('askYes').textContent = yes; d.returnValue = ''; d.showModal();
  return new Promise(r => { $('askYes').onclick = () => d.close('y'); $('askNo').onclick = () => d.close(''); d.onclose = () => r(d.returnValue === 'y'); });
}
const net = () => $('offBar').hidden = navigator.onLine || store.demo;
addEventListener('online', net); addEventListener('offline', net); net();
if ('serviceWorker' in navigator && !store.demo) navigator.serviceWorker.register('sw.js').catch(console.error);
