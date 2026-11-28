# Deployment guide

Stack: **MongoDB Atlas** (database) + **Render** (Express API) + **Vercel** or **Netlify** (React app). All three have free tiers.

## 1. MongoDB Atlas
1. Create a free account at https://www.mongodb.com/atlas and create a **free M0 cluster**.
2. *Database Access* -> add a database user (username + password). Keep them safe.
3. *Network Access* -> add IP `0.0.0.0/0` (allow from anywhere; Render's IPs change).
4. *Connect* -> *Drivers* -> copy the connection string:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/bookswap?retryWrites=true&w=majority`
5. (Optional) Seed the cloud database from your laptop: put that string in `server/.env` as `MONGO_URI`, run `npm run seed`, then switch back.

## 2. Backend on Render
1. Push the project to GitHub (never commit `.env`; it is git-ignored).
2. Render dashboard -> **New +** -> **Web Service** -> connect the repo.
3. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Environment** variables:

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas connection string |
| `JWT_ACCESS_SECRET` | a long random string (32+ chars) |
| `JWT_REFRESH_SECRET` | a different long random string |
| `CLIENT_URL` | your frontend URL, e.g. `https://bookswap.vercel.app` (no trailing slash) |
| `COOKIE_SAMESITE` | `none` (required because frontend and API are on different domains) |

5. Deploy. Test `https://<your-service>.onrender.com/api/health` -> `{"success":true,"status":"ok"}`.
   Free instances sleep after inactivity; the first request can take ~30 s.

## 3. Frontend on Vercel
1. Vercel -> **Add New Project** -> import the repo.
2. **Root Directory:** `client`. Framework preset: **Vite** (build `npm run build`, output `dist`).
3. **Environment variable:** `VITE_API_URL` = `https://<your-service>.onrender.com` (no trailing slash, no `/api`).
4. Add `client/vercel.json` so deep links like `/browse` work (already included in this repo):
   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```
5. Deploy, then copy the Vercel URL into Render's `CLIENT_URL` and redeploy the API (CORS + cookies need the exact origin).

### Netlify alternative
Base directory `client`, build command `npm run build`, publish directory `client/dist`, env var `VITE_API_URL`. The file `client/public/_redirects` (included) handles SPA routing.

## 4. Checklist
- [ ] `/api/health` works on Render
- [ ] Register + login works from the deployed frontend (the refresh cookie needs `COOKIE_SAMESITE=none` and HTTPS)
- [ ] Add the deployed links to your README and the submission form
- [ ] Rotate any secret that was ever committed by mistake
