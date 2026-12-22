<p align="center"><img src="icons/icon-192.png" width="96" alt="Ví &amp; Sale icon"></p>

<h1 align="center">Ví &amp; Sale</h1>

<p align="center"><em>Spend with intention. Buy at the right moment.</em></p>

Ví & Sale is an offline-first companion for mindful spending and well-timed deals, made for everyday life in Ho Chi Minh City. It lives on the home screen, opens full screen, and keeps working when the connection doesn't.

## The experience

- **Spending.** Record an expense in seconds, then see what remains for the month, where it went, and how each budget is holding.
- **Wallets.** Keep one wallet or several, see the combined total, and choose where each expense comes from.
- **Shared bills.** Split a dinner or a trip evenly or by exact amounts, see who owes whom in the fewest transfers, and record only your own share in your spending.
- **Deals.** A curated list of fashion, beauty, tech, dining, travel and cinema offers, each with its source and, where published, its expiry date.
- **Search.** Look through saved deals offline, or carry the same question to Claude, Google or a marketplace with a single tap.
- **Personalisation.** Choose your banks, cards, wallets and apps. The offers you can actually use are marked for you.

The interface is in Vietnamese.

## Private by design

There is no account, no server and no tracking. Expenses, income and preferences stay on your device. Backups are files that you export and keep yourself.

## Install on iPhone

1. Open the app's link in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it once from the Home Screen while online. After that, it works offline.

Begin entering data only after installing, and export a backup before removing the app or changing phones.

## Under the hood

Plain HTML, CSS and JavaScript, with no build step and no dependencies.

| File | Role |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app itself |
| `deals.json` | The deal list, sale calendar and followed brands |
| `sw.js` | Offline cache. Raise `VERSION` (and `APP` in `app.js`) whenever the app files change; open apps update themselves |

In `deals.json`, every group in `need` must match at least one of the reader's choices, and `"end": null` means the source gives no expiry date. Never commit personal finances or backup files to this repository.

---

<sub>Offers belong to their respective brands and may end early. Please confirm the terms before paying. Typeface: Plus Jakarta Sans, under the SIL Open Font License.</sub>
