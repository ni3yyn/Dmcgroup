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
- Contact-form delivery endpoint and spam protection
- CMS/admin provider and credentials for non-developer content editing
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
