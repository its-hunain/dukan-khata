// Din ko number ke taur par rakhte hain: 2 January 2027 = 20270102
const D = ['Itwar','Peer','Mangal','Budh','Jumerat','Juma','Hafta'];
const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export const today = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date()).map(x => [x.type, +x.value]));
  return p.year * 10000 + p.month * 100 + p.day;
};
const toDate = d => new Date(Date.UTC(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100));
const toKey = t => t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
export const addDays = (d, n) => { const t = toDate(d); t.setUTCDate(t.getUTCDate() + n); return toKey(t); };
// Mahina: 202701
export const monthOf = d => Math.floor(d / 100);
export const addMonths = (m, n) => { const i = Math.floor(m / 100) * 12 + (m % 100) - 1 + n; return Math.floor(i / 12) * 100 + i % 12 + 1; };
export const monthName = m => `${M[m % 100 - 1]} ${Math.floor(m / 100)}`;
export const dayName = d => D[toDate(d).getUTCDay()];
export const dayLong = d => `${dayName(d)}, ${d % 100} ${M[monthOf(d) % 100 - 1]}`;
export const dayShort = d => `${d % 100} ${M[monthOf(d) % 100 - 1].slice(0, 3)}`;

export const rs = n => (n < 0 ? '−' : '') + 'Rs ' + Math.abs(n).toLocaleString('en-US');
export const num = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US');
// Urdu keyboard ke hindsay bhi chalein; paisay (.50) chhor diye jate hain
export const digits = s => s.replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6F0).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660)
  .split('.')[0].replace(/\D/g, '').slice(0, 8);
export const norm = s => s.trim().replace(/\s+/g, ' ').toLowerCase();
