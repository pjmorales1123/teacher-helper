# Running Teacher Helper on a Windows laptop for your class

The laptop is the server. Students' phones and laptops join the same Wi-Fi and
open the app by the laptop's address. No internet is needed during class.

## 1. One-time install on the laptop
1. Install **Node.js 22 LTS** (or newer) from https://nodejs.org (the "LTS"
   Windows installer). Keep the default options.
2. Get the project: on GitHub click **Code > Download ZIP** for the branch and
   unzip it (for example to `Documents\teacher-helper`), or run
   `git clone <repository address>` if you use Git.
3. Open the folder, click the address bar, type `powershell` and press Enter.
4. Run `npm install`.
5. Run `copy .env.example .env`, open `.env` in Notepad and set
   `TEACHER_PASSWORD=` to a password only you know. Leave `HTTPS=1`.

## 2. Every class day
1. Plug the laptop in. In **Settings > System > Power**, set sleep to **Never**
   when plugged in, so the app does not stop mid-class.
2. Turn on **Mobile hotspot** (Settings > Network & internet > Mobile hotspot).
   The laptop is then always `192.168.137.1`, so the address never changes.
   School Wi-Fi also works, but its address can change from day to day.
3. In PowerShell in the project folder run `npm start`. It prints the addresses
   to give students, for example:
   ```
   Students open (after installing the certificate):
     https://192.168.137.1:3443
   Phone setup page: http://192.168.137.1:3000/setup
   ```
4. The first time, Windows asks whether to allow Node.js through the firewall:
   tick **Private networks** and click **Allow**. (Missed it? Windows Security >
   Firewall & network protection > Allow an app through firewall > tick Node.js
   for Private.) Make sure the hotspot / Wi-Fi network is set to **Private**.

## 3. Each student, once
1. Join the laptop's hotspot (or the same Wi-Fi).
2. Open `http://192.168.137.1:3000/setup` in the phone's browser and follow it:
   download the class certificate, install it, then open the `https://` address,
   sign in and install the app (Android: **Install app**; iPhone: Share >
   **Add to Home Screen**).

The first `npm start` creates a small certificate authority in `data/tls`.
Do not delete that folder (every phone would have to reinstall the certificate),
and never share `ca.key.pem`. The certificate only works for private network
addresses and this laptop's name, so it cannot be used to impersonate real
websites. The laptop's own certificate renews itself when the address changes
or it gets close to expiry; phones do not need to do anything again.

## What works where
| Device | After installing the certificate | Without the certificate (`http://…:3000`) |
| --- | --- | --- |
| Android, Chrome | Install as an app, stays signed in for 30 days, opens offline | Works in the browser only |
| iPhone/iPad, Safari | Works after you turn on full trust (Settings > General > About > Certificate Trust Settings); Add to Home Screen; opens offline. iOS may clear the offline copy if the app is not opened for a few weeks: just open it once on the class Wi-Fi again | Works in the browser only |
| Windows/Chromebook laptop, Chrome or Edge | Install app from the address bar; offline | Works in the browser only |

Without the certificate the browser treats the page as "not secure": no app
install and no offline use. The photo upload in "Required work" opens the
phone's own camera app, which normally still works over plain http, but some
browsers limit camera features on "not secure" pages; students can then pick a
photo from the gallery or type their answer.

Offline means the app opens and shows what was already loaded. Anything that
needs the laptop (signing in, submitting work, grades) waits until the phone is
back on the class Wi-Fi.

## Settings (`.env`)
| Setting | Default | Meaning |
| --- | --- | --- |
| `PORT` | 3000 | Plain HTTP address (setup page and browser fallback) |
| `HTTPS` | 1 | `0` turns the secure address off |
| `HTTPS_PORT` | 3443 | Secure address students install the app from |
| `DATA_DIR` | `./data` | Database, uploads and the certificate folder |
| `DEMO` | 0 | `1` = demo data only (for trying the app, not for classes) |

## Not verified yet
These steps were tested with `curl`/`openssl` on Linux, not on real phones.
Try one Android phone and one iPhone before using it with a whole class.
