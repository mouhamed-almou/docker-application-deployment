# Docker Application Deployment

[![CI](https://github.com/mouhamed-almou/docker-application-deployment/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mouhamed-almou/docker-application-deployment/actions/workflows/ci.yml)
![Version](https://img.shields.io/badge/version-1.0.0-2ea44f)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=flat&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB)
![Nginx](https://img.shields.io/badge/Nginx-009639?style=flat&logo=nginx&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-222222?style=flat&logo=linux&logoColor=FCC624)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A containerized deployment status dashboard built with React,
TypeScript and Express, deployed on Ubuntu Server using Docker
Compose and Nginx.

The project demonstrates how to build, isolate, deploy and verify
a multi-container web application on a Linux server.

**[Quick start](#quick-start) · [Architecture](docs/architecture.md) · [API](#http-endpoints) · [CI pipeline](#continuous-integration)**

## Dashboard

![Deployment Status Dashboard running in production](docs/screenshots/dashboard-desktop.png)

The dashboard displays live information from the deployed backend.

- Service health and availability
- Application version and environment
- Node.js runtime version
- Container hostname and process uptime
- Server timestamps in UTC
- Automatic refresh every 30 seconds
- Manual refresh, error handling and retry support

### Responsive design

The interface adapts to desktop, tablet and mobile screens.

| Tablet | Mobile |
|:---:|:---:|
| <img src="docs/screenshots/dashboard-tablet.png" width="460" alt="Tablet dashboard layout"> | <img src="docs/screenshots/dashboard-mobile.png" width="240" alt="Mobile dashboard layout"> |

All screenshots were captured from the running deployment using
Chromium and Playwright in a temporary Docker container.

## Project overview

This project covers the lifecycle of a containerized web application,
from application development and automated testing to deployment
and operational verification.

The reference deployment runs on an Ubuntu Server virtual machine
hosted on a physical Dell server running Proxmox VE.

The implementation focuses on reproducible builds, service
isolation, container health, resource management and continuous
integration.

## Architecture

```mermaid
flowchart TD
    Client["Browser or HTTP client"]
    Access["Host loopback · 127.0.0.1:8081"]

    subgraph Docker["Docker Compose"]
        Frontend["Nginx · Port 8080"]
        Assets["React and Tailwind CSS"]
        Backend["Express API · Port 3000"]
        Runtime["Node.js runtime information"]

        Frontend -->|Static assets| Assets
        Frontend -->|Reverse proxy| Backend
        Backend --> Runtime
    end

    Client -->|Local access or SSH tunnel| Access
    Access --> Frontend
```

Nginx serves the compiled React application and proxies API requests
to the Express backend.

Both containers communicate through a dedicated Docker bridge
network. Only the frontend publishes a host port, bound to the
loopback interface.

The application is stateless and requires no database.

See the [architecture documentation](docs/architecture.md) for
request flows, container builds, networking and design decisions.

## Technology stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS 4 |
| Build tooling | Vite, npm |
| Backend | Node.js 24, Express 5, TypeScript |
| Web server | Nginx |
| Containerization | Docker, multi-stage builds |
| Orchestration | Docker Compose |
| Testing | Node.js test runner, HTTP integration checks |
| Browser validation | Firefox, Chromium, Playwright |
| Continuous integration | GitHub Actions |
| Infrastructure | Ubuntu Server, Proxmox VE |
| Administration | Linux, Bash, SSH |

## Quick start

### Prerequisites

- Git
- Docker Engine with BuildKit
- Docker Compose v2 or later
- curl for HTTP verification
- Port 8081 available on the Docker host

The containerized deployment does not require a local Node.js
installation.

### 1. Clone the repository

```bash
git clone https://github.com/mouhamed-almou/docker-application-deployment.git
cd docker-application-deployment
```

### 2. Validate the configuration

```bash
docker compose config --quiet
```

### 3. Build and start the application

```bash
docker compose up --build --detach --wait
```

Docker Compose builds both application images, creates the
application network and starts the services.

The frontend waits for the backend health check to succeed.

### 4. Check service status

```bash
docker compose ps
```

Both services should report a healthy status.

Open [http://127.0.0.1:8081](http://127.0.0.1:8081) on the Docker host.

If your Linux account requires elevated Docker permissions,
prefix the Docker commands with `sudo`.

### Remote access through SSH

When the application runs on a remote server, create a local SSH
tunnel from your workstation.

```bash
ssh -N -L 127.0.0.1:8081:127.0.0.1:8081 user@server
```

Replace `user@server` with your SSH destination.

Keep the tunnel open and visit
[http://127.0.0.1:8081](http://127.0.0.1:8081)
in your local browser.

## HTTP endpoints

All endpoints are available through the Nginx reverse proxy.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | React dashboard |
| GET | `/nginx-health` | Nginx health check |
| GET | `/health` | Backend health check |
| GET | `/api/info` | Application and runtime metadata |
| GET | `/api/status` | Hostname, uptime and UTC timestamp |

### Verify application health

```bash
curl -fsS http://127.0.0.1:8081/health
```

Expected response

```json
{
  "status": "healthy"
}
```

### Retrieve application information

```bash
curl -fsS http://127.0.0.1:8081/api/info
```

Example response

```json
{
  "name": "deployment-status-dashboard",
  "version": "1.0.0",
  "environment": "production",
  "nodeVersion": "v24.24.0"
}
```

### Retrieve runtime status

```bash
curl -fsS http://127.0.0.1:8081/api/status
```

The response includes the container hostname, process uptime in
seconds and a timestamp in ISO 8601 format.

## Container security

The deployment applies the following runtime controls.

| Control | Backend | Frontend |
|---|---|---|
| Non-root user | `node` | `nginx` |
| Read-only root filesystem | Enabled | Enabled |
| Linux capabilities | Dropped | Dropped |
| No new privileges | Enabled | Enabled |
| Health checks | Enabled | Enabled |
| Memory limit | 256 MiB | 128 MiB |
| Process limit | 100 | 100 |
| Published host port | None | `127.0.0.1:8081` |

Additional implementation details include multi-stage builds,
production-only backend dependencies and Docker build-context
exclusions.

The dashboard exposes operational metadata and has no built-in
user authentication. The reference deployment uses loopback
binding and SSH for remote access.

Review authentication, TLS and network access controls before
making the application publicly accessible.

## Continuous integration

GitHub Actions validates pull requests and changes to the main
branch.

```mermaid
flowchart TD
    Trigger["Pull request or push to main"]
    Backend["Backend tests and build"]
    Frontend["Frontend tests and build"]
    Docker["Docker configuration validation"]
    Integration["Container integration and security"]
    Result["CI result"]

    Trigger --> Backend
    Trigger --> Frontend
    Trigger --> Docker
    Backend --> Integration
    Frontend --> Integration
    Docker --> Integration
    Integration --> Result
```

### Automated checks

| Job | Validation |
|---|---|
| Backend | Dependency installation, audit, TypeScript, build and API tests |
| Frontend | Dependency installation, audit, tests and production build |
| Docker validation | Dockerfile and Compose configuration |
| Integration | Image builds, container startup, HTTP requests, networking and runtime controls |

### Automated test inventory

| Test suite | Tests |
|---|---:|
| Backend API and HTTP contracts | 24 |
| Frontend API service | 23 |
| Automatic refresh timer | 10 |
| **Total** | **57** |

Integration jobs run in isolated GitHub-hosted environments.

The workflow collects failure diagnostics and removes temporary
containers after testing.

Production deployment is managed separately.

[View workflow](.github/workflows/ci.yml) ·
[View GitHub Actions runs](https://github.com/mouhamed-almou/docker-application-deployment/actions)

## Running application tests locally

Local development and test execution require Node.js 24 and npm.

### Backend

```bash
cd backend
npm ci
npm run typecheck
npm run build
npm test
```

### Frontend

From the repository root, run the following commands.

```bash
cd frontend
npm ci
node --experimental-strip-types --test tests/*.test.mjs
npm run build
```

## Operations

### View application logs

```bash
docker compose logs --tail=100
```

### Follow backend logs

```bash
docker compose logs --follow backend
```

### Inspect resource usage

```bash
docker stats --no-stream $(docker compose ps -q)
```

### Stop and remove the application stack

```bash
docker compose down
```

This removes the project's containers and Compose network.

## Repository structure

| Path | Responsibility |
|---|---|
| [backend/](backend/) | Express API and TypeScript source |
| [backend/tests/](backend/tests/) | Backend automated tests |
| [backend/Dockerfile](backend/Dockerfile) | Multi-stage backend image |
| [frontend/](frontend/) | React application and Tailwind CSS |
| [frontend/tests/](frontend/tests/) | Frontend automated tests |
| [frontend/Dockerfile](frontend/Dockerfile) | Frontend build and Nginx runtime |
| [frontend/nginx.conf](frontend/nginx.conf) | Reverse proxy configuration |
| [compose.yaml](compose.yaml) | Service orchestration and runtime controls |
| [.github/workflows/](.github/workflows/) | Continuous integration |
| [docs/](docs/) | Technical documentation and screenshots |

## Deployment validation

The reference deployment has been tested on an Ubuntu Server
virtual machine running under Proxmox VE.

| Validation | Result |
|---|---|
| Backend and frontend production builds | Passed |
| Docker Compose deployment | Passed |
| Container health checks | Passed |
| HTTP endpoint verification | 5 endpoints passed |
| Automated application tests | 57 tests passed |
| Responsive browser validation | 6 viewport sizes passed |
| Manual and automatic refresh | Passed |
| GitHub Actions pipeline | 4 jobs passed |

These results describe completed validation runs. Current CI status
is available through the workflow badge.

## Documentation

- [Application architecture](docs/architecture.md)
- [Deployment guide](docs/deployment.md)
- [REST API reference](docs/api.md)
- [Continuous integration](docs/ci.md)
- [Container security](docs/security.md)
- [Troubleshooting guide](docs/troubleshooting.md)
- [Dashboard screenshots](docs/screenshots/)
- [CI workflow](.github/workflows/ci.yml)
- [Changelog](CHANGELOG.md)

## Project scope

The dashboard monitors the health and runtime of its own backend
process. It does not collect historical infrastructure metrics.

The current deployment uses one frontend container and one backend
container.

## Author

**Mouhamed Almou Inguidazane**

[GitHub](https://github.com/mouhamed-almou) ·
[LinkedIn](https://www.linkedin.com/in/almou-inguidazane-mouhamed)

## License

This project is distributed under the [MIT License](LICENSE).
