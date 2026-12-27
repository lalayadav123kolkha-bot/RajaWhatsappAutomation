# Deploying RelayDesk on Render + Firebase (Free Tier)

## 1. Firebase Setup
1. Open the [Firebase Console](https://console.firebase.google.com/) and use your project on the free **Spark** plan.
2. Under **Authentication → Sign-in method**, ensure **Google** is enabled (and optionally enable **Email/Password**).
3. Under **Authentication → Settings → Authorized domains**, add your Render domain (`your-app.onrender.com`).
4. Ensure Firestore rules from `firestore.rules` are deployed to keep each user's schedules, auto-replies, and forwarding rules isolated.

## 2. Render Web Service Setup
1. Push this project to a GitHub repository.
2. In Render, select **New → Web Service**, connect your repo, and choose the **Free** instance type.
3. Configure commands:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Add environment variables from `.env.example`:
   - `PORT=3000`
   - `NODE_ENV=production`
   - `FIREBASE_PROJECT_ID=<your-project-id>`
   - `SUPABASE_URL=<your-supabase-project-url>`
   - `SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>` (server-side secret; never expose to the client)
   - `RATE_LIMIT_PER_MINUTE=5`
   - `TYPING_DELAY_MIN_MS=2000`
   - `TYPING_DELAY_MAX_MS=4000`
   - `ALLOWED_ORIGINS=https://your-app.onrender.com`
5. In Supabase **SQL Editor**, run the contents of `SUPABASE_SCHEMA.sql` once to create the private `baileys_sessions` table.
6. Set Render's **Health Check Path** to `/health`.

## 3. UptimeRobot 24/7 Keep-Alive
1. Create a free monitor in [UptimeRobot](https://uptimerobot.com/).
2. Choose **HTTP(s)**, set the URL to `https://your-app.onrender.com/health`, and interval to **5 minutes**.

## Anti-Ban Notes
- Bulk messaging, CSV imports, and multi-recipient lists are disabled by design.
- Every automated message triggers `composing` presence for a random 2–4 second pause before sending.
- Each user is rate-limited to 5 automated messages per minute across schedules, auto-replies, and forwards.
