# CardSwap — Gift Card Trading Platform

A production-ready Nigerian gift card trading platform (TradeCard replica) built as a **Progressive Web App (PWA)**. Users can install it directly from their browser — no App Store or Play Store needed.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | PostgreSQL + Prisma ORM |
| Cache | Redis |
| File Storage | Cloudinary |
| Payments | Paystack |
| KYC | Dojah (BVN/NIN) |
| SMS/OTP | Termii |
| Email | SendGrid |
| Push | Firebase Cloud Messaging |
| Real-time | Socket.io |
| PWA | Vite PWA Plugin + Workbox |

---

## Project Structure

```
giftcard-app/
├── client/                 # React frontend (PWA)
│   ├── public/
│   │   ├── manifest.json   # PWA manifest
│   │   ├── sw.js           # Service worker
│   │   ├── offline.html    # Offline fallback
│   │   └── icons/          # PWA icons (all sizes)
│   └── src/
│       ├── components/     # Reusable UI components
│       ├── context/        # AuthContext, WalletContext
│       ├── hooks/          # usePWA, useAuth, useWallet
│       ├── pages/          # All screen pages
│       ├── services/       # Axios API instance
│       └── App.jsx         # Routes
│
└── server/                 # Node.js backend
    ├── prisma/
    │   ├── schema.prisma   # Full DB schema
    │   └── seed.js         # DB seed (30 card brands + rates)
    └── src/
        ├── controllers/    # Business logic
        ├── middleware/     # Auth, validate, error handler
        ├── routes/         # All API routes
        ├── services/       # Paystack, Firebase, Termii, etc.
        └── utils/          # AppError, helpers
```

---

## Prerequisites

- Node.js 20+
- Docker & Docker Compose (recommended)
- Accounts on: Paystack, Cloudinary, Termii, Dojah, Firebase, SendGrid

---

## Quick Start (Docker — Recommended)

### 1. Clone and configure

```bash
git clone <your-repo-url> giftcard-app
cd giftcard-app

# Copy and fill in environment variables
cp .env.example server/.env
```

Edit `server/.env` with your actual API keys (see API Keys section below).

### 2. Start everything

```bash
docker-compose up -d
```

This starts PostgreSQL, Redis, the Node.js server, and the React client.

### 3. Run database migrations and seed

```bash
docker exec giftcard_server npx prisma migrate deploy
docker exec giftcard_server node prisma/seed.js
```

### 4. Open the app

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **Admin login:** `+2348000000000` / password: `Admin@123456` / PIN: `000000`

---

## Manual Setup (Without Docker)

### Backend

```bash
cd server
npm install

# Set up .env (copy from .env.example in root)
cp ../.env.example .env
# Fill in your API keys

# Start PostgreSQL and Redis locally (or use cloud)
# Then:
npx prisma generate
npx prisma migrate dev --name init
node prisma/seed.js

npm run dev
```

### Frontend

```bash
cd client
npm install

# Create .env.local
echo "VITE_API_URL=http://localhost:5000" > .env.local

npm run dev
```

---

## API Keys — Where to Get Them

### Paystack (Payments)
1. Go to https://dashboard.paystack.com
2. Sign up with your business details
3. Settings → API Keys & Webhooks
4. Copy Secret Key and Public Key
5. Set webhook URL: `https://yourdomain.com/api/webhooks/paystack`

### Cloudinary (Image Storage)
1. Go to https://cloudinary.com → Sign up free
2. Dashboard → Copy Cloud Name, API Key, API Secret

### Termii (SMS/OTP)
1. Go to https://termii.com → Sign up
2. Dashboard → API → Copy API Key
3. Set sender ID (your app name, must be approved)

### Dojah (KYC — BVN/NIN)
1. Go to https://dojah.io → Sign up
2. Create an app → Copy App ID and Secret Key

### Firebase (Push Notifications)
1. Go to https://console.firebase.google.com
2. Create project → Project Settings → Service Accounts
3. Generate new private key → Download JSON file
4. Copy `project_id`, `private_key`, `client_email` into .env

### SendGrid (Email)
1. Go to https://sendgrid.com → Sign up free
2. Settings → API Keys → Create API Key (Full Access)
3. Verify your sender email domain

---

## PWA Installation Guide for Your Users

### Android (Chrome)
1. Open your app URL in Chrome
2. Chrome automatically shows "Add to Home Screen" banner
3. Or tap the 3-dot menu → "Add to Home Screen"
4. App installs like a native app — no Play Store needed

### iPhone (Safari)
1. Open your app URL in Safari (must be Safari, not Chrome)
2. Tap the **Share** button (box with arrow, bottom of screen)
3. Scroll down and tap **"Add to Home Screen"**
4. Tap **Add** — app icon appears on home screen

### Your app will show a custom install prompt after the user's first trade.

---

## Admin Panel

Access at: `http://localhost:5173/admin`

**Features:**
- View all pending trades queue with card images
- One-tap approve or reject with note
- Rate management — update rates per card brand/denomination
- User management — search, view KYC status, freeze accounts
- Support ticket inbox with real-time replies
- Dashboard stats — trades today, volume, pending count

---

## Branding — Customise CardSwap to Your Brand

Replace these to make it yours:

| Item | Location |
|---|---|
| App name "CardSwap" | `client/public/manifest.json`, `client/index.html` |
| Green accent `#00C896` | `client/tailwind.config.js` → `colors.brand` |
| Logo icon | `client/public/icons/` (replace all sizes) |
| Referral bonus amount | `server/prisma/seed.js` → `bonus_amount` |
| Withdrawal fee (₦100) | `server/src/controllers/wallet.controller.js` → `const FEE` |
| Card buy rates | Admin panel → Manage Rates (or `server/prisma/seed.js`) |

---

## Deployment (Production)

### Backend (Railway / Render / DigitalOcean)

```bash
cd server
# Set NODE_ENV=production in your hosting environment
# Set DATABASE_URL to your production PostgreSQL URL
# Set REDIS_URL to your production Redis URL
# Set all other API keys

npx prisma migrate deploy
npm start
```

### Frontend (Vercel / Netlify)

```bash
cd client
# Set VITE_API_URL to your production server URL
npm run build
# Deploy the dist/ folder
```

### Custom Domain + SSL
- Point your domain to your hosting provider
- Enable HTTPS (required for PWA and service workers)
- Update `FRONTEND_URL` in server `.env` to your domain
- Update Paystack webhook URL to `https://yourdomain.com/api/webhooks/paystack`

---

## Security Checklist Before Launch

- [ ] Change admin password from `Admin@123456` to a strong password
- [ ] Set strong random values for `JWT_SECRET` and `JWT_REFRESH_SECRET` (32+ chars)
- [ ] Set `NODE_ENV=production` on your server
- [ ] Configure CORS to only allow your frontend domain
- [ ] Enable HTTPS on your server
- [ ] Set up Paystack webhook signature verification
- [ ] Test KYC flow with real BVN/NIN before going live
- [ ] Set up database backups (daily minimum)
- [ ] Set up server monitoring (UptimeRobot — free)
- [ ] Register your business with CAC before launch

---

## Support

If you run into issues:
1. Check server logs: `docker logs giftcard_server`
2. Check DB: `docker exec -it giftcard_postgres psql -U postgres giftcard_db`
3. Check Redis: `docker exec -it giftcard_redis redis-cli`
4. Run Prisma Studio to view data: `cd server && npx prisma studio`

---

## Revenue Model Summary

| Stream | How | Typical Earnings |
|---|---|---|
| Trading spread | Buy cards below market, sell at market | 5–10% per trade |
| Withdrawal fee | ₦100 per bank withdrawal | Scales with volume |
| VIP subscription | ₦5,000/month for priority processing | Recurring |
| Referral cost offset | Users recruit users, ROI positive | Net positive |

---

Built with ❤️ for the Nigerian gift card market.
