# Career readiness platform

See the [non-AI release guide](docs/non-ai-release.md) for demo logins, the four role journeys, architecture, reporting rules and verification.

## Run locally

Start Docker Desktop. This workspace already has a local .env. On a fresh checkout copy .env.example to .env, set a unique database password and set JWT_SECRET to the Base64 output of 32 random bytes. Generate the value locally with the following PowerShell command. Keep .env private.

```powershell
py -c "import secrets,base64; print(base64.b64encode(secrets.token_bytes(32)).decode())"
```

From the project root run the following commands. The verification script uses Python 3 with the standard library and the Docker CLI. It creates a temporary user, changes only that user's role and deletes the fixture on completion.

```powershell
docker compose up -d --build
.\verify.ps1
```

Compose waits for PostgreSQL at db:5432. Local SQL clients connect to localhost:5433 as career on database career. Flyway applies V1 through V10 before Hibernate validates the mappings. Use V11 for the next migration. Never edit an applied migration.

## Try the authenticated flow

Run once in PowerShell to create a local student. Save the credentials privately if you need the account later. To sign in again reuse the login step with your credentials.

```powershell
$api = 'http://localhost:8080/api/v1'
$login = @{ email = 'student@example.test'; password = [guid]::NewGuid().ToString('N') }
$signup = $login + @{ name = 'Local Student' }
Invoke-RestMethod "$api/auth/register" -Method Post -ContentType application/json -Body ($signup | ConvertTo-Json)
$pair = Invoke-RestMethod "$api/auth/login" -Method Post -ContentType application/json -Body ($login | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($pair.accessToken)" }
Invoke-RestMethod "$api/auth/me" -Headers $headers
(Invoke-RestMethod "$api/skills?page=0&size=2" -Headers $headers).items
$body = @{ refreshToken = $pair.refreshToken } | ConvertTo-Json
$pair = Invoke-RestMethod "$api/auth/refresh" -Method Post -ContentType application/json -Body $body
$headers = @{ Authorization = "Bearer $($pair.accessToken)" }
Invoke-RestMethod "$api/auth/me" -Headers $headers
```

## Integration decisions

- AuthServiceImpl hashes passwords with BCrypt. Public signup always assigns STUDENT. Other roles require trusted provisioning. There is no role management UI yet.
- Tokens signs separate access and refresh JWTs. SecurityConfig checks access token purpose, expiry, current role and account status against PostgreSQL. This adds a lookup per request and makes role changes and deactivation effective immediately.
- Access lasts 15 minutes. Refresh lasts 7 days. TokenRepository consumes the SHA-256 digest and saves a replacement in one transaction. Clients must replace both tokens and coordinate concurrent refreshes. Existing access tokens remain valid until expiry unless account access changes.
- All four roles can read skills. SkillController calls SkillServiceImpl, which maps paged SkillRepository results to DTOs. Only admins can GET /api/v1/admin/users/{id}. Domain-specific permissions will arrive with their modules.
- Health at /actuator/health is public. FRONTEND_ORIGIN defaults to http://localhost:5173. The local auth throttle allows 60 POST requests per client IP per minute per backend instance. Use HTTPS outside local development.
- Run docker compose down to stop the stack and preserve the database volume. Changing .env does not change an existing PostgreSQL password.

## React client

Open http://localhost:5173 after docker compose up -d --build. Use localhost consistently to match FRONTEND_ORIGIN. Choose Get started to register as a student. Sign in with an existing provisioned account to use another role. The dashboard loads the skills API. Admins can also look up active users by ID.

Nginx forwards /api to backend:8080. For hot reload, stop only the frontend container with docker compose stop frontend, run npm.cmd ci and npm.cmd run dev from frontend, and use the same URL. Vite proxies to host port 8080.

The Axios interceptor in frontend/src/api/client.ts shares one refresh across failed requests and retries once. Tokens stay in memory. Reloading or signing out clears local access. Sign-out does not revoke tokens on the server.

Run npm.cmd test in frontend with dependencies installed, Edge available and the Compose stack running. Playwright uses a temporary local account and changes its role via Docker for the test.

## Try both sides of internship matching

Run the following in Windows PowerShell from the project root. The first command displays the local demo credentials. The second verifies access without printing the password.

```powershell
.\local-recruiter.ps1
.\local-recruiter.ps1 -VerifyOnly
```

The script creates a separate account on first use and assigns its recruiter role through local Docker database access. It never promotes an existing student. The Git-ignored .local-recruiter.xml uses Windows credential encryption for your Windows account on this machine. Public registration stays student-only.

1. In a student tab open Internships. Choose Why this match? to inspect the evidence and weights. Applying shares your name, skill evidence and profile projects with the recruiter. Saved bookmarks stay in that browser.
2. In a second tab sign in as the practice recruiter. Open Manage internships. Save a company profile if needed. Create a draft, review it and publish. Deadlines run through the selected date in India. Published requirements are locked. Close a posting to stop new applications.
3. Open View candidates and Review application. Shortlist or reject with optional feedback visible to the applicant. Check Applications in the student tab. The list refreshes every 12 seconds. Withdrawal removes access to the score and projects. An application cannot be resubmitted to the same posting.
4. Change your student skill or retake an assessment. Discovery reflects new evidence. Applications keep the original match explanation and score.

For example, assessed Java at level 4 against a required level 4 and missing preferred PostgreSQL gives 100 x (3 x 1 + 1 x 0) / 4 = 75%. Self-declared Java at the same level gives 30%. See matching/service/MatchingEngineImpl.java for the formula and internship/service/HiringServiceImpl.java for the transaction that captures the result. Run mvn -f backend/pom.xml test and then npm.cmd test -- --workers=1 from frontend for the two test layers.


