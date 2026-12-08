# DMC Group — Official Website

A bilingual Arabic/French corporate website for DMC Group.

## Project scope

The website introduces DMC Group and its services to hotels, residential and commercial buildings, property managers, and real-estate projects. The primary conversion goal is to receive cleaning and building-maintenance quote requests while presenting the company's other capabilities clearly.

## Site structure

- Home
- About
- Services
- Sectors
- Projects (published only when verified material is supplied)
- Contact / Request a quote

## Service catalogue

### Cleaning
- Hotel rooms and bathrooms
- Corridors and shared spaces
- Offices, residential buildings, and commercial premises
- Deep and scheduled cleaning
- Post-construction and post-renovation cleaning
- Daily or monthly cleaning staff arrangements, subject to agreement

### Construction and fit-out
- Construction, renovation, and restoration
- Painting and surface finishing
- Wall and ceiling repairs
- Interior refurbishment and space preparation
- Finishing works according to the team's available specialities and equipment

### Technical maintenance
- Preventive and scheduled building maintenance
- Electrical and plumbing repairs
- Maintenance of equipment and facilities within available specialities
- Emergency interventions subject to agreement and availability

### Real-estate services
- Participation in property-development and real-estate promotion projects
- Follow-up of property refurbishment and fit-out works
- Building and facilities services tailored to each project's scope

## Initial technical direction

- React + TypeScript + Vite
- Responsive layouts for mobile, tablet, and desktop
- Arabic (RTL) and French (LTR)
- Content kept separate from UI components
- No fabricated contact details, certifications, testimonials, or completed projects

## Pending before production

- Official logo assets (preferably SVG)
- Official phone, WhatsApp, email, and physical address
- Confirmed service coverage areas
- Approved company profile and real project photos
- Firebase Web App configuration, Email/Password Authentication and Cloud Firestore
- Domain, hosting, and production environment configuration

## Development

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Firebase Hosting

The repository keeps GitHub Pages and Firebase Hosting as separate deployment targets. GitHub Pages continues to use the `/Dmcgroup/` base path; Firebase builds from the domain root. Each build prerenders all 22 Arabic and French routes and generates canonical URLs, `sitemap.xml`, and `robots.txt` for its own deployment origin.

The Firebase workflow publishes the generated `dist/` directory using `firebase.json`. It reads the Firebase project ID from the service-account JSON, so a `.firebaserc` file is not required.

To enable deployment, add a repository Actions secret in **Settings → Secrets and variables → Actions**:

- **Secret name:** `FIREBASE_SERVICE_ACCOUNT`
- **Secret value:** the complete JSON contents of the Firebase Hosting service-account key

Never commit the service-account JSON key. The account needs permission to deploy to Firebase Hosting. The workflow runs on pushes to `main` and can also be started manually from **Actions → Deploy Firebase Hosting → Run workflow**. If the secret is not present, it validates the Firebase build and skips deployment; after adding the secret, run the workflow manually once. Later pushes to `main` deploy automatically.

The default canonical origin is `https://<project-id>.web.app`, derived from the key. A custom domain can be wired in later once the domain is connected and verified in Firebase Hosting.


## Private administration

The admin lives at `/admin` and contains only four modules: Overview, Enquiries, Projects and Media Library. There is no public registration route. Any account that successfully signs in through Firebase Authentication receives full administrator access; create accounts only for people you trust with all dashboard data and actions.

### Free-tier services

- **Firebase Authentication** (email/password) for administrator login.
- **Cloud Firestore** for enquiries, internal notes, statuses, project records, media metadata and the admin activity log. Its Spark plan has a daily free usage allowance; excess use requires careful quota monitoring or a billing-plan change.
- **Cloudinary Free** for project and gallery image files; Firestore stores their associated metadata.
- **No enquiry attachments** are collected or uploaded in this milestone. The quote form stores text/contact fields only.

### Firebase setup

1. In the existing DMC Firebase project, create a Firestore database and enable Email/Password in Authentication.
2. Make sure the project has one registered Firebase Web App. The deployment workflow retrieves its public client configuration automatically using the service-account JSON; no separate Firebase GitHub variables are required.
3. Keep the complete `FIREBASE_SERVICE_ACCOUNT` JSON only in GitHub **Settings → Secrets and variables → Actions → Secrets**. It must be allowed to read the Firebase Web App configuration and deploy Firestore Security Rules and Hosting. The workflow reads the project ID from this file, fetches the Web App config with `firebase apps:sdkconfig`, and supplies only the public client values to the website build.
4. The workflow deploys `firestore.rules` before deploying Hosting. No Firebase Storage, App Check, CAPTCHA, or other Firebase service is required.
5. The public quote form writes only validated enquiry fields to Firestore. Public visitors can submit enquiries but cannot read or modify them; signed-in users can access the admin data.
6. Create the accounts that should access the dashboard in Firebase Authentication (email/password). Any successfully authenticated account is automatically an administrator. No `adminUsers` collection or per-user role document is needed.

### Cloudinary setup

1. Create a Cloudinary account on the Free plan.
2. Create an **unsigned** image upload preset named for this site. Configure its fixed folder as `dmc-group/site-media`, restrict `allowed_formats` to `jpg,png,webp,avif`, enable `disallow_public_id`, keep overwrite disabled, and set an incoming size-normalization transformation such as `c_limit,w_2400,h_2400,q_auto:good`.
3. Add GitHub repository variables:
   - `VITE_CLOUDINARY_CLOUD_NAME`
   - `VITE_CLOUDINARY_UPLOAD_PRESET`
4. Never add the Cloudinary API secret to a `VITE_*` variable or the browser bundle.

Unsigned preset uploads do not need a backend/API secret and work with the free browser upload flow. The preset name is public, however, so it must remain tightly restricted and can be rotated/disabled if abused. The client enforces an 8 MB upload limit; Cloudinary unsigned presets do not provide a preset-level file-size cap. Archiving an image hides it from the public website but does not delete the asset from Cloudinary. Physical deletion must be done in the Cloudinary console in this no-backend milestone.

### First login

After adding the single `FIREBASE_SERVICE_ACCOUNT` secret and registering one Firebase Web App, push or rerun the workflow. The build retrieves the Web App config automatically. Add Cloudinary variables only when image uploads are needed. Open `/admin` and sign in with any account created in Firebase Authentication. Every signed-in account receives full administrator access. Add `dmcgroupp.web.app` and any connected custom domain to Firebase Authentication's authorized domains.
