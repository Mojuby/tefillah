# Tefillah

A calm prayer companion: prayer timer, weekly journey, goals, reminders, and small
accountability circles with gentle nudges.

**Stack:** Expo SDK 54 · React Native 0.81 · Expo Router · Supabase (Auth + Postgres).
There is no custom backend. The app talks to Supabase directly with the anon key,
so **Row Level Security and the SQL functions in `supabase/migrations` are the security boundary.**

## Project layout

```
app/                 Expo Router screens
  (auth)/            welcome, login, signup, verify-email, forgot-password
  (tabs)/            prayer, dashboard, circle, goals, me
  circle/[id]        circle detail (members, nudges, invite link)
  join/[token]       invite landing (works signed-out; resumes after sign-in)
  reset-password     target of the password-reset email
  settings/          settings, reminders, delete account
hooks/               data hooks; use-auth.tsx holds the single AuthProvider
services/            Supabase calls (circles go through RPCs)
utils/               date/timezone helpers, push + reminder scheduling
supabase/migrations  schema, RLS, functions, triggers
supabase/tests       plain-Postgres smoke test for the migration
docs/join.html       https landing page that forwards invite links into the app
```

## Local setup

```bash
npm ci
cp .env.example .env    # fill in your Supabase URL + anon key
npx expo start
```

Checks (all should pass before a release):

```bash
npm run typecheck   # tsc
npm run lint        # expo lint
npm test            # jest unit tests
npm run doctor      # expo-doctor
scripts/test-db.sh  # optional: migration + RLS smoke test (needs local Postgres)
```

## Supabase setup

1. **Back up / compare first.** The migration was reconstructed from the app code. If your
   project already has tables, dump the live schema and compare before applying:
   `supabase db dump --schema public > live_schema.sql`.
2. **Apply the migrations in date order**, either with the CLI (`supabase link` then
   `supabase db push`) or by pasting each file in `supabase/migrations/` into the SQL editor.
   The first enables `pg_net` (used to send nudge pushes). Both can be run again safely, but
   if you re-run the first one, run `20270101000000_security_hardening.sql` again after it.
   Then run `supabase/checks/security_check.sql` (read-only): every row should say OK.
   Apply migrations **before** releasing a build that needs them.
3. **Auth settings** (Dashboard → Authentication → URL Configuration): add
   `tefillah://reset-password` to *Redirect URLs*. Without it, password-reset emails
   will not open the app. Under the Email sign-in settings, set the minimum password length
   to 8 and turn on *Secure password change*.
4. Keep **email confirmation on**. Profiles are created by the `handle_new_user` trigger
   from sign-up metadata, so they no longer depend on the user having a session.

### What the database enforces

| Rule | Where |
| --- | --- |
| Users only read/write their own profile, sessions, goals, reminders, push tokens | RLS policies |
| Circle-mates see only display name + "prayed today" (no sessions) | `get_circle_members()` |
| Max 5 circles per user, max 10 members per circle, 48h invite expiry | `create_circle()`, `join_circle_with_invite()` |
| Invite tokens are 122-bit random; only the owner can read, share or replace them | `circle_invites` policy, `regenerate_circle_invite()` |
| Only the owner can remove a member; the invite link is replaced at the same time | `remove_circle_member()` |
| Display name changes at most once every 14 days; invalid timezones become UTC | `guard_profile` trigger |
| 100 sessions a day, 50 reminders, and a size limit per saved row | `guard_*` triggers |
| Nudge only circle-mates who have not prayed today, once per day | `send_nudge()` + unique constraint |
| Owner leaving hands the circle to the longest-standing member; empty circles are deleted | `leave_circle()` |
| In-app account deletion erases the user's rows and the auth user | `delete_own_account()` |

### Push notifications for nudges

* The app stores an Expo push token in `push_tokens` after sign-in (if notifications are allowed).
* An `AFTER INSERT` trigger on `nudges` calls the Expo push API through `pg_net`.
  Delivery failures never block the nudge. Debug with `select * from net._http_response order by created desc;`.
* **Android release builds need Firebase Cloud Messaging credentials** uploaded to EAS
  (`eas credentials` → Android → Push Notifications: FCM V1 service account key).
  Without them `getExpoPushTokenAsync` fails and nudges are saved but not delivered.

Prayer reminders are local notifications scheduled on the device; they are re-created
from the `reminders` table after each sign-in and cancelled on sign-out.

## Building for Google Play

Release configuration (EAS profiles, package name, versioning) and the Play Console
checklist live in the deploy guide. Two things from this codebase that a release needs:

* **Environment variables in EAS.** EAS cloud builds do not read `.env`. Create
  `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` and (optionally)
  `EXPO_PUBLIC_INVITE_BASE_URL` with `eas env:create` for the production environment.
  A build without them shows an "App not configured" screen instead of crashing.
* **Account deletion.** Available in-app at Me → Settings → Delete account, as Google Play requires.

## Logins and password reset

* The session is kept in the phone's encrypted storage (`lib/secure-storage.ts`), and Android backups are off.
* Password reset uses one-time codes (PKCE): the link only works on the phone that asked for it.

## Known limitations / follow-ups

* Google sign-in, countdown timer and session reflection notes from the brief are not built.
* The prayer timer pauses while the app is in the background (screen locked).
* Invite links open the app only when it is installed; there is no deferred deep link after install.
