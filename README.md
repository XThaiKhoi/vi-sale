<p align="center"><img src="icons/icon-192.png" width="96" alt="Ví &amp; Sale icon"></p>

<h1 align="center">Ví &amp; Sale</h1>

<p align="center"><em>Spend with intention. Buy at the right moment.</em></p>

Ví & Sale is an offline-first companion for mindful spending and well-timed deals, made for everyday life in Ho Chi Minh City. It lives on the home screen, opens full screen, and keeps working when the connection doesn't.

## The experience

- **Spending.** Record an expense in seconds, then see what remains for the month, where it went, and how each budget is holding.
- **Wallets.** Open to everything you have today, then see the share held by each wallet and fund.
- **Funds.** Name a fund after the thing you want and move money into it from any wallet. Add a price and a date to see how much to set aside each week, with upcoming sale days and matching offers.
- **Income.** Record each source on its own. An entry counts for one month unless you choose to repeat it, and any month can be corrected without touching the others.
- **Shared bills.** Split a dinner or a trip evenly or by exact amounts, see who owes whom in the fewest transfers, and record only your own share in your spending.
- **Deals.** A curated list of fashion, beauty, tech, dining, travel and cinema offers, each with its source and, where published, its expiry date.
- **Search.** Look through saved deals offline, or carry the same question to Claude, Google or a marketplace with a single tap.
- **Personalisation.** Choose your banks, cards, wallets and apps. The offers you can actually use are marked for you.

- **Four looks.** The original, *Pine Hills*, *Lanterns* and *Lucky Cat*, each in light and dark, each with its own Home Screen icon.

The interface is in Vietnamese.

## Private by design

There is no account, no server and no tracking. Expenses, income and preferences stay on your device. Backups are files that you export and keep yourself, with a gentle reminder once a week.

Updates replace the app, never your data. Before a new version first runs, and once a day after that, the app sets aside a copy on the device, ready to restore under **Cá nhân hoá**. Removing the app from the Home Screen removes those copies too, so keep an exported backup.

## Install

Open the link in Safari. In a browser it shows only an install page: choose an icon, tap **Share**, then **Add to Home Screen**. Open the app once from the Home Screen while online; after that, it works offline. On Android and desktop, the same page also offers to use the app in the browser.

The look can be changed at any time under **Cá nhân hoá**. iOS fixes the icon at installation, so a new icon means adding the app again: export a backup from the old copy, import it into the new one, compare the totals, and only then remove the old copy.

## Under the hood

Plain HTML, CSS and JavaScript, with no build step and no dependencies.

| File | Role |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app itself |
| `skins.js` | Illustrations and category colours for the looks; their palettes are in `style.css` |
| `gate.js` | Applies the chosen look before first paint, and sends browsers to the install page |
| `cai-*.html`, `cai.js`, `cai.css`, `cai-*.webmanifest` | Install pages, one for each icon |
| `kho.js` | Automatic safety copies in IndexedDB |
| `deals.json` | The deal list, sale calendar and followed brands |
| `sw.js` | Offline cache. Raise `VERSION`, `APP` in `app.js` and `data-ban` in `index.html` together whenever the app files change; open apps update themselves |

In `deals.json`, every group in `need` must match at least one of the reader's choices, and `"end": null` means the source gives no expiry date. Never commit personal finances or backup files to this repository.

---

<sub>Offers belong to their respective brands and may end early. Please confirm the terms before paying. Typefaces: Plus Jakarta Sans, Be Vietnam Pro and Nunito, under the SIL Open Font License.</sub>
