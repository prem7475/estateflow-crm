# EstateFlow CRM

Mobile-first Real Estate CRM for:
- Lead intake (manual + webhook)
- Instant agent→lead bridge calls (Twilio Voice, with dry-run mode)
- One-click WhatsApp/SMS follow-ups (Twilio Messaging, with dry-run mode)
- Property inventory + public share links (Supabase Storage + signed URLs)
- Social media task/calendar (MVP)
- Employee attendance (GPS check-in/out + optional selfie upload)
- Basic reports + in-app notifications

## Tech stack
- Frontend/Backend: Next.js App Router + TypeScript + Tailwind + shadcn/ui
- Database/Auth/Storage/Realtime: Supabase
- Calls + WhatsApp/SMS: Twilio
- Email (optional): Resend

## Architecture (high level)
- `src/app/(auth)`: Login flow
- `src/app/(app)`: Authenticated app shell + modules (dashboard/leads/properties/followups/more)
- `src/app/api`: Webhooks + Twilio Voice callbacks
- `src/lib/supabase`: Supabase SSR clients (browser/server/middleware/admin)
- `src/lib/services`: Adapter layer (`callService`, `messageService`, `emailService`, `leadAssignmentService`, `propertyShareService`, etc.)
- `supabase/migrations`: Schema + RLS policies
- `supabase/scripts/seed.ts`: Seed org/users/leads/properties

## Setup

### 1) Create Supabase project
1. Create a Supabase project
2. Copy these values:
   - Project URL
   - Anon key
   - Service role key

### 2) Apply database migrations
Run the SQL files in `supabase/migrations/` in order:
1. `supabase/migrations/20260518000000_init.sql`
2. `supabase/migrations/20260518000001_storage.sql`

You can apply them using:
- Supabase SQL Editor (paste + run), or
- Supabase CLI (`supabase db push`) if you prefer

### 3) Configure env vars
Copy `.env.example` to `.env.local` and fill:
```bash
cp .env.example .env.local
```

Required for app to run:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

### 4) Install + run
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Seed data
Create an org + demo users + sample leads/properties:
```bash
npm run seed
```

Default demo logins (from the seed script):
- Admin: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`
- Agents: `agent1@estateflow.local` / `Password123!`, `agent2@estateflow.local` / `Password123!`

## Lead intake webhook
Endpoint:
- `POST /api/webhooks/leads`

Auth:
- Send header `x-estateflow-webhook-secret: $LEAD_WEBHOOK_SECRET`

Example:
```bash
curl -X POST "http://localhost:3000/api/webhooks/leads" \
  -H "Content-Type: application/json" \
  -H "x-estateflow-webhook-secret: change-me-long-random" \
  -d '{
    "fullName":"Rahul Sharma",
    "phone":"+919999999999",
    "email":"rahul@example.com",
    "source":"36 Acre",
    "propertyType":"Apartment",
    "budgetMin":7500000,
    "budgetMax":12000000,
    "preferredLocation":"Gurgaon",
    "notes":"Looking for 3BHK near Golf Course Road"
  }'
```

Behavior:
1. Saves lead
2. Assigns next sales agent (round robin)
3. Triggers instant bridge call (dry-run by default)
4. Creates activity + notification + call log

## Twilio Voice (instant bridge)

### Dry-run mode (default)
No real calls are placed; the flow is simulated and a `calls` record is created.

### Production mode
1. Set `TWILIO_DRY_RUN=false`
2. Set:
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_FROM_NUMBER`
   - `TWILIO_PUBLIC_VOICE_BASE_URL` (your public HTTPS URL, e.g. Vercel domain)

Twilio will fetch TwiML from your app during outbound calls:
- `/api/twilio/voice/agent`
- `/api/twilio/voice/connect`
- `/api/twilio/voice/lead`
- `/api/twilio/status` (status callbacks)

For local testing, use a public tunnel (e.g. ngrok) and set `TWILIO_PUBLIC_VOICE_BASE_URL` to the tunnel URL.

## Twilio WhatsApp/SMS
Set:
- `TWILIO_SMS_FROM_NUMBER` (or reuse `TWILIO_FROM_NUMBER`)
- `TWILIO_WHATSAPP_FROM_NUMBER`

If not set, the app still works in dry-run mode and logs messages to the database.

## Deployment (Vercel + Supabase)
1. Push the repo to GitHub
2. Import into Vercel
3. Set env vars from `.env.example` in Vercel project settings
4. Apply DB migrations in Supabase

## Notes / TODOs for production hardening
- Multi-org webhook routing (map per-org secret → org)
- Message delivery webhooks (Twilio status callbacks for WhatsApp/SMS)
- More robust call retry rules + attempt limits
- Full property media upload UI (the Storage buckets + DB tables are already set up)

