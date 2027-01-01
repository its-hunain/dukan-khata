/* Firestore ka dhancha
   members/{uid}                role: 'owner' | 'worker', name
   customers/{id}               name, balance
   udhar/{id}                   day, customerId, name, type, amount, note, by, at
   days/{yyyymmdd}              day, collection, maal, udhar, wapsi   (din ke totals)
   days/{yyyymmdd}/purchases/{id}  supplier, amount, note, by, at
   months/{yyyymm}/expenses/{id}   title, amount, by, at
   voices/{entry id}            data (awaz), type            (jis entry mein voice: true ho)
   logs/{id}                    month, text, info, by, uid, at   (mitayi/badli entries; rules isay lazmi karte hain)
   Har entry aur us ka total ek hi batch mein likhte hain, is liye dono hamesha milte hain. */
import * as F from './vendor/firebase.js';
import { firebaseConfig } from './firebase-config.js';

export function createStore(onError, config = firebaseConfig) {
  const app = F.initializeApp(config);
  const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
  const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  const col = (...p) => F.collection(db, ...p), ref = (...p) => F.doc(db, ...p), inc = F.increment;
  const list = (q, cb) => F.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), onError);
  const dayRef = d => ref('days', String(d));
  // Offline mein commit ka jawab net aane par milta hai, is liye intezar nahi karte
  const send = b => { b.commit().catch(onError); };
  let who = '';
  // Mitane ka log usi id par banta hai jo entry ki thi, rules isi se check karte hain
  const log = (b, id, l) => b.set(ref('logs', id), { ...l, by: who, uid: auth.currentUser?.uid || '', at: F.serverTimestamp() });

  const voiceDoc = (b, id, v) => { if (v) b.set(ref('voices', id), { data: F.Bytes.fromUint8Array(v.bytes), type: v.type }); return v ? { voice: true } : {}; };

  return {
    demo: false,
    async getVoice(id) { const d = (await F.getDoc(ref('voices', id))).data(); return d && { bytes: d.data.toUint8Array(), type: d.type }; },
    onUser(cb) {
      let off = () => {};
      F.onAuthStateChanged(auth, u => {
        off(); off = () => {};
        if (!u) return cb(null);
        off = F.onSnapshot(ref('members', u.uid), { includeMetadataChanges: true }, s => {
          const m = s.data();
          if (m) { who = m.name || ''; cb({ uid: u.uid, role: m.role, name: who }); }
          else if (!s.metadata.fromCache) cb({ uid: u.uid, role: null });
        }, () => cb({ uid: u.uid, role: null }));
      });
    },
    // Firebase ko email chahiye, logon ko nahi: "irfan" khud irfan@<authDomain> ban jata hai
    login(name, password) {
      const n = name.trim().toLowerCase().replace(/\s+/g, '');
      return F.signInWithEmailAndPassword(auth, n.includes('@') ? n : `${n}@${config.authDomain}`, password);
    },
    logout: () => F.signOut(auth),

    watchCustomers: cb => list(col('customers'), cb),
    watchUdhar: (day, cb) => list(F.query(col('udhar'), F.where('day', '==', day)), cb),
    watchLedger: (id, cb) => list(F.query(col('udhar'), F.where('customerId', '==', id)), cb),
    watchDay: (day, cb) => F.onSnapshot(dayRef(day), s => cb(s.data() || {}), onError),
    watchPurchases: (day, cb) => list(col('days', String(day), 'purchases'), cb),
    watchMonth: (m, cb) => list(F.query(col('days'), F.where('day', '>=', m * 100), F.where('day', '<=', m * 100 + 31)), cb),

    watchExpenses: (m, cb) => list(col('months', String(m), 'expenses'), cb),
    watchLogs: (m, cb) => F.onSnapshot(F.query(col('logs'), F.where('month', '==', m)), s => cb(s.docs.map(d => {
      const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, at: x.at.toMillis() };
    })), onError),
    watchMembers: cb => list(col('members'), cb),

    addExpense({ month, title, amount }) {
      const b = F.writeBatch(db);
      b.set(F.doc(col('months', String(month), 'expenses')), { title, amount, by: who, at: Date.now() });
      send(b);
    },
    deleteExpense(month, e, l) { const b = F.writeBatch(db); log(b, e.id, l); b.delete(ref('months', String(month), 'expenses', e.id)); send(b); },
    addUdhar({ day, customer, name, type, amount, note, voice }) {
      const b = F.writeBatch(db), c = customer ? ref('customers', customer.id) : F.doc(col('customers'));
      b.set(c, { name, balance: inc(type === 'udhar' ? amount : -amount) }, { merge: true });
      const r = F.doc(col('udhar'));
      b.set(r, { day, customerId: c.id, name, type, amount, note, by: who, at: Date.now(), ...voiceDoc(b, r.id, voice) });
      b.set(dayRef(day), { day, [type]: inc(amount) }, { merge: true });
      send(b);
    },
    deleteUdhar(e, l) {
      const b = F.writeBatch(db); log(b, e.id, l);
      b.delete(ref('udhar', e.id)); if (e.voice) b.delete(ref('voices', e.id));
      b.set(ref('customers', e.customerId), { balance: inc(e.type === 'udhar' ? -e.amount : e.amount) }, { merge: true });
      b.set(dayRef(e.day), { day: e.day, [e.type]: inc(-e.amount) }, { merge: true });
      send(b);
    },
    setCollection(day, amount, l) {
      const b = F.writeBatch(db), d = { day, collection: amount, collectionBy: who };
      if (l) { d.collectionLog = F.doc(col('logs')).id; log(b, d.collectionLog, l); }
      b.set(dayRef(day), d, { merge: true });
      send(b);
    },
    addPurchase({ day, supplier, amount, note, voice }) {
      const b = F.writeBatch(db);
      const r = F.doc(col('days', String(day), 'purchases'));
      b.set(r, { supplier, amount, note, by: who, at: Date.now(), ...voiceDoc(b, r.id, voice) });
      b.set(dayRef(day), { day, maal: inc(amount) }, { merge: true });
      send(b);
    },
    deletePurchase(day, p, l) {
      const b = F.writeBatch(db); log(b, p.id, l);
      b.delete(ref('days', String(day), 'purchases', p.id)); if (p.voice) b.delete(ref('voices', p.id));
      b.set(dayRef(day), { day, maal: inc(-p.amount) }, { merge: true });
      send(b);
    }
  };
}
