# DRMO WhatsApp (temporary)

Small inbox for the WhatsApp Cloud API number while the main platform is off.

## Run locally
1. Put a Postgres URL in `DATABASE_URL` in `.env.local` (Neon free tier works).
2. `npm install`
3. `npm run db:push`
4. `npm run dev` then open http://localhost:3010 and log in with `APP_PASSWORD`.

## Deploy (Vercel)
1. `npx vercel` in this folder.
2. Add every variable from `.env.local` to the Vercel project, then `npx vercel --prod`.
3. Meta app dashboard > WhatsApp > Configuration: set the callback URL to
   `https://<your-domain>/api/webhook`, the verify token to
   `META_WHATSAPP_WEBHOOK_VERIFY_TOKEN`, and make sure the `messages` field is subscribed.

Signing in needs the password and then a code sent on WhatsApp to `LOGIN_OTP_PHONE`.
If Meta cannot send it, nobody can sign in.

Messages received while nothing was listening are not backfilled.
