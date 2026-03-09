# IronClad Auto — AI Scheduling System

AI-powered scheduling chatbot for auto repair shops. Built with Next.js + Google Gemini (free).

---

## 🚀 Deploy to Vercel in 5 Minutes

### Step 1 — Get a Free Gemini API Key
1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key (starts with `AIza...`)

### Step 2 — Upload to GitHub
1. Go to **https://github.com** and create a free account (if you don't have one)
2. Click **"New repository"** → name it `ironclad-auto` → click **Create**
3. Upload all the files from this folder to the repo
   - Click **"uploading an existing file"** on the repo page
   - Drag and drop all the files/folders in
   - Click **"Commit changes"**

### Step 3 — Deploy on Vercel
1. Go to **https://vercel.com** and sign up with your GitHub account
2. Click **"Add New Project"**
3. Select your `ironclad-auto` repository → click **Import**
4. Before clicking Deploy, click **"Environment Variables"** and add:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** paste your key from Step 1
5. Click **Deploy**
6. Done! Vercel gives you a live URL like `https://ironclad-auto.vercel.app`

---

## 🖥️ Run Locally (for testing)

```bash
# 1. Install dependencies
npm install

# 2. Create your env file
cp .env.local.example .env.local
# Then open .env.local and paste your Gemini API key

# 3. Start the dev server
npm run dev

# 4. Open http://localhost:3000
```

---

## 🔧 Customize for Your Shop

All customization is in `app/SchedulingApp.js`:

```js
const SHOP_NAME = "IronClad Auto";  // ← Change shop name

const SERVICES = [
  { id: "oil", label: "Oil Change", duration: 45, price: 59 },
  // ← Add, remove, or edit services here
];

const TIME_SLOTS = ["8:00 AM", "9:00 AM", ...];  // ← Change hours
```

---

## 📁 Project Structure

```
ironclad-auto/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.js       ← Secure backend (hides your API key)
│   ├── layout.js              ← Page wrapper
│   ├── page.js                ← Home page
│   └── SchedulingApp.js       ← Main UI component
├── .env.local.example         ← Copy this to .env.local
├── .gitignore
├── next.config.js
├── package.json
└── README.md
```

---

## 💡 How It Works

- Customer chats with the AI bot on the right
- AI collects name, phone, vehicle, service, date & time
- Confirmed bookings appear live on the admin calendar (left panel)
- Your Gemini API key stays **100% private** on the server — never exposed to the browser

---

## 🆓 Costs

- **Google Gemini 2.0 Flash** — Free tier: 1,500 requests/day, no credit card needed
- **Vercel hosting** — Free tier easily covers small business traffic
- **Total cost to run:** $0/month for most small shops
