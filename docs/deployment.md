# Deployment Guide

[Back to README](../README.md) · [Architecture](architecture.md)

## 1. Overview

This guide describes how to build, deploy and operate the
Deployment Status Dashboard on a Linux host using Docker Compose.

The application consists of two services.

| Service | Runtime | Internal port |
|---|---|---:|
| Backend | Node.js 24 and Express | 3000 |
| Frontend | Nginx | 8080 |

The frontend publishes port 8081 on the host loopback interface.

## 2. Prerequisites

- Linux host
- Git
- Docker Engine with BuildKit
- Docker Compose v2 or later
- curl
- Available TCP port 8081
- Network access to download build dependencies

Node.js is installed inside the build containers.

Confirm that the required tools are available.

```bash
git --version
docker version
docker compose version
docker buildx version
```

Use `sudo` before Docker commands if required by the host's
permission configuration.

## 3. Clone the repository

```bash
git clone https://github.com/mouhamed-almou/docker-application-deployment.git
cd docker-application-deployment
```

Run the remaining Docker commands from the repository root.

## 4. Validate the deployment configuration

```bash
docker compose config --quiet
docker compose config --services
docker compose config --images
```

The configuration defines the `backend` and `frontend` services.

Check whether the deployment port is already in use.

```bash
ss -ltn 'sport = :8081'
```

Resolve any port conflict before starting the application.

## 5. Build the production images

```bash
docker compose build
```

### Backend

The backend uses a multi-stage build to compile TypeScript and
install production dependencies separately.

The final image runs the compiled Express application using the
non-root `node` account.

### Frontend

The frontend build compiles React, TypeScript and Tailwind CSS
into static production assets.

The final image serves those assets through Nginx using the
non-root `nginx` account.

## 6. Start the application

```bash
docker compose up --detach --wait
```

Alternatively, build and start both services in one command.

```bash
docker compose up --build --detach --wait
```

Docker Compose creates a dedicated bridge network and starts
the backend before the dependent frontend.

The frontend depends on a successful backend health check.

## 7. Verify deployment

```bash
docker compose ps
```

Both services should report a healthy state.

Run the following HTTP checks.

```bash
BASE_URL="http://127.0.0.1:8081"

for endpoint in / /nginx-health /health /api/info /api/status; do
    curl -fsS --max-time 10 \
        -o /dev/null \
        -w "$endpoint HTTP %{http_code}\n" \
        "$BASE_URL$endpoint" || exit 1
done
```

All five endpoints should return HTTP 200.

Inspect the application metadata.

```bash
curl -fsS http://127.0.0.1:8081/api/info
```

The environment should be `production`.

## 8. Backend environment configuration

The Compose configuration supplies the following values.

| Variable | Value | Purpose |
|---|---|---|
| `NODE_ENV` | `production` | Application environment |
| `HOST` | `0.0.0.0` | Listen on container interfaces |
| `PORT` | `3000` | Internal API port |

The backend port is available within the Docker network without
being published directly to the host.

## 9. Remote access

The reference deployment uses SSH local port forwarding.

Run this command on the client workstation.

```bash
ssh -N -L 127.0.0.1:8081:127.0.0.1:8081 user@server
```

Replace `user@server` with the SSH destination.

Open [http://127.0.0.1:8081](http://127.0.0.1:8081)
in the workstation browser.

Closing the tunnel removes the forwarded connection. The
application continues running on the server.

## 10. Monitoring

### Service status

```bash
docker compose ps
```

### Application logs

```bash
docker compose logs --tail=100
```

### Follow individual services

```bash
docker compose logs --follow frontend
```

```bash
docker compose logs --follow backend
```

### Resource usage

```bash
docker stats --no-stream $(docker compose ps -q)
```

## 11. Health checks

| Setting | Backend | Frontend |
|---|---|---|
| Endpoint | `/health` | `/nginx-health` |
| Interval | 15 seconds | 15 seconds |
| Timeout | 5 seconds | 5 seconds |
| Retries | 3 | 3 |
| Start period | 10 seconds | 10 seconds |

The backend check verifies the HTTP response and healthy status.

The frontend check verifies that Nginx responds.

An unhealthy container requires investigation. A health check
failure alone does not trigger a restart under the configured
restart policy.

## 12. Updating the deployment

Record the current revision before updating.

```bash
git status --short --branch
git rev-parse HEAD
docker compose images
```

For additional rollback protection, preserve the current image
IDs or tag the existing images before rebuilding.

After reviewing the intended changes on a clean main branch,
update the checkout and rebuild the services.

```bash
git pull --ff-only origin main
docker compose config --quiet
docker compose up --build --detach --wait
```

Repeat the deployment verification steps after the update.

The single-instance deployment may experience a short
interruption while containers are recreated.

## 13. Rollback strategy

Before updating, retain the previous Git revision and known-good
container images.

If a deployment fails, inspect the logs before changing the stack.

A previous Git revision can be checked out in a separate worktree
and rebuilt using the same Compose project name.

```bash
git worktree add --detach ../dashboard-rollback PREVIOUS_COMMIT
cd ../dashboard-rollback
docker compose config --quiet
docker compose up --build --detach --wait
```

Replace `PREVIOUS_COMMIT` with the verified revision.

Rebuilding an older revision may resolve different base images.
Retained image digests provide stronger reproducibility.

Verify application health before declaring recovery complete.

## 14. Stop the application

Stop services while preserving their containers.

```bash
docker compose stop
```

Start the existing containers again.

```bash
docker compose start
```

Remove the application containers and Compose network.

```bash
docker compose down
```

The application is stateless and does not require persistent
database volumes.

## 15. Related documentation

- [Architecture](architecture.md)
- [API reference](api.md)
- [Security](security.md)
- [Troubleshooting](troubleshooting.md)
- [Compose configuration](../compose.yaml)
