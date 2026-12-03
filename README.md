# WindOps API — NestJS + PostgreSQL + Docker

**Independent educational project** built to learn NestJS, TypeScript, REST APIs, PostgreSQL, Docker and GitHub Actions. It uses fictional wind turbine and maintenance data. **It is not an ANNEA or FloLabs project.**

> **Validation status (3 December 2026, PR #3):** [GitHub Actions](https://github.com/danielatorresalmeida/WindOps_API_NestJS_Docker/actions/runs/47205814675) passed unit tests, application and image builds, and isolated Docker Compose integration tests against PostgreSQL. Persistence after API restart was verified in CI. A local workstation run and AWS deployment have not been confirmed.

## Features

- Create and retrieve wind turbines (name, location, capacity in kW and status).
- Update a turbine's status to `ACTIVE`, `MAINTENANCE` or `OFFLINE`.
- Record and retrieve maintenance events for a turbine.
- Validate requests with `class-validator` and return appropriate HTTP responses.
- Persist data in PostgreSQL via TypeORM, using an initial versioned migration instead of `synchronize: true`.
- Use a multi-stage Dockerfile, Docker Compose with health checks, and a GitHub Actions workflow for tests, application builds and Docker image builds.

## Prerequisites (Windows)

- Docker Desktop with Docker Compose (Linux containers / WSL 2).
- VS Code. To run the API outside Docker: Node.js 22 and npm.
- An internet connection for the first dependency installation and image download.

## Run with Docker Compose

In PowerShell, from the project directory:

```powershell
docker compose up --build -d
docker compose ps
Invoke-RestMethod http://localhost:3000/health
```

Expected response once the containers are healthy:

```json
{"status":"ok","service":"windops-api"}
```

Create your first turbine:

```powershell
$turbine = Invoke-RestMethod -Uri http://localhost:3000/turbines `
  -Method Post -ContentType 'application/json' `
  -Body '{"name":"T-01","location":"Cascais","capacityKw":2500}'
$turbine
```

List all turbines:

```powershell
Invoke-RestMethod http://localhost:3000/turbines
```

Change a turbine's status:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/turbines/$($turbine.id)/status" `
  -Method Patch -ContentType 'application/json' `
  -Body '{"status":"MAINTENANCE"}'
```

Add a maintenance event:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/turbines/$($turbine.id)/maintenance" `
  -Method Post -ContentType 'application/json' `
  -Body '{"notes":"Visual inspection completed"}'
```

List maintenance events:

```powershell
Invoke-RestMethod "http://localhost:3000/turbines/$($turbine.id)/maintenance"
```

Stop the containers without deleting stored data:

```powershell
docker compose down
```

**Important:** `docker compose down -v` also removes the PostgreSQL volume and its test data!

## Develop outside the API container

Start only the database container:

```powershell
docker compose up -d db
Copy-Item .env.example .env
npm install
npm run start:dev
```

The database is available locally at `localhost:5434`. Run the unit tests (which use mocked repositories and do not require PostgreSQL) and build the application:

```powershell
npm test
npm run build
```

The repository includes `package-lock.json`. Both the Dockerfile and GitHub Actions use `npm ci` when this lockfile is available.

## Endpoints

| Method | URL | Description |
|---|---|---|
| GET | `/health` | API health status |
| GET | `/turbines` | List turbines |
| POST | `/turbines` | Create turbine |
| GET | `/turbines/:id` | Retrieve turbine |
| PATCH | `/turbines/:id/status` | Update turbine status |
| GET | `/turbines/:id/maintenance` | List maintenance events |
| POST | `/turbines/:id/maintenance` | Add maintenance event |

Example POST request to `/turbines`:

```json
{"name":"T-01","location":"Cascais","capacityKw":2500}
```

## Private demo candidate

The normal local academic mode remains unchanged. The separate `compose.demo.yaml` stack binds the API to `127.0.0.1:8083`, uses a dedicated PostgreSQL database and does not publish the database port. It requires a private, independently generated 64-character lowercase hexadecimal `WINDOPS_DEMO_TOKEN` and a separate hexadecimal `WINDOPS_DEMO_DB_PASSWORD`. Keep both in a private environment file outside Git; never reuse development passwords. The token must be sent in the Authorization Bearer header, not a URL. Only the health handler is exempt. An invalid or missing token in token mode prevents application startup or denies requests.

The shared token is **only a private rehearsal gate**. It is not individual identity, role-based authorization, tenant isolation or production authentication. An authorized operator can mutate the isolated synthetic dataset. Do not expose it directly to the internet, distribute a shared privileged token to visitors or use it for real operational data. Resource limits are proposed, not measured on EC2. CI starts a separate disposable stack and checks unauthorized and authorized requests; no deployment is configured. The private demo must pass its new pipeline before any real pilot. Storage mapping, lifecycle controls, stable HTTPS, rate limits and public access design remain future work.

## Concepts to discuss in an interview

1. **NestJS:** controllers handle HTTP requests, services implement business logic, DTOs validate input, and providers use dependency injection.
2. **PostgreSQL:** relational data, foreign keys and versioned migrations make the schema reproducible.
3. **Docker:** a multi-stage Dockerfile separates build and runtime dependencies; Compose connects the API and database; health checks report service readiness.
4. **CI:** GitHub Actions runs tests, builds the TypeScript application and validates the Docker image build; there is no automatic deployment.
5. **Limitations:** authentication, authorization, pagination and observability remain unimplemented; the Compose CI smoke checks cover selected database integration paths. **Do not expose this API publicly** before implementing appropriate security.

## Planned improvements

- Expand the PostgreSQL integration tests to cover additional failure and concurrency cases.
- Add simulated metrics and alerts (for example, hours since last maintenance).
- Build a Next.js frontend, keeping it separate from the NestJS backend.
- Implement authentication, authorization, secrets management and secure deployment.

## Git workflow

```powershell
git checkout -b feature/your-change
# Make changes, test them, and commit.
git add .
git commit -m "docs: describe your change"
git push -u origin feature/your-change
```

Use a dedicated feature branch for each improvement and open a pull request after testing. Keep documentation about Docker validation accurate: CI image builds and isolated Compose integration tests are verified on PR #3; local workstation operation and AWS deployment remain unconfirmed.

## License

MIT (see `LICENSE`).
