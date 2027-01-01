// Demo: Firebase ke baghair, misaal ke data ke sath. Bilkul wohi functions jo store-firebase.js mein hain.
import { today, addDays, monthOf, addMonths } from './util.js';
const KEY = 'dukan-demo-3';

function seed() {
  const s = { n: 0, customers: [], udhar: [], days: {}, purchases: [], expenses: [], logs: [] }, t = today();
  const names = ['Aslam bhai', 'Rashid Tailor', 'Bilal', 'Haji Sahib', 'Nasreen baji'];
  const sup = ['Cold drink wala', 'Biscuit wala', 'Atta chakki', 'Doodh wala'];
  for (let i = 40; i >= 1; i--) {
    const d = addDays(t, -i);
    put(s, 'col', { day: d, amount: 18000 + (i * 3701) % 9000 });
    if (i % 2) put(s, 'maal', { day: d, supplier: sup[i % 4], amount: 4000 + (i * 1733) % 7000, note: '' });
    if (i % 3) put(s, 'udhar', { day: d, name: names[i % 5], type: 'udhar', amount: 200 + (i * 130) % 900, note: '' });
    if (i % 7 === 0) put(s, 'udhar', { day: d, name: names[i % 5], type: 'wapsi', amount: 500, note: '' });
  }
  const m = addMonths(monthOf(t), -1);
  [['Kiraya', 25000], ['Bijli', 14300], ['Shopper aur safai', 2150]].forEach(([title, amount]) => put(s, 'kharcha', { month: m, title, amount }));
  return s;
}
const voices = new Map();
function put(s, kind, { voice: v, ...e }) {
  const id = 'x' + ++s.n, at = Date.now() + s.n;
  if (v) { voices.set(id, v); e.voice = true; }
  if (kind === 'kharcha') return s.expenses.push({ ...e, id, at, by: 'Demo' });
  const day = s.days[e.day] ??= { day: e.day };
  if (kind === 'col') { day.collection = e.amount; day.collectionBy = 'Demo'; }
  if (kind === 'maal') { s.purchases.push({ ...e, id, at, by: 'Demo' }); day.maal = (day.maal || 0) + e.amount; }
  if (kind === 'udhar') {
    let c = e.customer ? s.customers.find(c => c.id === e.customer.id) : s.customers.find(c => c.name === e.name);
    if (!c) s.customers.push(c = { id: 'c' + s.n, name: e.name, balance: 0 });
    c.balance += e.type === 'udhar' ? e.amount : -e.amount;
    day[e.type] = (day[e.type] || 0) + e.amount;
    s.udhar.push({ day: e.day, customerId: c.id, name: c.name, type: e.type, amount: e.amount, note: e.note, voice: e.voice, id, at, by: 'Demo' });
  }
}

export function createStore() {
  let s, subs = new Set();
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  s ||= seed();
  const changed = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} subs.forEach(f => f()); };
  const log = l => { if (l) s.logs.push({ ...l, by: 'Demo', at: Date.now(), id: 'l' + ++s.n }); };
  const watch = (get, cb) => { const f = () => cb(structuredClone(get())); subs.add(f); queueMicrotask(() => subs.has(f) && f()); return () => subs.delete(f); };
  const role = new URLSearchParams(location.search).get('role') === 'worker' ? 'worker' : 'owner';
  return {
    demo: true,
    getVoice: async id => voices.get(id),
    onUser: cb => queueMicrotask(() => cb({ uid: 'demo', role, name: 'Demo' })),
    login: async () => {}, logout: async () => {},
    watchCustomers: cb => watch(() => s.customers, cb),
    watchUdhar: (d, cb) => watch(() => s.udhar.filter(e => e.day === d), cb),
    watchLedger: (id, cb) => watch(() => s.udhar.filter(e => e.customerId === id), cb),
    watchDay: (d, cb) => watch(() => s.days[d] || {}, cb),
    watchPurchases: (d, cb) => watch(() => s.purchases.filter(e => e.day === d), cb),
    watchMonth: (m, cb) => watch(() => Object.values(s.days).filter(d => Math.floor(d.day / 100) === m), cb),
    watchExpenses: (m, cb) => watch(() => s.expenses.filter(e => e.month === m), cb),
    watchLogs: (m, cb) => watch(() => s.logs.filter(l => l.month === m), cb),
    watchMembers: cb => watch(() => [{ role: 'owner', name: 'Irfan' }, { role: 'worker', name: 'Tahir' }], cb),
    addExpense(e) { put(s, 'kharcha', e); changed(); },
    deleteExpense(m, e, l) { log(l); s.expenses = s.expenses.filter(x => x.id !== e.id); changed(); },
    addUdhar(e) { put(s, 'udhar', e); changed(); },
    deleteUdhar(e, l) {
      log(l);
      s.udhar = s.udhar.filter(x => x.id !== e.id);
      s.customers.find(c => c.id === e.customerId).balance += e.type === 'udhar' ? -e.amount : e.amount;
      s.days[e.day][e.type] -= e.amount; changed();
    },
    setCollection(day, amount, l) { log(l); put(s, 'col', { day, amount }); changed(); },
    addPurchase(e) { put(s, 'maal', e); changed(); },
    deletePurchase(day, p, l) { log(l); s.purchases = s.purchases.filter(x => x.id !== p.id); s.days[day].maal -= p.amount; changed(); }
  };
}
