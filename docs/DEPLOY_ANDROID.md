# Deploying Tefillah to Google Play

This is the step-by-step path from this repo to a live Play Store listing. It uses EAS Build (cloud builds, no Android Studio needed) and EAS Submit.

Rough timeline for a **new personal Play account**: about 1 day of setup, then **at least 14 days of closed testing with 12+ testers**, then production review (usually 1 to 7 days).

---

## 0. Before you start: decisions and blockers

| Item | Status | Why it matters |
|---|---|---|
| Android package id `com.moju.tefillah` (in `app.json`) | Confirmed | It can never change once uploaded to Play. |
| Web **account deletion** page | Done: `docs/delete-account.html` (needs GitHub Pages on, see below) | Play requires a web link where users can request deletion. |
| In-app **delete account** | Built in the app-fixes PR (Me → Settings → Delete account), needs its SQL migration run | Play also requires deletion from inside the app. |
| Public **privacy policy URL** | Done: `docs/privacy.html` (needs GitHub Pages on) | Copied from the in-app policy in `app/legal/[doc].tsx`. If you change one, change the other. |
| Supabase **Row Level Security** | In `supabase/migrations` | The anon key ships inside the app and anyone can extract it. Only RLS stops one user reading another user's data. Run both migrations in date order, then `supabase/checks/security_check.sql`: every row should say OK. |
| `assets/images/notification-icon.png` | Missing (being fixed separately) | The build fails without it. |

Target API: Play requires new apps and updates to target Android 16 (API 36) since 31 Aug 2026. Expo SDK 54 already targets API 36, so nothing to change.

---

### Public web pages (GitHub Pages)

The `docs/` folder holds the public pages Play asks for. After this PR is merged, turn on Pages once: GitHub repo → **Settings → Pages** → Source **Deploy from a branch**, branch `main`, folder `/docs` → Save. A minute later these URLs work:

- Privacy policy: https://mojuby.github.io/tefillah/privacy.html
- Account deletion: https://mojuby.github.io/tefillah/delete-account.html
- Terms: https://mojuby.github.io/tefillah/terms.html

Most users will delete their account in the app. Email requests to hello.tefillah@gmail.com (from people who uninstalled) must be completed within 30 days: delete the user in Supabase **Authentication → Users**; their rows cascade.

`docs/join.html` (from the app-fixes PR) also lives here and serves https invite links.

## 1. One-time tooling

```bash
npm install -g eas-cli
eas login                      # the Expo account that owns project "moju/tefillah"
eas whoami
```

The project is already linked (`extra.eas.projectId` in `app.json`). Run `npx expo-doctor` once and fix anything it reports.

## 2. Supabase environment variables on EAS

`.env` is gitignored, so cloud builds can't see it. Create the variables on EAS for each environment the build profiles use (`preview`, `production`):

```bash
for ENV in preview production; do
  eas env:create --environment $ENV --name EXPO_PUBLIC_SUPABASE_URL      --value "https://YOUR-PROJECT.supabase.co" --visibility plaintext
  eas env:create --environment $ENV --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "YOUR-ANON-KEY"                    --visibility sensitive
  eas env:create --environment $ENV --name EXPO_PUBLIC_PAYSTACK_PAYMENT_URL --value "https://paystack.shop/pay/YOUR-PAGE" --visibility plaintext
done
eas env:list --environment production
```

`EXPO_PUBLIC_PAYSTACK_PAYMENT_URL` is the link of a Paystack **Payment Page** (Paystack dashboard → Payment Pages → New, type Donation). If it is missing, the donate screen shows a message instead of the button.

### Push notifications (FCM V1)

Circle nudges are sent as push notifications, which on Android need Firebase Cloud Messaging credentials in EAS:

1. [Firebase console](https://console.firebase.google.com) → add a project → add an Android app with package `com.moju.tefillah`.
2. Project settings → **Service accounts** → **Generate new private key** (JSON).
3. `eas credentials --platform android` → production → **Google Service Account** → **Manage your Google Service Account Key for Push Notifications (FCM V1)** → upload that JSON.

See [Expo's FCM V1 guide](https://docs.expo.dev/push-notifications/fcm-credentials/). Local prayer reminders work without this; only nudges need it.

Notes:
- `EXPO_PUBLIC_*` values are baked into the app bundle, so they are **not secret** however you store them. Never put the Supabase `service_role` key here.
- If you later want a separate staging Supabase project, give `preview` different values.

## 3. Build a test APK (optional but recommended)

```bash
eas build --platform android --profile preview
```

When it finishes, open the link on an Android phone and install the APK. Sign up, log a prayer, create a circle, set a reminder. On the first build EAS asks to **generate an Android keystore**: say yes and let EAS manage it.

## 4. Build the production AAB

```bash
eas build --platform android --profile production
```

- Produces an `.aab` (Android App Bundle), the format Play requires.
- `versionCode` is managed remotely by EAS (`appVersionSource: "remote"`) and auto-increments every production build, so you never hit "version code already used".
- Bump the user-visible `version` in `app.json` (e.g. `1.0.0` → `1.0.1`) yourself for each public release.

Download the `.aab` from the build page.

## 5. Create the app in Play Console

1. [Play Console](https://play.google.com/console) → **Create app**.
2. App name `Tefillah`, default language, **App**, **Free**, accept the declarations.
3. Go to **Test and release → Testing → Internal testing → Create new release**.
4. Accept **Play App Signing** (Google holds the final signing key; your EAS keystore becomes the *upload* key).
5. **Upload the `.aab` manually.** The first upload must be manual because the Play API can't create the app's first release. This is also the moment the package id becomes permanent.
6. Add release notes, save, and roll out to internal testing. Add yourself as a tester (Testers tab → email list).

## 6. Service account so `eas submit` can upload future builds

1. Follow Expo's guide: [Creating a Google Service Account](https://github.com/expo/fyi/blob/main/creating-google-service-account.md). In short: Google Cloud Console → create a project → enable **Google Play Android Developer API** → create a service account → create a **JSON key**.
2. Play Console → **Users and permissions → Invite new user** → the service account's email → give it **Admin (all permissions)** for this app, or at least release permissions.
3. Upload the key to EAS instead of keeping it in the repo:
   ```bash
   eas credentials --platform android
   # production → Google Service Account → Upload a key for Play Store submissions
   ```
   Then delete the JSON file from your laptop or keep it in a password manager. `.gitignore` already blocks `google-service-account*.json`.

From then on:

```bash
eas build --platform android --profile production --auto-submit
# or submit an existing build:
eas submit --platform android --profile production --latest
```

`eas.json` submits to the **internal** track with `releaseStatus: "draft"`. Draft is required until the app has been published once; you then press "Review release" in Play Console. After the first production launch you can change it to `"completed"`.

## 7. Store listing and App content (all mandatory)

Do these under **Policy → App content** and **Grow → Store presence**. Play blocks review until all are green.

- **Privacy policy URL.** `https://mojuby.github.io/tefillah/privacy.html`
- **App access.** Login is required, so give reviewers a working test account (email + password) with some sample data.
- **Ads.** No.
- **Content rating.** Fill the IARC questionnaire honestly (no violence etc.; users can interact with each other via circles/nudges). Expect "Everyone" or "Teen".
- **Target audience.** 18+ (or 13+). Avoid including under-13 unless you're ready for the Families policy.
- **Data safety.** Based on the current privacy policy, declare *collected*, *not shared*, *encrypted in transit*, *users can request deletion*:
  - Personal info → **Email address**, **Name** (display name), **Religious or philosophical beliefs** (prayer activity in a Christian prayer app is sensitive; declaring it is the safe choice).
  - Location → **Approximate location** (country/region chosen by the user).
  - App activity → **Other user-generated content / In-app actions** (prayer sessions, goals, circles, nudges).
  - Device or other IDs → **Device ID** (push notification token).
  - Financial info → **Purchase history** (Paystack sends you a record of each donation with the donor's name and email). Card details are entered on Paystack's page, not in the app.
  - Purpose: App functionality, Account management.
  - **Account deletion URL**: `https://mojuby.github.io/tefillah/delete-account.html`
- **Government apps, Financial features, Health.** No.
- **Donations screen (review risk).** The donate button opens a Paystack payment page. Google's [Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738) only lets apps take donations outside Play billing in limited cases (for example, for tax-exempt charities). Donations to an individual developer can be flagged. If review rejects it, the quickest fix is to hide the donate screen on Android builds and link to the Paystack page from the website instead.
- **Store listing.** Short description (80 chars), full description, 512×512 icon, 1024×500 feature graphic, at least 2 phone screenshots.

## 8. Closed testing: 12 testers for 14 days

New **personal** developer accounts must run a closed test before production access is unlocked:

- At least **12 testers opted in continuously for the last 14 days**. Testers who drop out reset their contribution, so recruit 15 to 20.
- **Test and release → Testing → Closed testing → Create track** (or use the default "Alpha"). Add testers by email list or Google Group, promote your build to the track, and send them the opt-in link.
- Testers must opt in **and install** the app from the Play link. Ask them to actually use it; Google looks at engagement.
- Ship at least one update during the 14 days (`eas build --profile production --auto-submit`, then promote to closed testing).
- After 14 days: **Dashboard → Apply for production**, answer the questions about your testing.

Source: [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465).

## 9. Production rollout

1. Once production access is granted: **Production → Create new release → Add from library** (pick the tested build).
2. Use a **staged rollout** (e.g. 20%), watch **Android vitals** and crash reports for a day or two, then increase to 100%.
3. Change `releaseStatus` in `eas.json` to `"completed"` if you want future `eas submit` runs to go straight out on the chosen track.

## Releasing an update later

```bash
# bump "version" in app.json, commit
eas build --platform android --profile production --auto-submit
# Play Console: promote internal → production (staged rollout)
```

JS-only fixes could later ship faster via `expo-updates` (EAS Update), which is not set up yet.
