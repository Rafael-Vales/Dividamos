# Dividamos

A shared-expenses app for recording group spending, calculating balances, and working out who owes whom.

**Live:** [dividamosmdp.vercel.app](https://dividamosmdp.vercel.app)

## Features

- Create events, add participants, and record expenses with a payer and selected people to split the cost equally between.
- View each participant's total paid, share of expenses, and net balance.
- Generate suggested debt-settlement payments and share the summary through WhatsApp.
- Share an event by URL and keep a list of events associated with your account.
- Sign in with Google OAuth or email and password through Supabase Auth.
- Store `owner` and `member` event roles; event deletion checks for the owner role.
- Subscribe to Supabase Postgres Changes, with a 10-second polling fallback when the realtime subscription is unavailable.

Settlement payments are suggestions; the app does not transfer money. Authentication includes email confirmation for sign-up, but this repository does not implement magic-link sign-in. Event data can be read by URL without signing in; authenticated visitors can join an event as members.

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Supabase Auth and Realtime, Prisma 7, PostgreSQL through the `pg` adapter, and Vercel Analytics. Client event state uses React Context and hooks.

## Architecture

### Domain logic

`src/domain/` contains TypeScript models and calculations without React, Prisma, or Supabase dependencies.

- `calculations/calculateBalances.ts` splits each expense equally among its selected participants and computes paid, owed, and net totals.
- `calculations/settleDebts.ts` implements a **greedy debt-settlement algorithm**. It walks debtors and creditors in their existing order, pays the smaller of the remaining debt and credit, and advances when a creditor is settled. Suggested payments are rounded to two decimal places. It does not guarantee the globally smallest number of transfers.

### Persistence and authentication

`src/lib/eventService.ts` handles database operations and membership checks. `eventMapper.ts` maps Prisma records to domain types; `supabaseServer.ts` validates bearer tokens through Supabase Auth. `src/store/eventStore.tsx` connects the UI to the API and refreshes event data.

The Prisma schema in `prisma/schema.prisma` defines:

| Model | Purpose |
| --- | --- |
| `Event` | Group event, creator, participants, and expenses |
| `Profile` | User name, email, and avatar URL |
| `EventMember` | User membership and role within an event |
| `Participant` | A person included in an event's expense calculations |
| `Expense` | Amount, payer, and event |
| `ExpenseShare` | Links an expense to the participants sharing it |

Participants and account memberships are separate models.

### REST API

Next.js route handlers live under `src/app/api/`.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/events` | Create or update an event |
| `GET` | `/api/events/me` | List the signed-in user's events and roles |
| `GET`, `DELETE` | `/api/events/[eventId]` | Read an event or delete it as its owner |
| `POST` | `/api/events/[eventId]/join` | Join an event as an authenticated member |
| `POST` | `/api/events/[eventId]/participants` | Add a participant |
| `DELETE` | `/api/events/[eventId]/participants/[participantId]` | Remove a participant |
| `POST` | `/api/events/[eventId]/expenses` | Add an expense and its shares |
| `DELETE` | `/api/events/[eventId]/expenses/[expenseId]` | Remove an expense |
| `GET`, `POST` | `/api/profile` | Read or update the signed-in user's profile |

## Run locally

Use Node.js 22.12+ and npm. You need a development PostgreSQL database and a Supabase project for authentication; use the same database in Supabase to enable its Realtime integration.

```sh
git clone https://github.com/Rafael-Vales/Dividamos.git
cd Dividamos
npm ci
```

Create a root `.env` file with your development configuration:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE"
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_PUBLIC_ANON_KEY"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

Keep the database credentials server-side and do not commit `.env`. The Supabase URL and anon key are public client configuration; do not put a service-role key there. `SHADOW_DATABASE_URL` is optional for migration development.

Apply the included migrations **to your development database**, then start the app:

```sh
npx prisma migrate deploy
npm run dev
```

In Supabase Auth, configure the local site URL and allow `http://localhost:3000/auth` as a redirect URL. Enable email/password authentication and configure Google if you want OAuth. For realtime updates, enable Postgres Changes for `Event`, `Participant`, `Expense`, and `ExpenseShare`, with the necessary publication and access settings; those Supabase settings are not provisioned by the included Prisma migrations.

Open [localhost:3000](http://localhost:3000).

```sh
npm run lint
npm run build
npm start
```

The install and build scripts generate the Prisma client. The production build needs the corresponding environment configuration.

## Author

Built by **Rafael Vales**.

[Website](https://rafaelvales.com) · [LinkedIn](https://www.linkedin.com/in/rafael-vales/) · [GitHub](https://github.com/Rafael-Vales)
