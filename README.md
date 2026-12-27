# Morning Briefing

A private, single-user dashboard that reads your Gmail and Google Calendar (read-only) each morning and shows:

- the important emails from the last 24 hours, each with a short "what to do" note
- today's schedule as a timeline, with free gaps marked
- a to-do list built from your emails, bills and calendar events
- a short summary of the day, written by Google Gemini

It never sends, deletes or changes anything in your Google account.


**Live demo:** https://morning-briefing-six-chi.vercel.app/


![Morning briefing dashboard](docs/screenshot1.png)
![Morning briefing dashboard - 2](docs/screenshot2.png)


## How it works

```
Gmail + Calendar ──► sync ──► filters ──► database ──► dashboard
   (read-only)                   │
                                 └──► Gemini (only what GEMINI_MODE allows)
```

1. **Sync** ([lib/sync.ts](lib/sync.ts)): fetches up to 50 emails from the last day (skipping Gmail's Promotions, Social and Forums tabs) and today's events from your main calendar.
2. **Filters** ([lib/filters.ts](lib/filters.ts)): every email gets one label, with no AI involved:
   - `skipped`: one-time codes (OTPs, verification codes), newsletters, muted senders, and anything not urgent or not marked Important by Gmail
   - `bill`: bank, card, payment and invoice emails. These are kept private: the body is never downloaded or sent to Gemini
   - `important`: urgent words (deadline, submit, meeting, today, tomorrow…), Gmail's Important label, or a sender you marked important
3. **Briefing** ([lib/briefing.ts](lib/briefing.ts)): sends the emails allowed by `GEMINI_MODE` to Gemini, which returns a day summary, tasks, and a note for each email. If Gemini is busy, a simple summary from real counts is saved instead, so the dashboard is never empty.
4. **Your own rules** ([lib/key-lines.ts](lib/key-lines.ts)): for important emails Gemini didn't see, your own code picks the 1–2 key sentences and turns requests into to-do items ("Please send the Q4 numbers by Wednesday 5 PM" → *Send the Q4 numbers · Wed 30 Dec, 5 PM*).
5. **Dates** ([lib/due.ts](lib/due.ts)): words like "tomorrow" or "Friday" are counted from the day the email arrived, not the day you read it. Due dates show as "Today, 10:30 AM", "Tomorrow, 5 PM" or "Wed 16 Dec, 5 PM".

## Privacy

- **Read-only Google access:** the app only asks for `gmail.readonly` and `calendar.readonly`.
- **One user:** only the address in `ALLOWED_EMAIL` can sign in.
- **Encrypted tokens:** Google sign-in tokens are stored encrypted.
- **Gemini sees only what you allow:** set by `GEMINI_MODE` (see below). Bills and one-time codes are never sent.
- **Auto-delete:** emails and events are deleted after 7 days (on each daily run).
- **Your controls:** the dashboard has **Delete my data** (removes all stored emails, events, briefings and rules) and **Disconnect Google** (revokes the app's access and signs you out).
- **Ticks stay in your browser:** to-do ticks are saved in your browser only, not in the database.

### `GEMINI_MODE`

| Value | What Gemini sees |
|---|---|
| `test` | Only important emails from `GEMINI_TEST_SENDER`. No calendar events. Use this with a free API key, whose data may be used by Google. |
| `all` | All important emails (not bills) and today's events. Use this only with a paid API key. |
| unset | Nothing. The briefing step stops with an error asking you to set it. |

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) with React 19 and Tailwind CSS 4
- [Better Auth](https://www.better-auth.com) for Google sign-in
- [Prisma 7](https://www.prisma.io) with PostgreSQL (hosted on Supabase)
- Gmail and Calendar APIs through `googleapis`
- Google Gemini through `@google/genai`, with fallback across three Flash models
- Vitest for tests
- Vercel for hosting and the daily scheduled job

## Setup

### 1. Prerequisites

- Node.js 20 or newer
- A PostgreSQL database (the project uses Supabase)
- A Google Cloud project
- A Gemini API key from [Google AI Studio](https://aistudio.google.com)

### 2. Google sign-in

In Google Cloud Console:

1. Enable the **Gmail API** and the **Google Calendar API**.
2. Set up the OAuth consent screen and add the scopes `gmail.readonly` and `calendar.readonly`. Add your own address as a test user.
3. Create an **OAuth client ID** (type: Web application) with these redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your-vercel-domain>/api/auth/callback/google`

### 3. Environment variables

Create a `.env` file in the project root:

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Postgres connection string the app uses (Supabase: the pooled connection) |
| `DIRECT_URL` | Direct Postgres connection string, used by Prisma for migrations |
| `GOOGLE_CLIENT_ID` | OAuth client ID from step 2 |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret from step 2 |
| `BETTER_AUTH_SECRET` | A long random string, e.g. from `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` locally, your Vercel URL in production |
| `ALLOWED_EMAIL` | The only Google address allowed to sign in |
| `GEMINI_API_KEY` | Your Gemini API key |
| `GEMINI_MODE` | `test` or `all` (see [Privacy](#gemini_mode)) |
| `GEMINI_TEST_SENDER` | Needed when `GEMINI_MODE=test`: the address whose emails may go to Gemini |
| `CRON_SECRET` | A long random string that protects the daily job's URL |

Never commit `.env`.

### 4. Install and set up the database

```bash
npm install                                          # also generates the Prisma client
npx prisma migrate deploy --config prisma7.config.ts # creates the tables
```

The Prisma config file is named `prisma7.config.ts`, so pass `--config prisma7.config.ts` to every Prisma command.

### 5. Run it

```bash
npm run dev
```

Open http://localhost:3000, sign in with Google, then click **Refresh** to fetch your emails and events and make today's briefing.

When you run it on your own computer, the daily job does not run. Click **Refresh** whenever you want new data.

## Daily briefing on Vercel

[vercel.json](vercel.json) schedules [app/api/cron/briefing/route.ts](app/api/cron/briefing/route.ts) for `30 1 * * *`, which is **7:00 AM India time**. Each run:

1. syncs emails and events
2. makes the briefing (or a simple one if Gemini is busy)
3. deletes emails and events older than 7 days

To deploy:

1. Import the repository into Vercel.
2. Add every variable from the table above in **Project Settings → Environment Variables**, with `BETTER_AUTH_URL` set to your Vercel URL.
3. Deploy. Vercel sends `CRON_SECRET` to the job automatically; any other caller gets `401 Unauthorized`.

On Vercel's free plan, a scheduled job can run any time within its hour (7:00–7:59 AM).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm test` | Run the tests (filters, key lines, due dates) |
| `npm run lint` | Run ESLint |

After changing [prisma/schema.prisma](prisma/schema.prisma):

```bash
npx prisma migrate dev --config prisma7.config.ts --name <change_name>
```

Then restart `npm run dev`. A server that was already running keeps the old database client.

## Project structure

```
app/
  page.tsx                  dashboard layout and header
  actions.ts                Refresh, Not important, Mute sender, Delete my data, Disconnect
  api/cron/briefing/        daily scheduled job
  components/               stats, emails, schedule, to-do list, privacy footer
  privacy/                  privacy policy page
lib/
  sync.ts                   Gmail and Calendar → database
  filters.ts                labels each email: important, bill or skipped
  briefing.ts               Gemini prompt, simple fallback, to-do list
  gemini.ts                 Gemini call, answer format, model fallback
  key-lines.ts              key sentences, to-do items from emails (no AI)
  due.ts                    due dates: "tomorrow" → a real date → "Today, 5 PM"
  todo.ts                   merges briefing tasks with today's calendar events
  cleanup.ts                deletes data older than 7 days
prisma/
  schema.prisma             database tables
  migrations/               database history
```

## Known limits

- **Rolling 24 hours:** the email list shows the last 24 hours counted from when you open the page, so yesterday's emails drop off during the day.
- **50 emails per sync:** on a heavy day, older emails beyond the newest 50 are not read.
- **Main calendar only:** events on other calendars (Work, Holidays…) are not read.
- **Deleted events stay:** an event deleted or moved to another day in Google Calendar stays on today's schedule until it is cleaned up after 7 days.
- **English only:** key lines and due dates only understand English words.
- **Ticks are per browser:** they don't sync across devices, and a task Gemini rewords on the next Refresh shows unticked.
