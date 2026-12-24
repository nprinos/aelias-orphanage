# Aelia's Orphanage – iPad & iPhone app (iOS) setup

This guide explains, step by step, how to put **Aelia's Orphanage** on your iPad and iPhone
as a real app, test it there, and publish it on the **Swiss App Store**.

The game itself stays exactly the same web game. The `ios/` folder is a native iOS "wrapper"
(made with [Capacitor](https://capacitorjs.com/)) that shows the game full screen, in
**landscape only**, with all pictures, sounds and the midnight video built into the app, so it
works offline and starts instantly.

| Setting | Value |
| --- | --- |
| App name (under the icon) | Aelia's Orphanage |
| Bundle ID | `ch.prinos.aeliasorphanage` (a placeholder – you can change it, see step 4) |
| Devices | iPad and iPhone |
| Orientation | Landscape left and landscape right only (never portrait) |
| Version / build | 1.0 / 1 |
| Minimum iOS / iPadOS | 15.0 |
| Privacy Policy URL | https://nprinos.github.io/aelias-orphanage/privacy.html |

---

## 1. What you need

- **A Mac** with **Xcode** (free, from the Mac App Store). Open Xcode once after installing so it
  can finish its setup.
- **Node.js 22 or newer** for Mac (free from https://nodejs.org, the LTS version is fine).
  Check with `node -v` in the Terminal app.
- **Git**, to download the project (`git --version`; macOS offers to install it if missing).
- For **TestFlight and the App Store**: an **Apple Developer Program** membership.
  It costs **CHF 109 per year** through the Apple Developer app, or **$99 per year** on
  https://developer.apple.com/programs/. You need two-factor authentication on your Apple Account
  and your own card.
- Just to try it on your own iPad first, a normal free Apple Account also works in Xcode, but
  Apple makes those test installs expire after **7 days**.

## 2. Get the project onto your Mac

Open the **Terminal** app and run:

```bash
git clone https://github.com/nprinos/aelias-orphanage.git
cd aelias-orphanage
npm install
```

If you already downloaded it before, update it instead:

```bash
cd aelias-orphanage
git pull
npm install
```

## 3. Build the game and refresh the iOS app

```bash
npm run ios:sync
npm run ios:open
```

- `npm run ios:sync` builds the game into `dist/` and copies it into the iOS app.
  The copied game files (`ios/App/App/public/`) are **not** stored in Git on purpose; this
  command recreates them, so always run it after `git pull`.
- `npm run ios:open` opens the iOS project in Xcode.

## 4. Set up signing in Xcode

1. In the left sidebar of Xcode, click the blue **App** project at the top, then select the
   **App** target, then the **Signing & Capabilities** tab.
2. Tick **Automatically manage signing**.
3. In **Team**, choose your Apple Developer team (your name). If it is not listed, go to
   **Xcode → Settings → Accounts** and sign in with your Apple Account.
4. **Bundle Identifier** is `ch.prinos.aeliasorphanage`. This is only a placeholder.
   If Apple says it is already taken, or you prefer another one, change it here
   (for example `ch.yourname.aeliasorphanage`). If you change it, also change `appId` in
   `capacitor.config.ts` so the two stay the same.

The orientation (landscape only), full screen, hidden status bar and app icon are already set.

## 5. Test on your iPad – wirelessly with TestFlight (no cable needed)

This is the easiest way to test, and the iPad does not need to be plugged into the Mac.

1. In Xcode, choose **Any iOS Device (arm64)** as the destination (top toolbar).
2. Menu **Product → Archive**. Wait for it to finish.
3. In the **Organizer** window that opens, select the archive and click **Distribute App**.
4. Choose **App Store Connect** (or **TestFlight & App Store**), then **Distribute / Upload**.
5. Go to https://appstoreconnect.apple.com → **Apps** → **+** → **New App**:
   - Platform: **iOS**
   - Name: **Aelia's Orphanage**
   - Primary language: your choice (for example English)
   - Bundle ID: **ch.prinos.aeliasorphanage** (it appears in the list after the first upload)
   - SKU: any short code, for example `aelias-orphanage`
6. After Apple finishes processing the upload (usually 5–30 minutes, you get an email), open
   the app in App Store Connect → **TestFlight** tab. If asked about encryption, the app already
   declares it uses no non-exempt encryption, so normally there is nothing to answer.
7. Under **Internal Testing**, create a group and add yourself.
8. On the iPad (and iPhone), install the free **TestFlight** app from the App Store, sign in with
   the same Apple Account (or open the invitation email), and tap **Install**.

Later builds: repeat `npm run ios:sync`, Archive, Upload. TestFlight updates the app on the
iPad by itself or with one tap.

### Optional: test with a cable

Plug the iPad into the Mac with a USB-C / Lightning cable, trust the computer on the iPad, pick
the iPad as the destination in Xcode and press **Run (▶)**. With a free Apple Account the app
stops opening after 7 days and has to be run again from Xcode.

## 6. Check on the iPad / iPhone

- The app starts in landscape with a warm cream launch screen (no white or black flash).
- Turning the device keeps landscape; portrait never appears.
- The midnight video plays inside the game (it does not open the full-screen video player).
- Sound works after the first tap, and progress is still there after closing and reopening the app.
- On iPad, Split View is off, so the game always fills the screen.

## 7. Publish on the Swiss App Store

In https://appstoreconnect.apple.com → **Apps** → **Aelia's Orphanage**:

1. **App Information**
   - Category: Games (for example Simulation or Casual).
   - Content rights, age rating: answer the age-rating questionnaire honestly (the game has no
     violence, ads or purchases; it is a gentle children's game).
   - **Privacy Policy URL**: https://nprinos.github.io/aelias-orphanage/privacy.html
2. **App Privacy**: choose **Data Not Collected** – the game collects nothing.
3. **Pricing and Availability**
   - Price: **Free** (a free app needs no bank or tax forms).
   - Availability: untick all countries and keep only **Switzerland**.
4. **EU Digital Services Act (trader status)**: Apple asks this even for Switzerland-only apps.
   If you publish only as a private person and not as a business, choose **not a trader**
   (the option for developers who are not selling as a business). Then you do not have to show
   your home address, phone number or email publicly on the App Store.
5. **Version page (1.0)**
   - Screenshots in **landscape**: iPad (13-inch) and iPhone (6.9-inch or 6.5-inch).
     Take them on the device (press the top button + volume up) or in TestFlight.
   - Description, keywords, **Support URL** (for example the game page
     https://nprinos.github.io/aelias-orphanage/ or the privacy page).
   - Build: click **+** next to Build and pick the TestFlight build.
6. Click **Add for Review** → **Submit for Review**. Apple's review usually takes 1–2 days.

Before submitting, open `public/privacy.html` and replace the contact placeholder
`[contact email – to be added before App Store submission]` with the email address you want to
show, then commit, push and redeploy GitHub Pages.

## 8. Updating the app later

```bash
git pull
npm install
npm run ios:sync
npm run ios:open
```

Then in Xcode raise the **Build** number (target **App** → **General** → **Build**), and
Archive + Upload again.

## What is inside `ios/`

- `ios/App/App/Info.plist` – landscape only on iPhone and iPad, `UIRequiresFullScreen`
  (no Split View / Slide Over), status bar hidden, display name, no non-exempt encryption.
- `ios/App/App/Assets.xcassets/AppIcon.appiconset/` – the 1024×1024 app icon (Aelia on warm
  cream, no transparency, as Apple requires).
- `ios/App/App/Assets.xcassets/Splash.imageset/` and `Base.lproj/LaunchScreen.storyboard` –
  warm cream `#f6dfbb` launch screen.
- `capacitor.config.ts` – app ID, name, cream background, no bouncing/scrolling, no pinch zoom,
  no link previews. Videos play inline (Capacitor's default).
- Ignored by Git (recreated by `npm run ios:sync`): `ios/App/App/public/`,
  `ios/App/App/capacitor.config.json`, `ios/App/App/config.xml`, build folders and Xcode user data.
