// Mic: jahan ho sake bola hua likh deta hai (Android), warna chhoti si awaz record karta hai (iPhone, ya net na ho).
// iPhone ki Home Screen app mein SpeechRecognition bharosemand nahi, is liye wahan seedha recording.
import { roman } from './roman.js';
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const MAX_SEC = 12, MAX_BYTES = 600000;
let canType = !!SR && !iOS;
const ICON = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };

export function addMic(input, toast) {
  const wrap = el('span', 'mic'), btn = el('button', 'micbtn'), info = el('div', 'micinfo');
  btn.type = 'button'; btn.innerHTML = ICON; btn.setAttribute('aria-label', 'Bol kar batayein');
  input.dir = 'auto'; input.replaceWith(wrap); wrap.append(input, btn); wrap.closest('label').after(info); info.hidden = true;
  let stop = null, done = Promise.resolve(), voice = null, url = null, gen = 0;

  const busy = msg => { btn.classList.toggle('on', !!msg); btn.setAttribute('aria-label', msg ? 'Rokein' : 'Bol kar batayein'); show(msg); };
  function show(msg) {
    info.replaceChildren(); info.hidden = !msg && !voice;
    if (msg) info.append(el('span', '', msg));
    else if (voice) {
      const p = el('button', 'play', '▶ Awaz sunein'), x = el('button', 'play', '× Hatayein'); p.type = x.type = 'button';
      p.onclick = () => new Audio(url).play().catch(() => toast('Awaz nahi chali.', true)); x.onclick = clear; info.append(p, x);
    }
  }
  function clear() { gen++; stop?.(); voice = null; if (url) URL.revokeObjectURL(url); url = null; show(); }

  function dictate() {
    const r = new SR(), base = input.value.trim(), g = gen; let fallback = false;
    r.lang = 'hi-IN'; r.interimResults = true; stop = () => r.stop();
    busy('Bolein, sun raha hun… rokne ke liye dobara dabayein');
    done = new Promise(ok => {
      r.onresult = e => { if (g === gen) input.value = [base, roman([...e.results].map(x => x[0].transcript).join(' ')).replace(/\s+/g, ' ').trim()].filter(Boolean).join(' ').slice(0, 100); };
      r.onerror = e => {
        if (e.error === 'no-speech') toast('Awaz nahi aayi, dobara bolein.', true);
        else if (e.error === 'not-allowed') toast('Mic ki ijazat dein, phir dobara dabayein.', true);
        else if (e.error !== 'aborted') { fallback = true; if (e.error !== 'network') canType = false; }
      };
      r.onend = () => { stop = null; busy(); if (fallback && g === gen) record(); ok(); };
      try { r.start(); } catch { stop = null; busy(); ok(); }
    });
  }

  function record() {
    const g = gen; let cancelled = false; stop = () => { cancelled = true; };
    busy('Mic khul raha hai…');
    done = (async () => {
      let stream;
      try {
        if (!window.MediaRecorder || !navigator.mediaDevices) throw 0;
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled || g !== gen) return;
        const mimeType = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t));
        const m = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 24000 }), parts = [];
        m.ondataavailable = e => e.data.size && parts.push(e.data);
        const ended = new Promise(r => m.onstop = r), finish = () => m.state !== 'inactive' && m.stop();
        m.start(); stop = finish; busy('Bolein, record ho raha hai… rokne ke liye dobara dabayein');
        const t = setTimeout(finish, MAX_SEC * 1000); await ended; clearTimeout(t);
        if (g !== gen) return;
        const blob = new Blob(parts, { type: (m.mimeType || mimeType || 'audio/mp4').split(';')[0] });
        if (!blob.size) return toast('Awaz nahi aayi, dobara bolein.', true);
        if (blob.size > MAX_BYTES) return toast('Awaz lambi ho gayi, thora chhota bolein.', true);
        voice = { bytes: new Uint8Array(await blob.arrayBuffer()), type: blob.type };
        if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
      } catch (e) {
        toast(e?.name === 'NotAllowedError' ? 'Mic ki ijazat dein, phir dobara dabayein.' : 'Is phone par mic nahi chala.', true);
      } finally { stream?.getTracks().forEach(t => t.stop()); stop = null; busy(); }
    })();
  }

  btn.onclick = () => { if (stop) return stop(); document.activeElement?.blur(); canType && navigator.onLine ? dictate() : record(); };
  return {
    clear,
    // Save dabate waqt mic chal raha ho to pehle us ka kaam poora hone dein
    async finish() { for (let i = 0; i < 3 && stop; i++) { stop(); await Promise.race([done, new Promise(r => setTimeout(r, 2500))]); } return voice; }
  };
}

// iPhone sirf us player ko chalne deta hai jo dabane ke foran baad chala ho, is liye pehle khamosh awaz
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const player = new Audio(), urls = new Map();
export async function playVoice(id, load, toast) {
  if (!urls.has(id)) {
    player.src = SILENT; player.play().catch(() => {});
    try { const v = await load(id); if (!v) throw 0; urls.set(id, URL.createObjectURL(new Blob([v.bytes], { type: v.type }))); }
    catch { return toast('Awaz nahi khuli. Internet check karein.', true); }
  }
  player.src = urls.get(id);
  player.play().catch(() => toast('Dobara dabayein.', true));
}
