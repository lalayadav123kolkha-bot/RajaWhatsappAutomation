import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const ENV_BLOCK = `PORT=3000
NODE_ENV=production
FIREBASE_PROJECT_ID=your-firebase-project-id
RATE_LIMIT_PER_MINUTE=5
TYPING_DELAY_MIN_MS=2000
TYPING_DELAY_MAX_MS=4000
ALLOWED_ORIGINS=https://your-app.onrender.com`;

const BUILD_CMD = `npm install && npm run build`;
const START_CMD = `npm start`;

function CopySnippet({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-emerald-800 hover:underline cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs font-mono bg-slate-900 text-slate-100 rounded-lg overflow-x-auto leading-relaxed">
        {value}
      </pre>
    </div>
  );
}

export function DeployGuideView() {
  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">1. Firebase Setup (Free Spark Plan)</h2>
        <ol className="text-sm text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
          <li>Open Firebase Console and create or select your project on the free Spark plan.</li>
          <li>Enable <span className="font-medium text-slate-900">Authentication → Sign-in method</span> (Google is pre-configured here; toggle Email/Password if you want password logins).</li>
          <li>Under <span className="font-medium text-slate-900">Authentication → Settings → Authorized domains</span>, add your Render domain (e.g. <span className="font-mono text-xs">your-app.onrender.com</span>).</li>
          <li>Deploy the included <span className="font-mono text-xs">firestore.rules</span> file so every user’s schedules, auto-replies, and forwarding rules remain strictly private.</li>
        </ol>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">2. Deploy on Render (Free Web Service)</h2>
          <p className="text-sm text-slate-600">
            Connect your GitHub repository to Render as a <span className="font-medium text-slate-900">Web Service</span> on the Free tier.
          </p>
        </div>

        <CopySnippet label="Build Command" value={BUILD_CMD} />
        <CopySnippet label="Start Command" value={START_CMD} />
        <CopySnippet label="Environment Variables" value={ENV_BLOCK} />
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">3. Keep Alive 24/7 with UptimeRobot</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Render’s free tier spins down after 15 minutes of inactivity. Point a free UptimeRobot HTTP monitor (every 5 minutes) to your health endpoint:
        </p>
        <CopySnippet label="Health Check URL" value="https://your-app.onrender.com/health" />
        <p className="text-xs text-slate-500 leading-relaxed">
          The endpoint returns HTTP 200 JSON with uptime and active WhatsApp session count. Note: Render free instances use ephemeral disk storage—re-pair with a fresh 8-digit code after a full container redeploy.
        </p>
      </section>
    </div>
  );
}
