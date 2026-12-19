# FLAP — Faculty Leave Approval Platform (Portfolio Demo)

Educational team project: standalone demonstration adapted from the original application. All sample people, email addresses and applications are fictional. This is not an official university service.

## Try it locally (Windows CMD)

Run from the extracted demo directory:

```cmd
python -m http.server 8001 --bind 127.0.0.1
```

Open http://localhost:8001 in a browser and choose **Explore Demo**.

- **Faculty:** submit fictional leave, check status/history and simulated casual leave balance.
- **HOD / Deputy HOD:** approve or reject pending requests, submit their own leave and view history.
- **Administrator:** view today's absences and simulated LOP, add/edit fictional staff, export CSV and manage demo leave records.

Use Logout to return to the landing page and choose another role. Records persist across logout/reload in the same tab using sessionStorage. Use Reset demo to restore the sample records. New staff records do not create new sign-in accounts; the four built-in roles are fixed. Only use fictional names and @example.test email addresses. Phone numbers, password and photo configuration are not collected.

## Deployment

This folder is a static HTML/CSS/JS application. It does not require Node packages, a build command, database, credentials or environment variables. Deploy the contents of this folder to a new repository with fresh Git history, not the original clone. Import that repository into a static host; serve index.html and the accompanying CSS, JS and SVG files at the web root.

## Scope and limitations

The original Node/Express backend, MongoDB seed records, real authentication, and Power Automate integration are intentionally excluded. The demo emulates the core workflow in the visitor's browser; it is not secure authentication or production payroll software. Casual leave / loss-of-pay rules are illustrative project logic, not verified institutional policy. Hourly payroll deductions are not simulated. External Google Fonts and Font Awesome are used for display; the workflow itself needs no network service. No actual notifications are sent, no server-side data is saved, and no real accounts are needed.

Before publication, obtain team permission to distribute the demo and rotate/revoke exposed credentials and signed webhook secrets in the original project. Do not push original Git history to the new repository.

## Verification

JavaScript syntax checks, HTML ID checks and simulated data/role tests were run. Browser UI tests could not be completed in the build environment because the installed browser executable was missing. Test the full workflow locally in a real browser before deployment.
