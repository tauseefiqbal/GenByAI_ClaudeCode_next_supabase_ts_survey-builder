# Survey Builder

A free website for creating surveys, sharing them, collecting responses and analyzing results. Every registered user has every feature. There are no plans, payments or limits on surveys.

Built with Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui with Radix, React Hook Form, Zod, Recharts and Supabase (Postgres, Auth, Row Level Security).

## Set up

You need Node.js 22.18 or later and a [Supabase](https://supabase.com) project.

1. Install packages: `npm install`
2. Copy `.env.example` to `.env.local` and fill in your project URL and publishable key.
3. Create the database tables:
   ```
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```
   Or paste each file in `supabase/migrations` into the Supabase SQL editor, in filename order.
4. In Supabase, open **Authentication > URL Configuration**. Set the site URL to `http://localhost:3000` and add `http://localhost:3000/auth/confirm` as a redirect URL.
5. Start the site: `npm run dev`

With Docker you can use a local Supabase instead: run `npx supabase start` and copy the URL and publishable key it prints. Its emails appear in the local inbox it lists.

To put the site online, follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm test` | Unit tests, plus database tests that run the real migrations in PGlite |
| `npm run test:e2e` | Browser tests, using your installed Chrome |

The browser tests need neither Docker nor a Supabase project. They use `tests/support/supabase-emulator.ts`, a test-only stand-in for Supabase's HTTP API with an in-memory Postgres behind it. The app itself never uses it.

## Where things are

| Path | Contents |
| --- | --- |
| `src/app/(site)` | Home page and other public pages |
| `src/app/(auth)`, `src/app/auth` | Sign-up, sign-in, password reset, email links |
| `src/app/(app)` | Dashboard, builder, responses, analytics, CSV export |
| `src/app/s/[slug]` | Published surveys |
| `src/lib/surveys` | Question types, validation, templates, data access |
| `src/proxy.ts` | Session refresh and route protection |
| `supabase/migrations` | Tables, security policies, database functions |

## How access is protected

- Row Level Security limits every table to the survey's owner. The app uses only the publishable key, never a secret key.
- Visitors have no table access. They can call two database functions: one returns a single published survey by its link, the other checks and stores a response.
- Every answer is validated in the database as well as in the browser.

## Adding a question type

Add it to the `question_type` enum and `is_valid_answer()` in a new migration, then to `QUESTION_TYPES`, `QUESTION_META`, `validateAnswer` and `question-field.tsx`.
