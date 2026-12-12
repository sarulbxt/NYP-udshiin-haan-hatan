# Үдшийн хаан ба хатан — Vercel

A New Year voting page. The 30 nominees are also the voters: each person logs in by choosing their own name, votes for one king and one queen (never themselves), and can change it until voting closes. The organizer logs in with a password to add photos, edit names, open or close voting and reveal the results.

## What's inside

| File | What it does |
|---|---|
| `index.html` | The whole page: design, voting, results and admin mode |
| `logo.png` | Master Түншлэл logo |
| `api/state.js` | Sends the names, settings, vote count and (when revealed) results |
| `api/login.js` | Logs a person in by choosing their name (locks the name to that phone) |
| `api/vote.js` | Saves or changes the logged-in person's vote (not for themselves) |
| `api/admin.js` | Organizer actions: login, open/close, reveal, edit, delete, photo upload, reset |
| `api/photo.js` | Serves uploaded photos |
| `lib/store.js` | Talks to the Redis database |
| `lib/defaults.js` | The starting list of 30 nominees, used only the first time |

## Deploy (about 10 minutes)

### 1. Put the project on Vercel
**Option A: GitHub (no command line)**
1. Create a new repository on github.com and choose **Add file → Upload files**. Drag in everything from this folder (not the `node_modules` folder, if you have one).
2. On vercel.com, choose **Add New → Project**, import that repository and click **Deploy**. Keep the default settings, with Framework Preset set to "Other".

**Option B: Vercel CLI**
```bash
npm i -g vercel
cd udshiin-khaan-khatan
vercel          # log in and answer the questions (defaults are fine)
```

### 2. Add the database (free)
In your Vercel project, go to **Storage → Create Database**, choose **Upstash for Redis**, select the free plan and connect it to this project. Vercel adds the connection keys for you (`KV_REST_API_URL`, `KV_REST_API_TOKEN`).

### 3. Set the organizer password
Go to **Settings → Environment Variables**, add `ADMIN_PASSWORD` with a password of your choice, and save.

### 4. Redeploy
Go to **Deployments**, open the ⋯ menu on the latest deployment and choose **Redeploy**. With the CLI, run `vercel --prod` instead. The database and password take effect only after a redeploy.

## Using it
- Share the site link with everyone.
- To get the organizer controls, scroll to the bottom and tap **Зохион байгуулагч нэвтрэх**, then enter the password. The **Удирдлага** bar appears.
- To add photos, turn on **Засах горим**, tap a card, then tap **Зураг сонгох** and **Хадгалах**.
- At the end of the night, press **Санал хураалт хаах**, then **Үр дүн харуулах**.

## Good to know
- Each name is locked to the first phone that logs in with it. If someone picks the wrong name or changes phone, the organizer presses **Чөлөөлөх** next to that name in **Оролцогчид**; their vote is kept.
- A phone that has voted under one name can't log in as another name.
- **Саналыг тэглэх** clears all votes and all logins.
- The page updates every 8 seconds, so new votes and changes show up without a reload.
- The free Upstash plan is enough for one evening.
- To start over with the original 30 names, delete the `candidates` key in the Upstash console.
