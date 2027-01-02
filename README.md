# Dukan Khata

Chhoti grocery shop ke liye PWA: udhar, rooz ki collection, maal ki payment, dukan ke kharche, aur mahine ka asal profit. Backend Firebase (Auth + Firestore + Hosting).

## Setup

### 1. Firebase project (ho gaya)
Project `dukan-khata-ece17`: Email/Password login on, Firestore Standard `(default)` Mumbai (`asia-south1`) mein, `firestore.rules` publish, aur web config `docs/firebase-config.js` mein.

### 2. Do accounts
1. Authentication > Users > **Add user**. Asli email ki zaroorat nahi, ye do likhein aur apni marzi ka password (kam az kam 6 harf) dein:
   - Irfan: `irfan@dukan-khata-ece17.firebaseapp.com`
   - Tahir: `tahir@dukan-khata-ece17.firebaseapp.com`

   App mein wo sirf `irfan` ya `tahir` aur password likhenge. Password bhool jaen to email se reset nahi hoga: user delete kar ke dobara banaein aur `members` mein naye UID ka document banaein. Hisaab ka data is se nahi jata.
2. Har user ka **User UID** copy karein.
3. Firestore mein `members` naam ki collection banaein. Har user ke liye ek document, jis ki **Document ID us ka UID** ho:

| Field | Type | Irfan | Tahir |
|---|---|---|---|
| `role` | string | `owner` | `worker` |
| `name` | string | `Irfan` | `Tahir` |

`name` har entry ke sath likha aata hai.

### 3. Online karna
App GitHub Pages par hai: **https://its-hunain.github.io/dukan-khata/**

Repo ki Settings > Pages mein Branch `main`, folder `/docs`.

`main` par har commit ke baad site khud update hoti hai.

### 4. Phone mein lagana
- **iPhone:** link **Safari** mein kholein > Share > **Add to Home Screen**. Phir naye icon se khol kar login karein (Safari mein kiya hua login icon wali app mein nahi aata).
- **Android:** link **Chrome** mein kholein > menu > **Install app / Add to Home screen**.

### 5. Asli hisaab se pehle ye check karein
- [ ] Tahir ke phone se udhar, collection aur maal likhein. Irfan ke phone par foran nazar aana chahiye.
- [ ] Dono phones par "Mahina" kholein: profit ek jaisa ho.
- [ ] Tahir ke phone par parson ka din kholein: hisaab dikhe, likhne ka form na aaye.
- [ ] Ek test entry mitaein aur collection badlein: Mahina ke neeche "Tabdeeliyan" mein naam aur waqt aana chahiye.
- [ ] Ek mahine ka hisaab register se mila kar dekh lein.
- [ ] Airplane mode mein ek entry likhein, phir net on karein. Dusre phone par aa jani chahiye.

## Kaun kya kar sakta hai

| | Irfan | Tahir |
|---|---|---|
| Udhar, wapsi, collection, maal likhna ya mitana | Koi bhi din | Sirf aaj aur kal |
| Logon ka khata dekhna | Haan | Haan |
| Mahine ka hisaab dekhna | Haan | Haan |
| Kharche likhna ya mitana | Koi bhi mahina | Is mahine aur pichle mahine |

Har entry par likhne wale ka naam aata hai. Entry mitane ya collection badalne ka record "Tabdeeliyan" mein rehta hai, aur app se koi usay mita nahi sakta.

"Kya liya" aur "Kya maal aya" ke sath mic hai. Android: bola hua Urdu mein khud likha jata hai. Type kiya hua waisa hi rehta hai. iPhone: mic dabane se keyboard khulta hai, phir keyboard ka apna mic dabana hai (Settings > General > Keyboard > Enable Dictation on ho). Net na ho to 12 second tak ki awaz record ho kar entry ke sath lagti hai.

## Hisaab ka tareeqa
- **Asal profit = kul collection − maal ki payment − dukan ke kharche.** Profit dono aapas mein khud baantte hain, app hissay nahi dikhati.
- Collection hamesha maal walay ko dene se pehle ki poori raqam likhein. Kharche ke liye bhi yehi: jo raqam collection ginne se pehle galle se nikal chuki ho usay dobara kharche mein na likhein.
- Jo udhar wapas nahi aya wo profit mein shamil nahi. Dukan mein para maal bhi alag se nahi gina jata.
- Udhar aur wapsi collection mein khud jama ya minus nahi hote. Wapsi ka cash galle mein hai to wo collection ki ginti mein pehle se shamil hoga.
- Purane register ka baqi: har banday ka purana baqi ek dafa "Udhar diya" mein likh dein, note mein "purana baqi". Pehle mahine ka "udhar diya" us se zyada nazar aayega.

## Baad mein tabdeeli
`docs/` mein files badal kar `main` par push karein. Agar `firestore.rules` badlein to wo Firebase console mein alag se paste karni hongi. Phone par nayi version app ko do dafa band kar ke kholne se aati hai. Computer par dekhne ke liye: `npx serve docs`. `firebase-config.js` mein `apiKey` khali ho to demo chalta hai; `?role=worker` lagane se Tahir wala nazara.
