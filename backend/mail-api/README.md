# DMC Mail API

Node.js 24 / cPanel Passenger service for the DMC admin email client.

## Deploy
1. Upload the contents of this folder to /home/CPANEL_USER/mail-api.
2. Keep Node 24, Production, app root mail-api, URL mail-api.dmcgroupe.com, startup app.js.
3. Click NPM Install in cPanel, then Save and Restart.
4. Add the environment variables below in cPanel.
5. Test https://mail-api.dmcgroupe.com/health (it should return a small JSON health response).

## Environment variables
- APP_ORIGIN=https://dmcgroupe.com
- FIREBASE_SERVICE_ACCOUNT_JSON=complete service-account JSON for the same Firebase project used by DMC Authentication
- MAIL_HOST=mail.dmcgroupe.com
- MAIL_PORT=993
- MAIL_USER=contact@dmcgroupe.com
- MAIL_PASSWORD=mailbox password
- SMTP_HOST=mail.dmcgroupe.com
- SMTP_PORT=465
- MAIL_FROM_NAME=DMC GROUP

Store secrets only in cPanel environment variables. Never commit the Firebase service-account JSON or mailbox password. Do not put them in Vite variables, Firestore, GitHub, or chat.

All /api routes verify a Firebase ID token server-side, including revocation checks. IMAP/SMTP use TLS. Message bodies are exposed as plain text only; HTML rendering and attachments are intentionally excluded from this first release. Do not change MX, SPF, DKIM, or DMARC records.
