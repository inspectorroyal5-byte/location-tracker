# Pinpoint — WhatsApp Location Sharing

A small Node.js app that creates a consent-based location-sharing URL and opens WhatsApp with a message the sender can review and send.

## Requirements
- Node.js 20+
- npm
- HTTPS hosting for GPS access on other devices. `localhost` is allowed for local testing.

## Run locally
```bash
npm install
npm start
```
Open http://localhost:3000.

## Deploy on Render
1. Create a GitHub repository and upload these project files (do not upload `node_modules` or the local `data` folder).
2. In Render, choose **New > Blueprint**, connect the repository, and deploy using `render.yaml`.
3. The blueprint uses a paid persistent disk (`starter` service plan) mounted at `/var/data` so SQLite data survives redeploys.
4. Once deployed, open the public `https://...onrender.com` URL.

Do not switch to an ephemeral filesystem for production: this app stores active sharing sessions in SQLite.

## User flow
1. Enter a recipient's international phone number, e.g. `+2507XXXXXXXX`.
2. Generate a link and choose **Open WhatsApp**. WhatsApp opens a pre-filled message; the sender must press Send.
3. The recipient opens the link, reads the notice, and chooses to accept.
4. The recipient must also grant location permission in their browser.
5. The owner opens the private dashboard link to see the latest shared location.
6. Either party can stop sharing. Links expire after 24 hours.

## Privacy and limitations
- A phone number alone does not reveal GPS location.
- No message is sent automatically. WhatsApp requires the sender to send it.
- The recipient must knowingly accept the request and grant browser location permission.
- The recipient's browser must remain open for ongoing updates.
- Keep the dashboard URL private: possession of that URL grants access to the location view.
- This starter does not implement accounts, identity verification, or end-to-end encrypted location storage. Do not use it for sensitive or high-risk tracking.
- Location sharing requires HTTPS on public hosting.
