// Bola hua Devanagari mein aata hai (us mein zer zabar likhe hote hain, Urdu script mein nahi), yahan Roman Urdu banta hai.
const C = { क:'k',ख:'kh',ग:'g',घ:'gh',ङ:'n',च:'ch',छ:'chh',ज:'j',झ:'jh',ञ:'n',ट:'t',ठ:'th',ड:'d',ढ:'dh',ण:'n',त:'t',थ:'th',द:'d',ध:'dh',न:'n',
  प:'p',फ:'f',ब:'b',भ:'bh',म:'m',य:'y',र:'r',ल:'l',ळ:'l',व:'w',श:'sh',ष:'sh',स:'s',ह:'h' };
const NUKTA = { क:'q',ख:'kh',ग:'gh',ज:'z',ड:'r',ढ:'rh',फ:'f',झ:'zh',य:'y' };
const SIGN = { 'ा':'a','ि':'i','ी':'ee','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ॉ':'o','ॅ':'e','ृ':'ri','ॆ':'e','ॊ':'o' };
const VOWEL = { अ:'a',आ:'a',इ:'i',ई:'ee',उ:'u',ऊ:'oo',ए:'e',ऐ:'ai',ओ:'o',औ:'au',ऑ:'o',ऍ:'e',ऋ:'ri' };
// Dukan ke aam lafz, jaise log likhte hain
const WORDS = {};
`चीनी cheeni|घी ghee|आटा aata|आटे aatay|मैदा maida|सूजी sooji|बेसन besan|चावल chawal|दाल daal|दालें daalein|चना chana|चने chanay|तेल tel|दूध doodh|दही dahi|मक्खन makkhan|अंडा anda|अंडे anday|अण्डे anday
डबल double|ब्रेड bread|रस rusk|बिस्किट biscuit|बिस्कुट biscuit|बिस्कट biscuit|केक cake|चाय chai|पत्ती patti|चायपत्ती chai patti|कॉफी coffee|कॉफ़ी coffee|नमक namak|मिर्च mirch|मिर्ची mirch|हल्दी haldi|मसाला masala|मसाले masalay
प्याज pyaz|प्याज़ pyaz|आलू aaloo|टमाटर tamatar|लहसुन lehsan|अदरक adrak|फल phal|फूल phool|साबुन sabun|शैंपू shampoo|शैम्पू shampoo|सर्फ surf|सर्फ़ surf|टिश्यू tissue|टूथपेस्ट toothpaste|पेस्ट paste|क्रीम cream
कोल्ड cold|ड्रिंक drink|ड्रिंक्स drinks|पेप्सी Pepsi|कोक Coke|जूस juice|पानी pani|बोतल bottle|बोतलें bottlein|चिप्स chips|लेज Lays|टॉफी toffee|टॉफ़ी toffee|चॉकलेट chocolate|आइसक्रीम ice cream|सिगरेट cigarette|माचिस machis
किलो kilo|ग्राम gram|लीटर litre|पैकेट packet|डिब्बा dabba|डिब्बे dabbay|कार्टन carton|पेटी peti|बोरी bori|बोरा bora|दर्जन darjan|पाव pao|आधा aadha|आधी aadhi|डेढ़ dairh|ढाई dhai|पांच paanch|पाँच paanch|छह chay|छः chay|आठ aath
पाउडर powder|नूडल्स noodles|नूडल noodle|पैंपर pampers|पैंपर्स pampers|पेंपर pampers|झाड़ू jharu|फिनाइल phenyl|शुगर sugar|एग egg|मिल्क milk|पैक pack|बड़ा bara|छोटा chota
और aur|में mein|मैं mein|है hai|हैं hain|का ka|के ke|की ki|को ko|से se|ने ne|ये ye|यह ye|वो wo|वह wo|आया aya|आए aye|आई aayi|लिया liya|लिए liye|दिया diya|रुपये rupay|रुपए rupay|भाई bhai|वाला wala|वाले walay|नहीं nahi`
  .split(/[|\n]/).forEach(x => { const i = x.indexOf(' '); WORDS[x.slice(0, i).normalize('NFD')] = x.slice(i + 1); });

function word(w) {
  if (WORDS[w]) return WORDS[w];
  const u = []; // har harf: c = harf, v = awaz, auto = likhi hui nahi, khud "a"
  for (let i = 0; i < w.length; i++) {
    const ch = w[i], last = u[u.length - 1];
    if (C[ch]) { const n = w[i + 1] === '़'; u.push({ c: n ? NUKTA[ch] || C[ch] : C[ch], v: 'a', auto: true, n: '' }); if (n) i++; }
    else if (VOWEL[ch]) u.push({ c: '', v: VOWEL[ch], n: '' });
    else if (SIGN[ch] && last) { last.v = SIGN[ch]; last.auto = false; }
    else if (ch === '्' && last) { last.v = ''; last.auto = false; }
    else if ((ch === 'ं' || ch === 'ँ') && last) last.n = C[w[i + 1]] && 'पफबभम'.includes(w[i + 1]) ? 'm' : 'n';
    else if (ch === 'ः') continue;
    else u.push({ c: ch, v: '', n: '' });
  }
  const end = u.length - 1;
  if (end > 0 && u[end].auto && !u[end].n) u[end].v = '';
  for (let i = end - 1; i > 0; i--) if (u[i].auto && !u[i].n && u[i - 1].v && u[i + 1].v) u[i].v = '';
  if (end > 0 && !u[end].n) { if (u[end].v === 'ee') u[end].v = 'i'; }
  return u.map(x => x.c + x.v + x.n).join('').replace(/chchh/g, 'chh');
}
export const roman = s => s.normalize('NFD').replace(/[\u0900-\u0963\u0970-\u097F]+/g, word)
  .replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/।/g, '.');
