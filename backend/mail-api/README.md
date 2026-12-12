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

All /api routes verify a Firebase ID token server-side, including revocation checks. The public POST /public/enquiry-confirmation route is deliberately separate: it accepts only a saved website enquiry ID, looks up the recipient and language from Firestore, sends one acknowledgement per enquiry, and is rate-limited. It cannot be used to submit an arbitrary recipient or message. Confirmation delivery status is recorded on the enquiry document. IMAP/SMTP use TLS. The admin mail reader continues to expose message bodies as plain text only. Do not change MX, SPF, DKIM, or DMARC records.

Backend updates are not deployed by the Firebase Hosting workflow. After changing this folder, upload the updated files to the cPanel app root and use **Save and Restart** in Setup Node.js App.
