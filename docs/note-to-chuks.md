# Note to Chuks

Most of your list is done. What is left for you needs a phone or a Mac.

**Done for you**

- Account deletion, password change, settings and quiet hours
- Real tickets in Help, the real plan in Subscription, real tiers and badges in Rewards
- Unread notifications, "Mark all as read" and a red dot on the bell
- Profile progress, the verified badge, app info and the support email
- Calls, Child Mode, Google sign-in and paid plans are hidden for the first release
  (`config/features.ts`)
- Paystack now uses the installed package's real API. The old import did not exist
- A clear message when the internet is off or slow. Login and email codes have limits
- Package updates for the npm warnings, and store signing settings in `android/app/build.gradle`
- App name "Afamilia", unneeded photo and camera permissions removed
- Store texts, icon and banner in `docs/play-store.md`

**Your part**

1. Pull `dev` once it is updated. Merge your one commit on `frontend-merged`, and your own edits to
   `SignIn.tsx` and `Signup.tsx`, by hand if Git reports a conflict.
2. Run `npm install --legacy-peer-deps`, then rebuild the app. Packages and permissions changed.
3. Test on a real phone. For a debug build, run `adb reverse tcp:8000 tcp:8000` and use
   `http://localhost:8000` as the local address in `services/config.ts`. Do not commit that change.
4. Check these on the phone:
   - Sign up, email code, create a family, invite someone with a link, chat
   - Take a photo, choose a photo, save one to the gallery
   - Dark mode, a small screen, no internet
5. Build and test on iOS.
6. Take the store screenshots.

The signing key belongs to the owner. Please do not create your own.
