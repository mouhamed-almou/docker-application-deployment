# Troubleshooting Guide

[Back to README](../README.md) · [Deployment guide](deployment.md)

## 1. Initial diagnostics

Run these checks from the repository root before restarting
or rebuilding services.

```bash
docker compose config --quiet
docker compose ps --all
docker compose logs --tail=100
df -h /
free -h
```

On hosts that require elevated Docker permissions, prefix Docker
commands with `sudo`.

## 2. Common symptoms

| Symptom | First check |
|---|---|
| Docker permission denied | User access to the Docker socket |
| Port already allocated | Host TCP listeners |
| Backend unhealthy | Backend logs and health history |
| HTTP 502 | Nginx connectivity to the backend |
| Dashboard unavailable | Frontend status and port mapping |
| Stale dashboard information | Backend health and API responses |
| Browser connection refused | SSH tunnel and local port |
| Build failure | Build logs and available resources |

## 3. Docker permission denied

Inspect the Docker service, current account and socket ownership.

```bash
systemctl is-active docker
id
ls -l /var/run/docker.sock
sudo docker info
```

If privileged Docker commands work, use the host's approved
Docker access policy.

Avoid granting unrestricted filesystem permissions to the Docker
socket.

## 4. Port 8081 already allocated

Identify the process listening on the deployment port.

```bash
sudo ss -ltnp 'sport = :8081'
docker ps --format 'table {{.Names}}\t{{.Ports}}'
```

Determine whether the existing listener belongs to the dashboard
or an unrelated application.

Review the port mapping before making changes. Preserve existing
services that use other ports.

## 5. Backend container unhealthy

Inspect the backend service.

```bash
docker compose ps --all
docker compose logs --tail=100 backend
```

Inspect recent health-check results.

```bash
docker inspect \
    --format '{{json .State.Health}}' \
    "$(docker compose ps --all -q backend)"
```

Check the application startup logs and verify the configured
environment variables and listening port.

## 6. HTTP 502 Bad Gateway

A 502 response can occur when Nginx cannot obtain a valid response
from the backend.

Check Nginx independently.

```bash
curl -i http://127.0.0.1:8081/nginx-health
```

Check the backend through the proxy.

```bash
curl -i http://127.0.0.1:8081/health
```

Inspect both services.

```bash
docker compose logs --tail=100 frontend backend
```

Test backend connectivity from the frontend container.

```bash
docker compose exec -T frontend \
    curl -fsS --max-time 5 http://backend:3000/health
```

If the internal request fails, inspect backend health and Docker
network membership.

## 7. Dashboard unavailable

Verify the published frontend port.

```bash
docker compose port frontend 8080
curl -I http://127.0.0.1:8081/
```

Inspect Nginx configuration and logs.

```bash
docker compose exec -T frontend nginx -t
docker compose logs --tail=100 frontend
```

## 8. Dashboard shows stale information

Check the API endpoints individually.

```bash
curl -fsS --max-time 10 http://127.0.0.1:8081/health
curl -fsS --max-time 10 http://127.0.0.1:8081/api/info
curl -fsS --max-time 10 http://127.0.0.1:8081/api/status
```

Use browser developer tools to inspect failed HTTP requests,
response status codes and JSON payloads.

The dashboard refreshes automatically every 30 seconds.

A failed refresh can leave previously retrieved data visible
with a stale-data warning.

## 9. SSH tunnel connection refused

First confirm that the dashboard responds on the remote host.

```bash
curl -fsS http://127.0.0.1:8081/health
```

Then establish the tunnel from the client workstation.

```bash
ssh -N -o ExitOnForwardFailure=yes \
    -L 127.0.0.1:8081:127.0.0.1:8081 user@server
```

If the workstation already uses port 8081, select another local
port while keeping the remote destination unchanged.

```bash
ssh -N -o ExitOnForwardFailure=yes \
    -L 127.0.0.1:9081:127.0.0.1:8081 user@server
```

Open [http://127.0.0.1:9081](http://127.0.0.1:9081)
for the alternative tunnel.

## 10. Docker build failure

Inspect resource availability.

```bash
df -h /
free -h
docker system df
```

Review the build output for the affected service.

```bash
docker compose build backend
```

```bash
docker compose build frontend
```

Check dependency lockfiles, registry connectivity and base image
availability.

Review disk usage before removing Docker resources. Other
applications may share images and build cache.

## 11. GitHub Actions failure

List recent workflow executions.

```bash
gh run list --workflow ci.yml --limit 10
```

Inspect the failed execution.

```bash
gh run view RUN_ID --log-failed
```

Replace `RUN_ID` with the workflow execution identifier.

Identify the failing job before changing application code or
container configuration.

## 12. Recovery verification

After resolving an issue, verify service status and HTTP responses.

```bash
docker compose ps

for endpoint in / /nginx-health /health /api/info /api/status; do
    curl -fsS --max-time 10 \
        -o /dev/null \
        -w "$endpoint HTTP %{http_code}\n" \
        "http://127.0.0.1:8081$endpoint" || exit 1
done
```

Confirm that both containers are healthy and that all endpoints
return HTTP 200.

Review the dashboard in a browser and confirm that runtime
information refreshes successfully.

## 13. Related documentation

- [Architecture](architecture.md)
- [Deployment guide](deployment.md)
- [API reference](api.md)
- [Continuous integration](ci.md)
- [Security](security.md)
