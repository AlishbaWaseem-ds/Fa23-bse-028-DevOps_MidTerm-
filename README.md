# Containers and Jenkins (Lab Final)

The app reads `PORT` (default 3000) and `DATA_DIR` (default `./data`, `/data` in the container) and listens on 0.0.0.0.

## Method 1: Dockerfile
```bash
docker build -t assignment-portal:1 .
docker volume create portal-manual-data
docker run -d --name portal -p 3000:3000 -v portal-manual-data:/data assignment-portal:1
docker run --rm assignment-portal:1 npm run test:junit
docker rm -f portal          # the volume and its submissions remain
```

## Method 2: Docker Compose
```bash
docker compose up -d --build
docker compose run --rm test      # run "docker compose build" first after changing code
docker compose down          # keeps the volume
docker compose up -d         # submissions are still there
docker compose down -v       # WARNING: also deletes the volume and every submission
```
Both methods use port 3000, so remove the Method 1 container before starting Method 2.

## Jenkins
```bash
cd jenkins
cp .env.example .env         # then add AGENT_SECRET
docker compose up -d --build
```
Jenkins runs on http://localhost:8090. The job is a "Pipeline script from SCM" using `Jenkinsfile`.
The webhook URL is `https://<tunnel-host>/github-webhook/`.
Pipeline: Docker Versions, Build, Test with Docker, Test with Compose, Deploy, Push to Docker Hub (optional), Health Check.

---

# Assignment Submission Portal (CSC418)

Plain HTML/CSS/JavaScript frontend + dependency-free Node.js (20+) backend. Students submit name, registration number, assignment title and a submission URL; valid submissions are saved and listed.

## Structure
- `public/` – frontend (`index.html`, `style.css`, `app.js`, shared `validation.js`)
- `server.js`, `lib/store.js` – API (`GET/POST /api/submissions`), data saved in `$DATA_DIR/submissions.json` (default `data/`)
- `tests/` – automated tests (Node built-in test runner)
- `scripts/run-tests.js` – runs the tests, builds the JSON report, POSTs it to the receiver
- `receiver/receiver.js` – local HTTP receiver that saves `test-report.json`
- `.github/workflows/ci.yml` – CI pipeline (tests, optional email, conditional Pages deploy)

## Run the application
```bash
npm start        # http://localhost:3000
```

## Run the tests
```bash
npm test         # exits non-zero if any test fails; writes test-report.json
```

## Start the receiver
```bash
npm run receiver          # listens on http://localhost:4000/report
# optional: RECEIVER_TOKEN=secret RECEIVER_PORT=4000 npm run receiver
```
Test locally: `RECEIVER_URL=http://localhost:4000/report npm test` → `test-report.json` appears in the project root.

## Reaching your computer from GitHub Actions
A hosted runner's `localhost` is the runner itself, so expose the receiver with a tunnel:
```bash
npm run receiver
ngrok http 4000            # or: cloudflared tunnel --url http://localhost:4000
```
Then in GitHub: **Settings → Secrets and variables → Actions → Secrets** add
- `RECEIVER_URL` = `https://<your-tunnel-host>/report`
- `RECEIVER_TOKEN` = any shared secret (also set it when starting the receiver)

Keep the receiver and tunnel running during the demo. The report is sent for passing and failing runs (the script posts before exiting non-zero).

## Report format (`test-report.json`)
`repository, branch, commitSha, pipelineRunId, timestamp, tests[{name, result, failureMessage}], summary{total, passed, failed, status}`

## Demo workflow
1. Push → all tests pass → `test-report.json` updates (status `passed`).
2. Introduce a defect, e.g. in `public/validation.js` delete the line `if (!clean.regNo) ...`; push → pipeline fails, `test-report.json` shows the failing test and message.
3. Restore the line; push → passing again.

## Bonus: GitHub Pages (conditional deploy)
Repo **Settings → Pages → Source: GitHub Actions**. The `deploy` job runs only on `main` and only if `test` succeeded, so a failing run leaves the previous deployment untouched. The static site runs in demo mode (saves to browser localStorage). URL: `https://<user>.github.io/<repo>/`

## Bonus: Email report
Set Actions **Secrets**: `SMTP_SERVER` (e.g. smtp.gmail.com), `SMTP_USERNAME`, `SMTP_PASSWORD` (app password). Set Actions **Variable** `EMAIL_TO` to the recipient. The email job runs after passing and failing tests, with commit SHA, result, counts, per-test results and `report.json` attached.
Lab Final webhook demonstration - passing change.