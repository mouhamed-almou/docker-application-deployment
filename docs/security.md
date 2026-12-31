# Container Security

[Back to README](../README.md) · [Architecture](architecture.md)

## 1. Overview

The reference deployment applies container isolation, resource
limits and restricted network exposure.

The application is designed for a controlled home lab environment.

## 2. Runtime controls

| Control | Backend | Frontend |
|---|---|---|
| Runtime user | node | nginx |
| Read-only root filesystem | Enabled | Enabled |
| Linux capabilities | All dropped | All dropped |
| No new privileges | Enabled | Enabled |
| Memory limit | 256 MiB | 128 MiB |
| Process limit | 100 | 100 |
| Published host port | None | 127.0.0.1:8081 |

The combined memory limit for the two application containers
is 384 MiB.

## 3. Non-root execution

The backend executes the Node.js process using the `node` user.

The frontend executes Nginx using the `nginx` user and listens
on port 8080 inside its container.

Verify the runtime identities.

```bash
docker compose exec -T backend id
docker compose exec -T frontend id
```

## 4. Filesystem restrictions

Both services use read-only root filesystems.

Nginx uses temporary writable storage for runtime operations
that require filesystem access.

The application does not require persistent database volumes.

## 5. Linux capabilities

Both services drop Linux capabilities through the Compose
configuration.

The `no-new-privileges` option restricts processes from gaining
additional privileges through executable transitions.

These controls operate alongside the host's container runtime
and kernel protections.

## 6. Network isolation

The frontend and backend share a dedicated Docker bridge network.

Only the frontend publishes a host port.

| Interface | Exposure |
|---|---|
| Host loopback | Dashboard on TCP 8081 |
| Frontend container | Nginx on TCP 8080 |
| Backend container | Express on TCP 3000 |

The reference deployment uses SSH local port forwarding for
remote browser access.

Inspect published ports with the following command.

```bash
docker compose ps
```

The backend should have no host port mapping.

## 7. Build-time controls

The project uses multi-stage Dockerfiles to separate compilation
from runtime execution.

The backend runtime contains production dependencies and compiled
JavaScript.

The frontend runtime contains Nginx and compiled static assets.

Docker build-context exclusions reduce unnecessary files
transferred during builds.

## 8. Dependency management

The project commits dependency lockfiles for both applications.

GitHub Actions performs dependency audits and validates
reproducible installations.

Dependency versions and base images should be reviewed regularly
as part of maintenance.

A successful dependency audit does not establish that the entire
application or container image is free of vulnerabilities.

## 9. Operational metadata

The dashboard exposes application version, runtime version,
hostname, uptime and server timestamps.

The application does not implement user authentication,
authorization or application-level TLS.

Before exposing the dashboard beyond a trusted environment,
review the following controls.

- Authentication and authorization
- HTTPS termination and certificate management
- Firewall and network access policies
- Operational metadata exposure
- Logging and retention requirements

## 10. Runtime verification

Inspect the effective security configuration of both services.

```bash
for service in backend frontend; do
    container="$(docker compose ps -q "$service")"

    docker inspect \
        --format 'User={{.Config.User}}' \
        "$container"

    docker inspect \
        --format 'ReadOnly={{.HostConfig.ReadonlyRootfs}}' \
        "$container"

    docker inspect \
        --format 'Capabilities={{json .HostConfig.CapDrop}}' \
        "$container"

    docker inspect \
        --format 'Security={{json .HostConfig.SecurityOpt}}' \
        "$container"

    docker inspect \
        --format 'Memory={{.HostConfig.Memory}}' \
        "$container"
done
```

The CI integration job also validates container runtime controls.

## 11. Scope

This project demonstrates container runtime hardening and
restricted service exposure.

It does not provide a complete production security platform,
centralized authentication, image signing or intrusion detection.

## 12. Related configuration

- [Compose configuration](../compose.yaml)
- [Backend Dockerfile](../backend/Dockerfile)
- [Frontend Dockerfile](../frontend/Dockerfile)
- [Nginx configuration](../frontend/nginx.conf)
- [CI workflow](../.github/workflows/ci.yml)
