# Google Play release guide

Release 1.0. Calls, Child Mode, Google sign-in and paid plans are hidden for this release
(`config/features.ts`; paid plans appear only when the server has both Paystack keys).

## 1. Create the signing key (owner only)

Create the key once and back it up in a safe place together with its password. Never commit
either of them, and do not send them in chat.

```powershell
keytool -genkeypair -v -storetype PKCS12 -keystore "$HOME\afamilia-upload.keystore" -alias afamilia-upload -keyalg RSA -keysize 2048 -validity 10000
```

Add these lines to `~/.gradle/gradle.properties` on the computer that builds the release:

```
AFAMILIA_UPLOAD_STORE_FILE=C:/Users/<you>/afamilia-upload.keystore
AFAMILIA_UPLOAD_KEY_ALIAS=afamilia-upload
AFAMILIA_UPLOAD_STORE_PASSWORD=<password>
AFAMILIA_UPLOAD_KEY_PASSWORD=<password>
```

Without them a release build still works for testing, but it is signed with the debug key and
Google Play refuses it. Turn on Play App Signing when you create the app.

## 2. Build

```powershell
cd android; .\gradlew bundleRelease
```

The bundle is `android/app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in
`android/app/build.gradle` for every upload. Keep `versionName` equal to `APP_VERSION` in
`config/features.ts`.

## 3. Store listing

- **App name:** Afamilia
- **Category:** Lifestyle
- **Support email:** support@afamilia.app
- **Website:** https://www.afamilia.app
- **Privacy policy:** https://api-server-mvp-jed-production.up.railway.app/privacy
- **Account deletion:** https://api-server-mvp-jed-production.up.railway.app/delete-account

Both pages work only after the new API is deployed to production.

**Short description** (80 characters at most)

> Chores, calendar, chat, meals, budgets and memories for your whole family.

**Full description**

> Afamilia is a private space where your family plans, shares and stays close.
>
> PLAN TOGETHER
> • A shared calendar for family events
> • Chores with due dates and the people responsible
> • A weekly meal planner
>
> STAY IN TOUCH
> • Family and group chat with photos
> • Invite family members with a link
>
> KEEP MEMORIES
> • Shared photo albums for the moments that matter
>
> MANAGE THE HOME
> • Family budgets and expenses, with receipts
> • Points and badges for finished chores
>
> MADE FOR FAMILIES
> • Parents approve chores and choose what children can see
> • Quiet hours for a calmer home
> • Light and dark themes
>
> Need help? Write to support@afamilia.app.

**Images** in `docs/play-store/`: `icon-512.png` and `feature-graphic-1024x500.png`, made from the
logo on the app's start screen. Take 2 to 8 screenshots on a phone: Home, Chores, Calendar, Chat,
Photos, Rewards. Use made-up names and photos.

## 4. Declarations

| Form | Answer |
|---|---|
| Ads | No |
| Target age | 13 and over. Including children under 13 brings in Google's Families policy |
| App access | Login needed. Give Google a verified test account that is in a family with sample data |
| Content rating | Users can talk to each other and share photos: yes. Violence, sexual content, gambling: no |

**Data Safety**

| Data | Collected | Why |
|---|---|---|
| Name, email, phone number, date of birth, language | Yes | Account |
| User ID | Yes | Account |
| Photos (profile, chat, albums, receipts) | Yes, optional | App features |
| Messages (family chat and support) | Yes | App features |
| Other content (events, chores, meals, points) | Yes | App features |
| Financial info (budgets and expenses typed by users) | Yes, optional | App features |
| Location, contacts, device IDs, advertising data, crash logs | No | |

- Encrypted in transit: yes. People can ask for deletion: yes.
- Not sold. Service providers: Railway (hosting), Brevo (email) and, later, Paystack (payments) and
  Cloudflare R2 (photos).
- Update this form if crash reporting, analytics or push notifications are added.

## 5. Decide or check before submitting

1. **Privacy wording.** The policy comes from the app's Legal screen. Have the owner check it: it
   promises data download and anonymous analytics, which the app does not have. It also says photos
   are only for the family, but anyone with a photo's exact address can open it until photos move to
   private storage.
2. **Payments.** Google usually requires Play Billing for digital plans. Keep paid plans hidden or
   add Play Billing before setting the Paystack keys.
3. **Family chat.** Google may ask for a way to report or block people in an app with chat. The app
   does not have one yet.
4. **Personal developer accounts** created after November 2023 need a closed test with 12 testers
   for 14 days.
