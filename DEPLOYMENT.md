# Deployment Guide — The Gentleman Store

Complete setup for a **fresh empty Linux machine** (Ubuntu / Debian recommended).  
No prior Node, Postgres, or env files required. When finished you will have frontend + backend running with **Supabase cloud Postgres + Storage**, seeded catalog data, and `super_admin` locked website settings.

---

## What you deploy

| Piece | Tech | Default port |
|-------|------|--------------|
| Backend API | Node.js + Express + Drizzle | `5000` |
| Frontend | Next.js | `3000` |
| Database | **Supabase Postgres** (cloud) | hosted |
| File storage | **Supabase Storage** (S3-compatible) | hosted |

Repo layout:

```
/
  backend/     # API
  frontend/    # Next.js storefront + admin
  DEPLOYMENT.md
```

---

## 0) Linux install — empty machine (Ubuntu 22.04 / 24.04)

Run these as a user with `sudo`. Commands are copy-paste ready.

### 0.1 Update system + basic tools

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y git curl ca-certificates build-essential nano ufw
```

### 0.2 Install Node.js 22 LTS (NodeSource)

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

Confirm:

```bash
node -v    # should show v22.x
npm -v
```

> **Alternative (nvm)** if you prefer user-local Node:
>
> ```bash
> curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
> source ~/.bashrc
> nvm install 22
> nvm use 22
> node -v && npm -v
> ```

### 0.3 (Optional) PM2 for production process management

```bash
sudo npm install -g pm2
```

### 0.4 Firewall (if this is a VPS you will expose)

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
# For local-only testing you can also open:
# sudo ufw allow 3000/tcp
# sudo ufw allow 5000/tcp
sudo ufw enable
sudo ufw status
```

### 0.5 Clone the project

```bash
cd ~
git clone https://github.com/ShivamAgrawal04/premium-ecommerce-shop.git
cd premium-ecommerce-shop
```

### 0.6 Other Linux distros (quick)

**Fedora / RHEL / Alma:**

```bash
sudo dnf update -y
sudo dnf install -y git curl gcc-c++ make nano
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo dnf install -y nodejs
node -v && npm -v
```

**Arch:**

```bash
sudo pacman -Syu --needed git curl base-devel nano nodejs npm
node -v && npm -v
```

You also need a free **Supabase** account: https://supabase.com

---

## 1) Create Supabase project (cloud)

1. Open Supabase → **New project**
2. Set database password (save it)
3. Wait until the project is ready

### 1.1 Database connection string

Supabase → **Project Settings → Database**

Copy **URI** connection string (prefer **Session mode** / direct, port `5432`, or Transaction pooler if required).

Example shape:

```text
postgresql://postgres.[PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres
```

or direct:

```text
postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

> If special characters are in the password, URL-encode them (`@` → `%40`, etc.).

### 1.2 Storage bucket (product / collection / avatar uploads)

1. Supabase → **Storage → New bucket**
2. Name: `uploads` (or any name — must match env)
3. Set bucket to **Public** (for product images)
4. Open **Project Settings → API** and note:
   - Project URL: `https://[PROJECT-REF].supabase.co`
5. Open **Storage → S3 Access** (or Project Settings → Storage → S3):
   - Create access key → copy **Access Key ID** + **Secret Access Key**
   - Endpoint looks like: `https://[PROJECT-REF].supabase.co/storage/v1/s3`
   - Region: usually `auto` or as shown in the dashboard

Public object URL prefix:

```text
https://[PROJECT-REF].supabase.co/storage/v1/object/public/uploads
```

### 1.3 Storage CORS (required for browser uploads)

Supabase Storage → bucket → configuration / CORS, allow:

- Origins: `http://localhost:3000` and your production frontend URL
- Methods: `GET`, `PUT`, `POST`, `HEAD`
- Headers: `*` or at least `Content-Type`, `Authorization`

Without CORS, admin image uploads will fail in the browser.

---

## 2) Backend environment (empty → working)

```bash
cd ~/premium-ecommerce-shop/backend
cp .env.example .env
nano .env
```

Paste / fill **real values** (example below). Save in nano: `Ctrl+O`, Enter, then `Ctrl+X`.

```env
PORT=5000
NODE_ENV=development

# --- Supabase Postgres ---
DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres

JWT_ACCESS_SECRET=change_me_access_secret_min_32_chars_long
JWT_REFRESH_SECRET=change_me_refresh_secret_min_32_chars_long
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
COOKIE_SECRET=change_me_cookie_secret_min_32_chars

CLIENT_URL=http://localhost:3000

# Auth features (use true/false strings)
ENABLE_EMAIL_AUTH=true
ENABLE_MOBILE_AUTH=false
ENABLE_OAUTH_AUTH=false
ENABLE_GOOGLE_AUTH=false
ENABLE_GITHUB_AUTH=false
REQUIRE_EMAIL_VERIFICATION=false
REQUIRE_MOBILE_VERIFICATION=false

# Optional email / SMS (leave blank for local demo)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

LOG_LEVEL=info

# --- Supabase Storage (S3 compatible) ---
STORAGE_PROVIDER=supabase
STORAGE_ACCESS_KEY_ID=your_supabase_s3_access_key
STORAGE_SECRET_ACCESS_KEY=your_supabase_s3_secret_key
STORAGE_BUCKET=uploads
STORAGE_REGION=auto
STORAGE_ENDPOINT=https://[PROJECT-REF].supabase.co/storage/v1/s3
STORAGE_PUBLIC_URL=https://[PROJECT-REF].supabase.co/storage/v1/object/public/uploads
MAX_UPLOAD_SIZE_MB=10

AUTH_RATE_LIMIT_MAX=100
AUTH_RATE_LIMIT_WINDOW_MINUTES=15
GENERAL_RATE_LIMIT_MAX=500
GENERAL_RATE_LIMIT_WINDOW_MINUTES=15

CATALOG_CACHE_TTL_SECONDS=3600
```

Generate strong secrets on Linux (optional):

```bash
openssl rand -hex 32   # use once for JWT_ACCESS_SECRET
openssl rand -hex 32   # JWT_REFRESH_SECRET
openssl rand -hex 32   # COOKIE_SECRET
```

Install + create tables + seed:

```bash
cd ~/premium-ecommerce-shop/backend
npm install
npm run db:push
# Optional demo accounts (seed scripts are gitignored):
#   cp scripts/seed-demo-accounts.example.ts scripts/seed-demo-accounts.ts
#   fill SEED_* in .env, then: npm run db:seed:demo
cp scripts/seed-products.example.ts scripts/seed-products.ts   # once
npm run db:seed:products
npm run dev
```

Leave this terminal open. Backend should listen on port **5000**.

### Demo accounts (optional)

Do **not** put passwords in git or docs. Configure locally:

1. `cp scripts/seed-demo-accounts.example.ts scripts/seed-demo-accounts.ts`
2. Set `SEED_SUPER_ADMIN_EMAIL`, `SEED_SUPER_ADMIN_PASSWORD`, `SEED_ADMIN_*`, `SEED_USER_*` in `backend/.env`
3. `npm run db:seed:demo`

The seed script prints emails only — never passwords.

---

## 3) Frontend environment

Open a **second terminal**:

```bash
cd ~/premium-ecommerce-shop/frontend
cp .env.example .env
nano .env
```

`frontend/.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_STORAGE_PUBLIC_URL=https://[PROJECT-REF].supabase.co/storage/v1/object/public/uploads
```

Then:

```bash
npm install
npm run dev
```

Open http://localhost:3000  

If you are on a remote VPS and browsing from your PC, use the server IP instead of `localhost` in both `.env` files (`CLIENT_URL`, `NEXT_PUBLIC_API_URL`) and open the firewall ports.

Login as super admin → `/admin` → **Settings**, **Users**, **Billing**.

---

## 4) Roles & permissions (important)

| Capability | user | admin | super_admin |
|------------|------|-------|-------------|
| Shop / account | ✅ | ✅ | ✅ |
| Admin panel (products, collections, offers, leads, reviews, billing) | ❌ | ✅ | ✅ |
| **Website Settings** (About, footer, WhatsApp number) | ❌ | ❌ locked | ✅ |
| Create / promote admins, edit any user profile | ❌ | ❌ | ✅ |
| Exactly one super_admin in DB | — | — | enforced by seed |

Admins see Settings as locked. Super admin manages everything.

Billing: create a bill → **Send on WhatsApp** opens `wa.me` with the customer number and bill text.

---

## 5) Production on Linux VPS (Ubuntu)

### 5.1 App user + clone

```bash
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG sudo deploy   # optional
sudo su - deploy
git clone https://github.com/ShivamAgrawal04/premium-ecommerce-shop.git
cd premium-ecommerce-shop
```

### 5.2 Backend production

```bash
cd ~/premium-ecommerce-shop/backend
cp .env.example .env
nano .env
```

Set at least:

- `NODE_ENV=production`
- `CLIENT_URL=https://your-frontend-domain.com`
- `DATABASE_URL=...supabase...`
- `STORAGE_*=...supabase...`
- strong JWT / cookie secrets (`openssl rand -hex 32`)

```bash
npm ci
npm run db:push
# optional: npm run db:seed:demo  (requires local seed file + SEED_* in .env)
npm run build
```

Run with PM2:

```bash
pm2 start dist/server.js --name gentleman-api
pm2 save
pm2 startup
# run the command that pm2 prints (needs sudo once)
```

Or without PM2:

```bash
npm start
```

### 5.3 Frontend production

```bash
cd ~/premium-ecommerce-shop/frontend
cp .env.example .env
nano .env
```

```env
NEXT_PUBLIC_API_URL=https://api.your-domain.com/api/v1
NEXT_PUBLIC_STORAGE_PUBLIC_URL=https://[PROJECT-REF].supabase.co/storage/v1/object/public/uploads
```

```bash
npm ci
npm run build
pm2 start npm --name gentleman-web -- start
pm2 save
```

### 5.4 Nginx reverse proxy + HTTPS

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

Example site config (`sudo nano /etc/nginx/sites-available/gentleman`):

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

server {
    listen 80;
    server_name api.your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable and reload:

```bash
sudo ln -s /etc/nginx/sites-available/gentleman /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com -d api.your-domain.com
```

Then update:

- Backend `CLIENT_URL` → `https://your-domain.com`
- Frontend `NEXT_PUBLIC_API_URL` → `https://api.your-domain.com/api/v1`
- Supabase Storage CORS → production domain  
- Rebuild frontend after env change: `cd frontend && npm run build && pm2 restart gentleman-web`
- Restart API: `pm2 restart gentleman-api`

### 5.5 Cookie / HTTPS notes

- `NODE_ENV=production` so auth cookies use `secure`
- Serve both sites over HTTPS
- Keep API and frontend on related domains

---

## 6) Common errors → fixes

| Error | Fix |
|-------|-----|
| `DATABASE_URL is missing` | Create `backend/.env` from `.env.example` |
| `password authentication failed` | Wrong Supabase DB password / URL-encode password |
| `relation "users" does not exist` | Run `npm run db:push` from `backend/` |
| Upload fails / CORS | Fix Storage CORS + `STORAGE_PUBLIC_URL` must include bucket name |
| `Only admins can upload` | Login as admin/super_admin; re-login after role seed |
| Settings save 403 | Only `super_admin` can PATCH settings |
| Frontend can’t reach API | Check `NEXT_PUBLIC_API_URL` and backend is running |
| Empty shop | Run `npm run db:seed:products` |
| `EADDRINUSE` port busy | `sudo lsof -i :5000` or `:3000` then kill PID |
| `npm: command not found` | Re-run Node install (section 0.2) and `source ~/.bashrc` |

---

## 7) Useful Linux commands

```bash
# Backend
cd ~/premium-ecommerce-shop/backend
npm run dev
npm run db:push
# npm run db:seed:demo      # requires local seed-*.ts + SEED_* in .env
# npm run db:seed:products  # copy seed-products.example.ts first if needed

# Frontend
cd ~/premium-ecommerce-shop/frontend
npm run dev
npm run build && npm start

# PM2
pm2 status
pm2 logs gentleman-api
pm2 logs gentleman-web
pm2 restart all

# Check ports
ss -tlnp | grep -E '3000|5000'
```

---

## 8) Security before go-live

1. Change all demo / seed passwords after first login  
2. Rotate JWT / cookie secrets  
3. Restrict Supabase DB network if available  
4. Keep `.env` and `scripts/seed-*.ts` out of git  
5. Limit who knows the super admin email  
6. Keep `ufw` enabled; only expose 22/80/443 publicly  

---

## 9) Quick “empty Ubuntu → live local” (copy-paste)

```bash
# --- install toolchain ---
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ca-certificates build-essential nano
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v

# --- clone ---
cd ~
git clone https://github.com/ShivamAgrawal04/premium-ecommerce-shop.git
cd premium-ecommerce-shop

# --- fill env files with Supabase values (see sections 1–3) ---
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
nano backend/.env
nano frontend/.env

# --- backend (terminal 1) ---
cd ~/premium-ecommerce-shop/backend
npm install
npm run db:push
# cp scripts/seed-demo-accounts.example.ts scripts/seed-demo-accounts.ts
# fill SEED_* in .env, then: npm run db:seed:demo
npm run db:seed:products
npm run dev

# --- frontend (terminal 2) ---
cd ~/premium-ecommerce-shop/frontend
npm install
npm run dev
```

Open http://localhost:3000 and sign in with the accounts you configured via `SEED_*` in `.env`.
