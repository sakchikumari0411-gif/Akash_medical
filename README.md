# Akash Medicals — Demo Pharmacy Website

A responsive, client-ready demo for Akash Medicals in Gorakhpur, with public pharmacy information, medicine stock search, licence and pharmacist placeholders, QR access, Google Maps, and a secure JWT admin dashboard.

## Run locally

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:8001`.

## Demo admin

Open `http://localhost:8001/admin.html`. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. The default development values are placeholders and must be replaced before deployment.

## Database setup

Set `MONGODB_URI` in `.env` to enable MongoDB persistence. Without a database, the site runs in demo mode with clearly identified sample medicine data. Mongoose models are defined in `models.js` for:

- Admin
- Pharmacy
- DrugLicence
- Pharmacist
- Medicine
- StockUploadHistory

## CSV / Excel stock uploads

Upload `.csv`, `.xls`, or `.xlsx` files from the admin dashboard. Required columns are:

- Medicine Name
- Dosage / Strength
- Medicine Form
- Availability Status

`Last Updated` is optional. Invalid rows are reported individually; valid rows are saved when MongoDB is connected.

## Before launch

- Verify and replace all licence placeholders.
- Verify the pharmacist name and registration number.
- Obtain consent before publishing a pharmacist photograph.
- Confirm stock data and opening hours.
- Replace demo credentials and generate a strong `JWT_SECRET`.

## Deploy to Vercel

1. Import the GitHub repository in Vercel.
2. Choose Framework Preset: **Other**.
3. Leave Build Command empty and set Output Directory to `.`.
4. Add these environment variables:
   - `MONGODB_URI` — MongoDB Atlas connection string
   - `JWT_SECRET` — a strong random secret
   - `ADMIN_EMAIL` — the owner/admin email
   - `ADMIN_PASSWORD` — a strong temporary password
   - `CLIENT_URL` — the Vercel deployment URL
5. Redeploy after changing environment variables.

The public website remains static and the `/api/*` endpoints use the Express serverless function in `api/index.js`. Use a managed MongoDB database because in-memory demo data does not persist between serverless requests.
