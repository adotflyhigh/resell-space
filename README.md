# Resell Space — Shop Server

Standalone server for the Resell Space shop.
Node.js only, **no npm install needed** (built-in modules only).
This matches the saved Resell Space site (resell-space-2) as of 2026-12-01.

## Run it

**On Windows — easiest:** unzip, then double-click **`Start Resell Space.bat`**.
It checks for Node, starts the server, and opens the site in your browser at
**http://localhost:3000**.
- If Windows SmartScreen / security warns about the file, click **More info → Run anyway**.
- If Node is missing, the starter opens https://nodejs.org — install **Node LTS**,
  then double-click `Start Resell Space.bat` again.
- Keep the black window open while the shop is running. To stop it, press `Ctrl+C` in that window.

**On a Mac — easiest:** double-click **`Start Resell Space.command`**.
It opens Terminal itself, checks for Node, starts the server, and opens the site.
(First time, if macOS blocks it: right-click the file → Open → Open.)

**Or in Terminal:**

```bash
node server.js
```

Then open:

**http://localhost:3000**

The server runs on port `3000` by default. To use another port:

```bash
PORT=8080 node server.js
```

Then open http://localhost:8080

## What it does

- Serves the Resell Space shop (`public/index.html`, `public/style.css`, `public/app.js`)
- The Drop — 8 pieces, with the exact names, prices, and sizes:
  01 Sp5der Web Hoodie Red $220 M · 02 Sp5der Rhinestone Hoodie Sky Blue $320 M ·
  03 Moose Knuckles Down Bomber $650 L · 04 Chrome Hearts Long Sleeve Tee $380 M ·
  05 Balenciaga Track Sneaker $550 US 10 (**Sold**) · 06 Sp5der Web Zip-Up Hoodie Red $240 M ·
  07 Sp5der Web Hoodie Sky Blue $200 S · 08 Sp5der Web Hoodie Black $200 L
- Each product opens alone, full-screen, with zoom (1×–3.5×) and Front / Detail / Back / Macro / Tag views where available. Search and Hoodies / Jackets / Tees / Shoes filters.
- Orders save to `data/orders.json` and get an order code like **RS-1001**.
  Customers track by code + phone. Stages: New → Preparing → Ready → Completed (or Cancelled).
- Reviews (1–5 stars, name, text) save to `data/reviews.json`, per product and in the Reviews section.
- Chat saves to `data/chat.json`. Customers message the shop; the owner reads and replies later from the Shop Inbox.
- Owner actions are passcode-gated: changing price / size / sold status, replying from the inbox, and updating orders.
- **Owner passcode:** there is no preset passcode in this download. The first time you open the Shop Inbox, set your own passcode. Only a salted SHA-256 hash of it is stored in `data/owner.json` — never the passcode itself. Do not share it.

## Shop rules (as on the site)

- Payment only: **Cash App $anasf82, Zelle 9293653886, and Cash. Cash is pickup only.**
- Cash pickup location: **89-11 Merrick Blvd, Jamaica, NY 11432** (Copy Address + Google Maps / Apple Maps links on the site).
- Shipping in NYC is **FREE for all boroughs** (Queens, Brooklyn, Manhattan, Bronx, Staten Island). Local delivery costs extra: Queens **FREE** in the Forest 75 Ave to Roosevelt Ave zone, Manhattan $10, Brooklyn $10, Bronx $15, Long Island depends on mileage. Shipping all over the USA.
- Payment: local delivery & meetup pay **half online in advance, half later**; USA shipping pays **full price online in advance**. Local delivery requires advance payment to confirm.
- No negotiation on shipping and local delivery; pickup can go lower; pickup buyers must bring the exact amount or no sale; confirm the price in Chat with the seller first.
- Shop Policy (exact text on the site): **ALL SALES FINAL — NO REFUNDS • NO RETURNS.** Local meetup no return or refund, no exceptions. 30-minute wait past the time agreed on in Chat — advance not refunded on no-show, buyer must then come pick up their order from the cash pickup location. Shipping exception only: if a shipped order is not like the picture, that's our fault — we will send you the replacement and include a complimentary gift as an apology, or a refund; no returns for size/fit or anything not the shop's fault.
- The Shipping & Local Delivery section has its own differently-worded **Delivery & Shipping Rules** summary — it is not a copy of the Shop Policy. Both sections are in the menu.

## Putting it online so people can buy (Render)

Running it on your own computer only works on that computer (http://localhost:3000).
To give buyers a public link, the server has to live on a host that stays online.
This folder is ready for **Render** (render.com) — the `render.yaml` file in here
tells Render exactly how to run it. The server already listens on the port Render
gives it (`process.env.PORT`, or 3000 on your own computer), so nothing else needs
changing.

1. **Make a free Render account** at render.com (sign up with Google, GitHub, or email).
2. **Put this code on GitHub.** Make a free GitHub account, create a new repository,
   and upload this whole folder to it (drag the folder into the repository page, or
   use GitHub Desktop). The `render.yaml` file must be in the top of the repository.
3. **In Render, click New > Blueprint** and pick that repository. Render reads
   `render.yaml` and creates a free web service called `resell-space` — build step
   is empty (no build needed), start command is `node server.js`.
4. **Wait for the deploy to finish** (a few minutes the first time). Render gives
   you a public link like **https://resell-space.onrender.com** — that is the link
   you share with buyers. Anyone who opens it can browse, order, chat, and leave
   reviews, and it all saves on the server.
5. **Free tier sleeps.** On Render's free plan, the service goes to sleep after a
   while with no visitors. The first person to open it after that waits about a
   minute while it wakes up — after that it is fast again.

### ⚠️ Important — saved orders on the free plan

On Render's **free** plan the disk is temporary: orders, reviews, chats, and the
owner passcode are saved in the `data/` files, and **they can reset when Render
restarts or redeploys the service**. So on free Render, treat saved orders as
temporary — check your inbox / orders often, and write down order codes that
matter. To keep orders saved permanently on Render you need a paid plan with a
persistent disk, or a real database — this server does not have a database, it
only saves to those `data/*.json` files. That is a known limitation, not a bug.
The `data/products.json` file (which marks the Balenciaga Track as Sold) is the
one data file that is kept in Git, so the Sold status survives a redeploy.

## Product photos

The real product photos from the Muse site are **not** included in this download —
they live in the Muse site. To add them, save the 20 product photos as
`public/photos/<product-id>-front.jpg` etc. (for example `sp5der-red-web-front.jpg`,
`sp5der-red-web-detail.jpg`, `sp5der-red-web-back.jpg`, `moose-knuckles-bomber-front.jpg`,
`chrome-hearts-longsleeve-front.jpg`, `balenciaga-track-front.jpg`, and so on for
all 8 pieces, plus the home background as `public/photos/home-bg.jpg`) and the
cards will pick them up. Until then the cards show a clean placeholder with the
correct name, price, size, and views.

## Files

```
server.js                    Node.js server (built-in modules only)
package.json                 start script: node server.js
render.yaml                  Render Blueprint — free Node web service, start: node server.js
.gitignore                   Keeps node_modules and live data/*.json out of Git
Start Resell Space.bat       Windows double-click starter (checks Node, opens http://localhost:3000)
Start Resell Space.command   Mac double-click starter (opens Terminal, checks Node, opens http://localhost:3000)
public/index.html            Site
public/style.css             Styles
public/app.js                Shop, viewer, orders, tracking, reviews, chat, owner inbox
data/orders.json             Saved orders (starts empty: [])
data/reviews.json            Saved reviews (starts empty: [])
data/chat.json               Saved chat messages (starts empty: [])
data/products.json           Saved price / size / sold edits (starts with Balenciaga Track marked Sold)
data/owner.json              Owner passcode hash only (starts empty: {} — set it on first use)
README.md                    This file
```

## Stop it

Press `Ctrl+C` in the terminal where it is running.
