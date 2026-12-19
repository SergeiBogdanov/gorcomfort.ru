# Backend preparation

This project now includes a lightweight local Node.js server for lead processing.

## What is ready

- `server.js` serves static files and accepts `POST /api/leads`
- `server/lead-validator.js` normalizes and validates incoming leads
- `server/notifications.js` is the shared delivery layer for email and Telegram
- `server/providers/email.js`, `server/providers/google-sheets.js` and `server/providers/telegram.js` are prepared as separate providers
- `.env.example` contains the variables we will use in the next steps
- Telegram delivery is already implemented and will start working as soon as `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are filled in
- Google Sheets delivery is already implemented and will start working as soon as the Google service account variables are filled in

## Local start

1. Install Node.js 18 or newer and run `npm ci` in the project directory to install dependencies.
2. Run `npm run dev` (`npm.cmd run dev` in Windows PowerShell).
3. Open `http://localhost:3000`. If `PORT` is set in `.env`, use that port.

Development mode listens on the loopback interface. The API validates form submissions and returns a test confirmation without sending them to email, Telegram, or Google Sheets. An `.env` file is optional for local use.

Use `npm start` to run the server with the notification providers configured in `.env`.

## Editing and building pages

- Edit page content in `site/pages/` and shared headers, footers, and dialogs in `site/partials/`.
- Edit menu links and company contact details in `site/data.json`. The desktop menu, mobile menu, and footer navigation use the same list.
- Run `npm run build` after editing templates or data. `npm run dev` also builds the pages when the server starts.
- Include the generated root HTML files when publishing to GitHub Pages. `npm run check:site` checks that all five outputs match their sources without rewriting files.

## Telegram later

When we move to the Telegram step, only these values will be needed in `.env`:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

After that, every new lead will be sent both to email and to Telegram through the shared notification layer.

## Google Sheets later

To enable Google Sheets saving, these values will be needed in `.env`:

- `GOOGLE_SHEETS_SPREADSHEET_ID`
- `GOOGLE_SHEETS_SHEET_NAME`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`

After that, every new lead can also be appended to a Google Sheet as a separate row.

## Test API example

Send a `POST` request to `/api/leads` with JSON:

```json
{
  "type": "request",
  "consent": { "accepted": true, "version": "2026-12-19.1" },
  "name": "Иван",
  "phone": "+7 (999) 123-45-67",
  "service": "Монтаж",
  "message": "Тестовая заявка",
  "page": "/index.html",
  "source": "request-modal"
}
```

All three lead types require a boolean `true` and the current `consentVersion` from
`site/data.json`. Bump that version when changing the consent text, keep the
corresponding document revision, rebuild the pages and restart the server together.

The server records consent before delivery in `~/.gorcomfort/consents/receipts.jsonl`
under the server account (`development.jsonl` with `--local`). The directory needs
private, persistent, writable storage. A receipt records submission, not delivery.
Link receipts to emails by lead ID and include them in retention and deletion procedures.
