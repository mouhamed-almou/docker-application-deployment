# Continuous Integration

[Back to README](../README.md) · [Workflow source](../.github/workflows/ci.yml)

## 1. Overview

GitHub Actions validates application changes before integration
and verifies the main branch after changes are merged.

The pipeline runs application tests, builds production artifacts
and validates the containerized deployment.

## 2. Workflow triggers

| Event | Behavior |
|---|---|
| Pull request targeting main | Validate the proposed changes |
| Push to main | Validate the updated main branch |
| Manual dispatch | Run the workflow manually |

The workflow uses GitHub-hosted Ubuntu 26.04 runners.

## 3. Pipeline architecture

```mermaid
flowchart TD
    Start["GitHub Actions workflow"]
    Backend["Backend validation"]
    Frontend["Frontend validation"]
    Docker["Docker configuration"]
    Integration["Integration and security"]
    Result["Workflow result"]

    Start --> Backend
    Start --> Frontend
    Start --> Docker

    Backend --> Integration
    Frontend --> Integration
    Docker --> Integration

    Integration --> Result
```

The backend, frontend and Docker configuration jobs can run
independently.

The integration job depends on successful completion of all
three validation jobs.

## 4. Backend job

The backend job validates the Express API using Node.js 24.

- Restore the npm download cache.
- Install dependencies from the lockfile.
- Audit dependencies.
- Validate TypeScript.
- Compile the backend.
- Execute API contract tests.

Local reproduction from the repository root

```bash
cd backend
npm ci
npm run typecheck
npm run build
npm test
```

## 5. Frontend job

The frontend job validates the React application and its service
layer.

- Install locked dependencies.
- Audit dependencies.
- Execute API client and timer tests.
- Run TypeScript validation and the Vite production build.

Local reproduction from the repository root

```bash
cd frontend
npm ci
node --experimental-strip-types --test tests/*.test.mjs
npm run build
```

## 6. Docker configuration job

The Docker validation job checks the Compose configuration and
both Dockerfiles.

```bash
docker compose config --quiet
docker buildx build --check backend
docker buildx build --check frontend
```

These checks identify configuration and Dockerfile issues before
the integration environment is started.

## 7. Integration and security job

The integration job builds production images and starts a
temporary Compose stack on the GitHub-hosted runner.

It validates the following properties.

- Successful container startup
- Backend and frontend health
- HTTP endpoint availability
- API response contracts
- Frontend static assets and reverse proxy behavior
- Non-root runtime users
- Read-only root filesystems
- Container resource limits
- Network isolation

Failure diagnostics assist with troubleshooting.

The cleanup step removes the temporary Compose stack after
the integration checks.

## 8. Automated test inventory

| Suite | Tests |
|---|---:|
| Backend API contracts | 24 |
| Frontend API service | 23 |
| Automatic refresh timer | 10 |
| Total | 57 |

The browser validation performed during development is separate
from these persistent automated tests.

## 9. Dependency management

Both application directories contain npm lockfiles.

The workflow uses `npm ci` to install dependencies according
to the committed lockfiles.

Caching npm downloads reduces repeated network transfers while
retaining clean dependency installations.

## 10. Workflow permissions

The workflow requests read-only access to repository contents.

It uses GitHub-hosted runners and does not require SSH access
to the home lab deployment.

Application deployment remains a separate operation.

## 11. Inspect workflow executions

List recent workflow executions using GitHub CLI.

```bash
gh run list --workflow ci.yml --limit 10
```

Inspect an individual execution.

```bash
gh run view RUN_ID
```

Display logs from failed steps.

```bash
gh run view RUN_ID --log-failed
```

Replace `RUN_ID` with the numeric workflow execution identifier.

## 12. Related resources

- [GitHub Actions workflow](../.github/workflows/ci.yml)
- [Workflow execution history](https://github.com/mouhamed-almou/docker-application-deployment/actions)
- [Backend tests](../backend/tests/app.test.mjs)
- [Frontend API tests](../frontend/tests/api.test.mjs)
- [Automatic refresh tests](../frontend/tests/autoRefresh.test.mjs)
- [Container security](security.md)
