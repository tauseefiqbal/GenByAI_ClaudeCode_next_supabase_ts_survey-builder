# Deployment

## 1. Supabase

1. Create a project at supabase.com and apply the migrations with `npx supabase link` and `npx supabase db push`.
2. **Authentication > URL Configuration**: set the site URL to your address, such as `https://surveys.example.com`, and add `https://surveys.example.com/auth/confirm` as a redirect URL.
3. **Authentication > Sign In / Providers > Email**: turn **Confirm email** off so people can sign in right after signing up (turn it on if you want to verify addresses), and set the minimum password length to 8 with letters and digits.
4. **Authentication > Emails > Templates**: paste in `supabase/templates/confirmation.html` and `recovery.html`. The default templates work only when the link is opened in the browser that requested it. These work on any device.
5. **Authentication > Emails > SMTP Settings**: connect an email provider. Supabase's built-in email is for testing and sends only a few messages an hour, so real sign-ups will fail without this.

## 2. The website

On Vercel, import the repository. On another host with Node.js 22.18 or later, run `npm ci`, `npm run build` and `npm start` behind HTTPS.

Set these before building, because they are built into the site. Rebuild after changing them.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key. Never use a secret or `service_role` key |
| `NEXT_PUBLIC_SITE_URL` | Your public address, without a trailing slash |

## 3. Before you announce it

- Sign up with a real address, confirm it, and reset the password once.
- Publish a survey, answer it in a private window, and check responses, analytics and CSV export.
- Have the privacy policy and terms reviewed. They describe what the code does but are not legal advice, and they don't name an operator or contact address.
- Turn on database backups in Supabase.
- Run **Advisors > Security** in Supabase. It may flag `get_public_survey` and `submit_response` as callable by anyone. That is intended.
- Add rate limiting for `/s/*` at your host if you expect spam. Anyone with a survey link can submit more than once.

## Updating

Add database changes as new files in `supabase/migrations`, never by editing old ones. Run `npx supabase db push` before deploying code that needs them.
