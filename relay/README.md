# Logbook report delivery

The app asks for a title and description, previews the public issue and waits for explicit confirmation. Both delivery paths use the same validation in `issue.cjs`. They only target `gmirabella/logbook`.

## Local Expo preview

Start Metro, then run `node dev-reports.cjs <private-IPv4>` from the repository root on a trusted LAN. The helper uses the local GitHub CLI signed in as gmirabella. A confirmed submission creates a real, public issue. Stop the helper when done. Never publish `generated.json`.

## Hosted delivery

The hosted function accepts POST requests at `/report`. The app needs only the public HTTPS address in `EXPO_PUBLIC_REPORT_URL`. A 202 response acknowledges the queue. An issue number confirms publication. The queue retains the text until GitHub confirms the issue, then keeps a receipt to handle retries. Limits are four unique reports per minute, twelve per hour and forty per day across the project.

1. Use a dedicated Netlify site with this directory as its base and Node 22.12 or later. Run `npm ci` in this directory. Deploy only the function and `public`.
2. Set the same random 32-byte hexadecimal `LOGBOOK_QUEUE_KEY` as a site environment variable and a GitHub Actions repository secret. Keep this value out of the app, client environment and logs. Set the repository variable `LOGBOOK_INBOX` to the site's HTTPS URL ending in `/inbox`.
3. Install `reports.yml.example` as `.github/workflows/reports.yml` in the personal repository. The workflow uses GitHub's job token with issue write access. It checks every 15 minutes and supports manual runs. Monitor the schedule since [GitHub can pause it after 60 days of inactivity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
4. Confirm the private inbox rejects anonymous reads, the public route rejects invalid reports and a manual workflow run can read the queue. Configure the app endpoint before building the APK.

Run `npm test` from the repository root for offline coverage of validation, retries and publication. Tests use simulated issue creation.
