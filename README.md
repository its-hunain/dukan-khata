# Dukan Khata

Chhoti grocery shop ke liye PWA: udhar, rooz ki collection, maal ki payment, dukan ke kharche, aur mahine ka profit 50/50 hisson mein. Backend Firebase (Auth + Firestore + Hosting).

## Setup

### 1. Firebase project
1. https://console.firebase.google.com par naya project banaein.
2. **Authentication** > Sign-in method > **Email/Password** on karein.
3. **Firestore Database** > Create database > **production mode**. Database ka naam `(default)` rehne dein.
4. **Project settings** > Your apps > Web app (`</>`) banaein. Jo config mile us ki values `docs/firebase-config.js` mein daalein. Ye values khufia nahi hotin, data ki hifazat `firestore.rules` karti hain.

### 2. Do accounts
1. Authentication > Users > **Add user**: ek walid sahib ka, ek worker ka (email + password).
2. Har user ka **User UID** copy karein.
3. Firestore mein `members` naam ki collection banaein. Har user ke liye ek document, jis ki **Document ID us ka UID** ho:

| Field | Type | Walid sahib | Worker |
|---|---|---|---|
| `role` | string | `owner` | `worker` |
| `name` | string | un ka naam | us ka naam |

`name` har entry ke sath aur mahine ke hissay par likha aata hai.

### 3. Online karna
App GitHub Pages par hai: **https://its-hunain.github.io/dukan-khata/**

1. **Rules:** Firebase console > Firestore Database > **Rules** mein `firestore.rules` ka poora text paste kar ke **Publish** karein. Ye config daalne se pehle karein.
2. **Config:** GitHub par `docs/firebase-config.js` kholein, pencil se edit kar ke apni values daalein aur commit karein. Chand minute mein link demo se asli app ban jata hai.

`main` par har commit ke baad site khud update hoti hai.

### 4. Phone mein lagana
- **iPhone:** link **Safari** mein kholein > Share > **Add to Home Screen**. Phir naye icon se khol kar login karein (Safari mein kiya hua login icon wali app mein nahi aata).
- **Android:** link **Chrome** mein kholein > menu > **Install app / Add to Home screen**.

### 5. Asli hisaab se pehle ye check karein
- [ ] Worker ke phone se udhar, collection aur maal likhein. Walid ke phone par foran nazar aana chahiye.
- [ ] Dono phones par "Mahina" kholein: naam aur dono hissay ek jaise hon.
- [ ] Worker ke phone par parson ka din kholein: hisaab dikhe, likhne ka form na aaye.
- [ ] Ek mahine ka hisaab register se mila kar dekh lein.
- [ ] Airplane mode mein ek entry likhein, phir net on karein. Dusre phone par aa jani chahiye.

## Kaun kya kar sakta hai

| | Owner | Worker |
|---|---|---|
| Udhar, wapsi, collection, maal likhna ya mitana | Koi bhi din | Sirf aaj aur kal |
| Logon ka khata dekhna | Haan | Haan |
| Mahine ka hisaab aur hissay dekhna | Haan | Haan |
| Kharche likhna ya mitana | Koi bhi mahina | Is mahine aur pichle mahine |

## Hisaab ka tareeqa
- **Asal profit = kul collection − maal ki payment − dukan ke kharche.** Phir profit ka 50% owner ka, 50% worker ka. Nuqsan ho to wo bhi aadha aadha dikhta hai.
- Collection hamesha maal walay ko dene se pehle ki poori raqam likhein. Kharche ke liye bhi yehi: jo raqam collection ginne se pehle galle se nikal chuki ho usay dobara kharche mein na likhein.
- Jo udhar wapas nahi aya wo profit mein shamil nahi. Dukan mein para maal bhi alag se nahi gina jata.
- Udhar aur wapsi collection mein khud jama ya minus nahi hote. Wapsi ka cash galle mein hai to wo collection ki ginti mein pehle se shamil hoga.
- Purane register ka baqi: har banday ka purana baqi ek dafa "Udhar diya" mein likh dein, note mein "purana baqi". Pehle mahine ka "udhar diya" us se zyada nazar aayega.

## Baad mein tabdeeli
`docs/` mein files badal kar `main` par push karein. Agar `firestore.rules` badlein to wo Firebase console mein alag se paste karni hongi. Phone par nayi version app ko do dafa band kar ke kholne se aati hai. Computer par dekhne ke liye: `npx serve docs`. `firebase-config.js` mein `apiKey` khali ho to demo chalta hai; `?role=worker` lagane se worker wala nazara.
