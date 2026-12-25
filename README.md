# EKRAN — Edison Coffee digital menu

Mobile-first guest menu and ordering flow. Guests browse drinks, open a product, choose size and add-ons, add items to the cart, and send an order to a staff Telegram chat through a Cloudflare Worker.

## Included

- Responsive menu with categories, search, product photos and descriptions.
- Product details, sizes, add-ons, cart and quantity controls.
- Guest name, pickup type and order comment.
- Telegram delivery from a server-side Worker.
- Server-side catalog/price validation. The Telegram bot token is never exposed in browser code.

## Before launch

**The current menu and prices are sample values.** Confirm them before accepting real orders. Keep product IDs, prices and add-on rules synchronized in `app.js` and `worker.js`.

## 1. Publish the menu

1. Open repository Settings → Pages.
2. Select Deploy from a branch, branch `main`, folder `/(root)`.
3. Wait until GitHub Pages publishes the site.
4. Set `API_URL` in `config.js` to the Cloudflare Worker URL, e.g. `https://edison-ekran-orders.<your-subdomain>.workers.dev`.

## 2. Connect Telegram

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy its token.
2. Add the bot to the staff group where orders should arrive. Allow it to send messages.
3. Send a message in that group. Open `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` and find the group `chat.id` (usually a negative number).
4. Install Wrangler and deploy the Worker:

   ```sh
   npm install -g wrangler
   wrangler login
   wrangler deploy
   ```

5. Add secrets in the Worker project directory (never commit these values):

   ```sh
   wrangler secret put TELEGRAM_BOT_TOKEN
   wrangler secret put TELEGRAM_CHAT_ID
   ```

6. Set `ALLOWED_ORIGIN` in `wrangler.toml` to the exact GitHub Pages origin, then run `wrangler deploy` again.
7. Copy the Worker URL into `config.js` and commit the change.

## 3. Test before opening to guests

- Open the published site on a phone.
- Add a drink, choose a size and add-ons, then submit a test order.
- Confirm it arrives in the staff Telegram chat and that the total is correct.
- Test invalid requests and a temporarily unavailable Worker.
- Confirm the menu prices, ingredients, descriptions, photos and stop-list with the cafe team.

## Important limitations of this first version

- Sends an order to Telegram; it does not create an order in CafeStore.
- Payment is at the counter. No online payment is processed.
- No live stock or stop-list sync yet.
- No customer accounts or loyalty system.
- Product availability and prices are currently sample data.

Telegram Bot API reference: https://core.telegram.org/bots/api
