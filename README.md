# Travel agency billing

A billing system for a travel agency. It keeps clients, trips and flights, records a cost price and a selling price for every item, and shows what the agency earned.

- **Dashboard:** total cost, total selling price, the difference and the profit percentage, by month and by product, with a map of the routes sold
- **Bookings:** flights, hotels, insurance, transfers and more, with linked cost, selling price, markup and commission
- **Clients:** contact details, preferences, passport expiry warnings, and import from CSV
- **Billing:** invoices and quotes as PDFs, client payments, and supplier bills still to pay
- **What to sell:** 46 products in 9 groups, how each one earns, and what is missing from upcoming trips
- **English or Hebrew:** a button at the top switches every screen, invoice and PDF, and turns the layout right to left

Quotes count in no total until they are confirmed. A cancelled booking counts only its cancellation fee. Invoices never show cost prices.

The starting rates in `catalog.js` are approximate US trade figures or placeholders. Replace them with your own supplier rates.

## Running it

Open `index.html` in a browser. There is nothing to build. Opened this way it shows invented sample bookings and saves nothing.

Saving, downloads and reading a pasted confirmation use the storage and tools of a Claude artifact, so they work only when these files are published as one, with the `db`, `downloads`, `sample` and `ui` capabilities declared. Files the page needs: `index.html`, `app.css` and the eleven `.js` files beside them.

## The demo page

`demo.html` is for showing the system to other people. It always opens on the sample bookings, has no button to start real books, and saves nothing. Publish it as a separate artifact, served as `index.html` beside the same `app.css` and `.js` files, with no capabilities declared.

It repeats the shell of `index.html`, so change both together.

To put it on an ordinary web host, run `node tools/build-site.cjs` and upload the `site/` folder. Added to an iPhone home screen, that site opens full screen with its own icon. The icon is drawn in `tools/app-icon.svg`; after changing it, run `node tools/make-icon.cjs`.

## Hebrew

English is written in the code. `hebrew.js` holds the Hebrew for each phrase, found by its English, along with Hebrew city names. To correct a translation, change it there. To add a phrase, write it in English in the code, then run `node tests/words.cjs`, which lists every phrase that still has no Hebrew.

The language is a choice of the person looking, kept on their device. Saved bookings are the same in both languages, and what people type is never translated. A link that ends in `?lang=he` opens a website copy in Hebrew.

## Files

| File | What it holds |
|---|---|
| `index.html`, `app.css` | The page shell and all styling |
| `demo.html` | The page to share: the same app with sample bookings only |
| `lang.js`, `hebrew.js` | The language switch, and all the Hebrew |
| `core.js` | Money rules, dates, totals and routes |
| `catalog.js` | Products to sell, starting rates, airlines |
| `views.js` | Every screen, the map and the charts |
| `invoice.js` | Invoices, PDF and CSV |
| `ui.js`, `app.js` | State, saving, forms and actions |
| `sample.js` | Invented sample bookings |
| `geo.js`, `icons.js` | Airports, land outline and icons |
| `tests/` | Money rules, keyboard entry, the demo page, the Hebrew version and an end-to-end run |
| `tools/build-site.cjs` | Builds the demo as a plain website in `site/` |
| `tools/app-icon.svg`, `apple-touch-icon.png` | The home-screen icon, and the copy phones use |
| `tools/make-geo.py` | Rebuilds `geo.js` from the OurAirports download |

Load order matters: the scripts share one scope, in the order `index.html` lists them.

## Tests

```
npm install
npm install --no-save playwright@1.63.0 && npx playwright install chromium
npm test
```

The end-to-end run uses a stand-in for Claude's storage, so it does not check the real one.

## Client data

This repository is public. Real client records live in the published page's own storage, never here. `.gitignore` leaves out CSV, Excel and PDF files so an export cannot be added by accident.

## Credits

Airports: [OurAirports](https://ourairports.com/data/) (public domain). Land outline: [Natural Earth](https://www.naturalearthdata.com/) (public domain). Icons: [Lucide](https://lucide.dev) (`licenses/lucide.txt`). PDFs: [jsPDF](https://github.com/parallax/jsPDF) (MIT). Fonts: Archivo and Heebo (OFL).
