# DMC Mail API

Node.js 24 / cPanel Passenger service for the DMC admin email client and website enquiry integrations.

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
- GOOGLE_SHEETS_WEB_APP_URL=deployed Google Apps Script Web App URL ending in /exec
- GOOGLE_SHEETS_SYNC_SECRET=private random secret shared with the Apps Script project properties

Store secrets only in cPanel environment variables. Never commit the Firebase service-account JSON, mailbox password, or Google Sheets sync secret. Do not put secrets in Vite variables, Firestore, GitHub, or chat.

## Google Sheets connection
1. Create a Google spreadsheet named **DMC Group — Inquiries**.
2. Open **Extensions → Apps Script** from that spreadsheet.
3. Replace the editor contents with `backend/google-sheets/Code.gs` from this repository.
4. In Apps Script **Project Settings → Script Properties**, add:
   - `DMC_SPREADSHEET_ID`: the spreadsheet ID from its URL (the part between `/d/` and `/edit`).
   - `DMC_SYNC_SECRET`: a long random value generated privately (for example, `openssl rand -hex 32`). Do not paste it into GitHub or ChatGPT.
5. Deploy → New deployment → select **Web app**. Set **Execute as** to your account and **Who has access** to **Anyone**, then deploy and copy the Web App URL ending in `/exec`.
6. Add that URL and the exact same secret to the cPanel environment variables above.
7. Upload the updated `app.js` from this repository to the cPanel mail-api app root, then use **Save and Restart** in Setup Node.js App.

The public website continues to save the enquiry to Firestore first. The existing saved-enquiry confirmation request then triggers the private server-to-server Sheets sync. The server reads the saved record from Firestore; the browser never receives the spreadsheet ID or sync secret. The spreadsheet appends one row per enquiry and deduplicates by enquiry ID. A Sheets outage or configuration problem does not prevent the enquiry from being saved or the customer confirmation email from being sent. Sync outcome is recorded on the Firestore enquiry as `googleSheetsSyncStatus`.

### Compact clickable image links
The `backend/google-sheets/Code.gs` script writes attachments as short clickable labels such as **الصورة 1 · الصورة 2**, instead of displaying long URLs. The image column stays on one line, and new enquiry rows are kept at a fixed compact height.

After updating the Apps Script source:
1. In the Apps Script editor, select `formatExistingAttachmentLinks` from the function dropdown and click **Run** once. Authorize it when Google asks. This converts image URLs in existing rows in the `الطلبات` tab.
2. Open **Deploy → Manage deployments**, edit the active Web App deployment, choose **New version**, and click **Deploy**. The existing `/exec` URL and cPanel secrets remain unchanged.
3. Future enquiries will automatically use the clickable labels. No cPanel Node app update is needed for this display change.

The spreadsheet contains names, contact details, enquiry descriptions and any uploaded image URLs. Share it only with staff who are authorized to view customer enquiries.

All /api routes verify a Firebase ID token server-side, including revocation checks. The public POST /public/enquiry-confirmation route is deliberately separate: it accepts only a saved website enquiry ID, looks up the recipient and language from Firestore, sends one acknowledgement per enquiry, and is rate-limited. It cannot be used to submit an arbitrary recipient or message. Confirmation delivery status is recorded on the enquiry document. IMAP/SMTP use TLS. The admin mail reader continues to expose message bodies as plain text only. Do not change MX, SPF, DKIM, or DMARC records.

Backend updates are not deployed by the Firebase Hosting workflow. After changing this folder, upload the updated files to the cPanel app root and use **Save and Restart** in Setup Node.js App.


### Restore and reconcile the complete enquiry history
The admin **مزامنة كل الطلبات مع Google Sheets** action performs a server-side backfill from the complete Firestore `enquiries` collection. It includes every saved website enquiry, not just the latest 300 shown in the admin list. The API uses the signed-in Firebase ID token and reads Firestore with the server service account; the browser never receives the spreadsheet secret.

The Apps Script `syncBatch` action inserts missing enquiry IDs and updates rows that already exist. It does not clear the sheet, delete rows, or create duplicate IDs, so the action can safely be run again whenever needed. This also restores rows that were manually deleted from the spreadsheet. New website enquiries continue to sync automatically as before.

After pulling these changes:
1. Replace the Apps Script editor contents with the latest `backend/google-sheets/Code.gs`, save, then open **Deploy → Manage deployments → Edit → New version → Deploy**. Keep the existing `/exec` URL and Script Properties.
2. Upload the latest `backend/mail-api/app.js` to the cPanel mail-api app root and click **Save and Restart** in Setup Node.js App.
3. Wait for the DMC website's GitHub Actions Hosting deployment to finish. Open Admin → الطلبات والاستفسارات and use **مزامنة كل الطلبات مع Google Sheets**.

If a large backfill is interrupted, run the same button again. Existing rows are updated and missing rows are inserted without duplication.


### Cleaner enquiry sheet columns
The latest `backend/google-sheets/Code.gs` removes the enquiry ID from the visible columns and displays Arabic status labels: جديد، قيد المتابعة، تم التسعير، مكتمل، غير متابع، and مؤرشف. The old sheet layout is migrated automatically on the first new enquiry sync or the next full-history sync. Existing attachment links are preserved.

The enquiry ID remains only in a hidden `_sync_key` column at the far right. This is a technical deduplication key; it is hidden from the normal sheet view so the full-history sync can still update existing rows and restore deleted ones without duplicates. No cPanel change is required for this sheet-layout update.

To apply it, replace the Apps Script editor contents with the latest `backend/google-sheets/Code.gs`, save, then open **Deploy → Manage deployments → Edit → New version → Deploy**. After deployment, use the admin full-history sync button once to migrate and refresh all rows.


### Newest enquiries first
The Apps Script now inserts every incoming enquiry immediately below the header row. The full-history batch sync also sorts the complete table by `تاريخ الاستلام` in descending order after each batch, keeping the newest records at the top while moving the hidden sync key and clickable image links with their rows. No cPanel change is needed.

To apply this sheet behavior, replace the Apps Script editor contents with the latest `backend/google-sheets/Code.gs`, save, then **Deploy → Manage deployments → Edit → New version → Deploy**. The existing deployment URL and Script Properties remain unchanged.


## Browser notifications for new enquiries

DMC uses standard Web Push with a service worker. After an admin enables notifications in **Admin → الطلبات والاستفسارات**, the browser stores a push subscription and the authenticated mail API saves it in Firestore. When a new website enquiry is saved, the existing public enquiry-confirmation request triggers a server-side push to every subscribed admin browser. Notifications can arrive while the site tab is closed and, in supported browsers/operating systems, while the browser itself is closed.

### Generate the VAPID key pair

After installing backend dependencies in the cPanel app root, run this in a private terminal:

```bash
node --input-type=module -e "import webpush from 'web-push'; console.log(webpush.generateVAPIDKeys())"
```

Keep the generated private key private. Configure these cPanel environment variables in Setup Node.js App:
- `WEB_PUSH_PUBLIC_KEY`: generated VAPID public key.
- `WEB_PUSH_PRIVATE_KEY`: generated VAPID private key.
- `WEB_PUSH_SUBJECT`: `mailto:contact@dmcgroupe.com`.

Add the same public key as a GitHub Actions repository variable named `VITE_WEB_PUSH_PUBLIC_KEY`. It is a public browser key; never add the private key to GitHub, Vite variables, or source control.

### Deploy

1. Upload the updated `backend/mail-api/app.js`, `backend/mail-api/push.js`, and `backend/mail-api/package.json` to the cPanel `mail-api` app root.
2. In cPanel **Setup Node.js App**, click **NPM Install**, then **Save and Restart**.
3. Ensure the latest DMC website build is deployed so `/dmc-push-sw.js` is served from the site root.
4. Open the admin enquiries page over HTTPS and click **تفعيل الإشعارات**. Allow notifications when the browser prompts.
5. Submit a test website enquiry. A push should appear without the admin page remaining open.

The notification contains no customer personal data. Clicking it opens the admin enquiries page. Each browser/device must enable notifications separately. The admin can disable a browser subscription using **إيقاف الإشعارات**. Removing a subscription does not change the browser's site-level permission; that permission can also be revoked in browser settings.

The push integration is independent of enquiry saving, customer confirmation email, and Google Sheets. Push delivery errors are logged and recorded on the enquiry; they do not undo or block the enquiry.
