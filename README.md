# Watch Party

## Folders
- **backend**: "receptionist". Room mein do logon ko milata hai, chat aur reactions aage bhejta hai, aur PeerJS se dono browsers ka connection karwata hai. Video is server se hokar nahi jaata.
- **frontend**: jo screen par dikhta hai (video, chat, buttons).
  - `src/main.jsx`: home page aur room link
  - `src/Room.jsx`: poora watch party logic

Flow: Host video chalata hai → browser uski live stream banata hai → PeerJS seedha partner ko bhejta hai. Isliye host pause ya seek kare to partner ko wahi dikhta hai. Partner ko file download nahi karni.

## Laptop par chalana
Pehle Node.js (version 20 ya naya) install karo. Zip unzip karke `watch-party` folder mein terminal kholo.

Terminal 1:

    cd backend
    npm install
    npm run dev

Terminal 2:

    cd frontend
    npm install
    npm run dev

Chrome mein http://localhost:5173 kholo → Create Room → naam → Copy link → link ko doosri (incognito) window mein kholo.

Agar folders khud banana chaho (zip ke bina):

    mkdir watch-party
    cd watch-party
    mkdir backend frontend frontend/src

Phir har file ko zip wali jagah par copy karo aur upar wale `npm install` chalao. `package.json` mein saare packages likhe hain. Haath se install karna ho to:

    # backend folder mein
    npm install express cors socket.io peer ws
    # frontend folder mein
    npm install react@18 react-dom@18 socket.io-client peerjs emoji-picker-react
    npm install -D vite@6 @vitejs/plugin-react@4 tailwindcss@3 postcss autoprefixer

## Free hosting

### 1. Code GitHub par daalo
GitHub par khali repo banao, phir `watch-party` folder mein:

    git init
    git add .
    git commit -m "watch party"
    git branch -M main
    git remote add origin https://github.com/YOUR_NAME/watch-party.git
    git push -u origin main

### 2. Backend → Render
1. render.com par GitHub se sign up → New → Web Service → apna repo.
2. Root Directory: `backend` | Build Command: `npm install` | Start Command: `npm start` | Plan: Free.
3. Deploy ke baad URL copy karo, jaise `https://xyz.onrender.com`.

### 3. Frontend → Vercel
1. vercel.com par GitHub se sign up → Add New → Project → wahi repo.
2. Root Directory: `frontend` (Framework: Vite).
3. Environment Variable: `VITE_SERVER_URL` = aapka Render URL.
4. Deploy, phir Vercel URL copy karo.

### 4. Dono ko jodo
Render → Environment → `CLIENT_URL` = aapka Vercel URL (end mein `/` nahi) → Save (redeploy hoga).
Vercel mein `VITE_SERVER_URL` kabhi badlo to frontend ko Redeploy karna zaroori hai.

## Dhyan rakhne wali baatein
- **Host** laptop par Chrome ya Edge use kare.
- **Tab share:** popup mein "Chrome Tab" chuno aur "Also share tab audio" on karo.
- **MKV** har baar nahi chalti (kuch codecs browser support nahi karta). MP4 (H.264 + AAC) sabse safe hai.
- Netflix jaisi DRM wali sites share karne par kaali screen aa sakti hai.
- Render free server 15 minute khaali rehne par so jaata hai; jaagne mein lagbhag 1 minute lagta hai.
- Chat save nahi hoti.
- Host wahi tab khula rakhe jisme room banaya; naye tab mein link kholne par aap guest ban jaoge.
- Kuch mobile/office networks par video connect na ho to ek TURN server chahiye hoga.
