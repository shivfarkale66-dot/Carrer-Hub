# CareerHub: Deploy Guide (Hinglish)

Frontend = Vercel, Backend = Render (Docker), Database = MySQL cloud.
Order: **1) Database -> 2) Backend -> 3) Frontend -> 4) CORS update**

## 0. Pehle ye karo (security)
Purane zip me Gmail app password aur Brevo API key likhe the. Wo ab leak ho chuke hain:
- Google Account > Security > App passwords: purana password delete karo
- Brevo > SMTP & API > purani API key delete karke nayi banao
- Nayi keys sirf environment variables me daalo, kabhi code me nahi

## 1. Database (MySQL cloud)
Free options: Aiven MySQL, TiDB Cloud, Railway MySQL.
Connection details se ye banao:
`jdbc:mysql://HOST:PORT/DBNAME?useSSL=true&serverTimezone=Asia/Kolkata`
(Tables apne aap ban jayenge, `ddl-auto=update` hai.)

## 2. Backend (Render)
1. Code GitHub pe push karo (Backend/careerhub1 folder repo me ho)
2. Render > New > Web Service > repo select > **Runtime: Docker**, Root Directory: `Backend/careerhub1`
3. Health Check Path: `/api/health`
4. Environment variables:

| Name | Value |
|---|---|
| DB_URL | upar wala jdbc url |
| DB_USERNAME / DB_PASSWORD | database ke credentials |
| JWT_SECRET | 40+ random characters (zaroori) |
| ADMIN_GMAIL / ADMIN_PASSWORD | apna admin login (default 12345678 mat rakhna) |
| BREVO_API_KEY | nayi Brevo key |
| MAIL_FROM | Brevo me verified sender email |
| MAIL_DEV_LOG | false |
| FRONTEND_URL | https://your-app.vercel.app (step 4 me update) |
| CORS_ALLOWED_ORIGINS | https://your-app.vercel.app (step 4 me update) |

Deploy ke baad `https://YOUR-BACKEND.onrender.com/api/health` kholo, `{"status":"UP"}` aana chahiye.
Render free plan 15 min idle ke baad sleep hota hai, pehli request slow hogi.

## 3. Frontend (Vercel)
1. Vercel > New Project > repo > Root Directory: `Frantend/CareerHub`, Framework: Vite
2. Environment variable: `VITE_API_URL` = `https://YOUR-BACKEND.onrender.com` (end me / nahi)
3. Deploy. (`vercel.json` refresh pe 404 hone se bachata hai)

## 4. CORS finish
Vercel ka final URL Render me `FRONTEND_URL` aur `CORS_ALLOWED_ORIGINS` me daalo (end me / nahi), Render redeploy karo.
Multiple origins ho to comma se alag karo.

## Local run
- Backend: `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` (MySQL local chalu ho)
- Frontend: `npm install` then `npm run dev` (VITE_API_URL khali chhodo, proxy use hoga)

## Agar error aaye
- **Login/API pe CORS error**: CORS_ALLOWED_ORIGINS exact Vercel URL hona chahiye
- **Backend start nahi ho raha**: Render logs me DB_URL / password check karo
- **Email nahi ja raha**: MAIL_FROM Brevo me verified hona chahiye, MAIL_DEV_LOG=false
- **Interview video call internet pe connect nahi**: TURN server chahiye (VITE_TURN_* variables)
