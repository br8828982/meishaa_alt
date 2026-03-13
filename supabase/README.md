# Supabase Setup & Deployment Guide

This guide covers how to set up and deploy this project's backend on a **new/custom Supabase instance**.

---

## Prerequisites

- [Node.js](https://nodejs.org/) installed
- Supabase CLI installed: `npm install -g supabase`

---

## 1. Login & Link (One-Time Setup)

```bash
# Login to Supabase (opens browser, only needed ONCE — token is saved)
npx supabase login

# Link your project (only needed ONCE per project)
npx supabase link --project-ref YOUR_PROJECT_REF
```

> **Note:** After linking, you don't need `--project-ref` for future commands.  
> Find your Project Ref in: Supabase Dashboard → Settings → General → Reference ID

---

## 2. Run Database Migrations

All schema migrations are in `supabase/migrations/`. Run them against your project:

```bash
npx supabase db push
```

This creates all tables, RLS policies, functions, and triggers.

> **Important:** Migrations only create the **schema** — they do NOT transfer data or auth users. You'll need to manually create users and seed data in the new environment.

---

## 3. Set Secrets

The following secrets are required for edge functions:

```bash
npx supabase secrets set STRIPE_SECRET_KEY=sk_test_xxxxx
```

### Required Secrets

| Secret Name | Description |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key for checkout |

> These are auto-provided by Supabase and don't need to be set manually:
> `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL`

---

## 4. Deploy Edge Functions

```bash
# Deploy all edge functions
npx supabase functions deploy create-checkout
npx supabase functions deploy verify-payment
npx supabase functions deploy notify-order
```

Or deploy all at once:

```bash
npx supabase functions deploy
```

---

## 5. Update Frontend Environment

Update your `.env` file (or hosting environment variables):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
```

---

## 6. Create Initial Admin User

1. Create a user via Supabase Dashboard → Authentication → Users
2. Then insert an admin role:

```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('USER_UUID_HERE', 'admin');
```

---

## Storage Buckets

The project uses a `product-images` bucket (public). Create it in Dashboard → Storage if not present.

---

## Test Accounts

| Email | Password | Role |
|---|---|---|
| admin@test.com | H@lelola5 | Admin |
| user@test.com | H@lelola5 | Regular User |

---

## Stripe Test Payment

Use the following test card details when testing payments in Stripe test mode:

| Field | Value |
|---|---|
| Card Number | `4242 4242 4242 4242` |
| Expiry | Any future date (e.g. `12/26`) |
| CVC | Any 3 digits (e.g. `123`) |
| Name / Address | Anything |

> This simulates a successful payment. For other test scenarios (declined, insufficient funds, etc.), see [Stripe Testing Docs](https://docs.stripe.com/testing).

---

## Quick Reference

| Command | Purpose |
|---|---|
| `npx supabase login` | Authenticate CLI (once) |
| `npx supabase link --project-ref XXX` | Link project (once) |
| `npx supabase db push` | Apply migrations |
| `npx supabase secrets set KEY=VAL` | Set edge function secrets |
| `npx supabase functions deploy` | Deploy edge functions |
| `npx supabase db reset` | Reset local DB (dev only) |
