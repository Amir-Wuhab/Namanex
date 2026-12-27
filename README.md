# NamaNex Website

NamaNex's English-language website and pilot portal, built with Next.js, React, TypeScript and Supabase.

## What works in Release 1

- Public pages: home, programme, curriculum, about, graduates, partners, FAQ, contact, apply and legal pages.
- Accounts: sign-up with email confirmation, sign-in, password reset, and three roles (member, trainer, admin).
- Applications: save a draft, submit once, follow the status.
- Fees: accepted participants see the bank details and upload private receipts. Admins confirm them or grant waivers.
- Admin area at `/admin`: applications, cohorts, payment details, website content, enquiries and roles.

Lectures, assignments and the Problem Bank come in Release 2. Certificates and reports come in Release 3.

## Try it on this computer

```bash
npm install
npm run dev:local
```

Open http://localhost:3000. This uses a small test backend, so no Supabase account is needed. **All data is erased when you stop it.** Confirmation links are printed in the terminal instead of being emailed.

Test accounts, all with the password `namanex-local`: `admin@namanex.test`, `trainer@namanex.test`, `student@namanex.test`.

## Connect the real database

1. Create a project at supabase.com.
2. In its SQL Editor, run `supabase/migrations/0001_release_1.sql` once.
3. Under Authentication, URL Configuration, set the Site URL to your web address. Add `<your address>/auth/confirm**` to the redirect URLs. For testing, also add `http://localhost:3000/auth/confirm**`.
4. Keep "Confirm email" switched on. Set up custom SMTP before launch, because Supabase's built-in email is only for testing.
5. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key. Never put a secret or service-role key there.
6. Run `npm run dev`, create your own account on the website, then make it the first admin in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

7. Sign in, open `/admin/cohorts`, and add the bank details. Participants cannot pay until you do.

On your hosting service, add the same variables and rebuild whenever a `NEXT_PUBLIC_` value changes.

## Checks

```bash
npm test         # who can see and change what in the database
npm run lint
npm run build
```

## Where things are

- `src/app` holds the pages. `src/app/admin/actions.ts` and `src/app/dashboard/actions.ts` save changes.
- `src/content/curriculum.ts` holds the 48 lecture titles, taken from the NamaNex lecture notes.
- `src/lib/public-data.ts` reads public content. Admin edits refresh it immediately.
- `src/proxy.ts` keeps people signed in.
- `supabase/migrations` defines the database and its access rules. Add a new numbered file for each change once the first one has been run.
- `local` is the test backend. Never deploy it.
