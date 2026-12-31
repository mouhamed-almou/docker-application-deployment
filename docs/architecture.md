# Application Architecture

[Back to README](../README.md)

## 1. Overview

The Deployment Status Dashboard is a containerized web application
that displays the health, application metadata and runtime information
of a Node.js service.

The application consists of two independently built Docker images.
Nginx serves the compiled React frontend and forwards API requests
to an Express backend over a Docker bridge network.

Docker Compose manages service startup, health checks, networking
and resource limits.

## 2. System architecture

```mermaid
flowchart TD
    Browser["Web browser"]
    Tunnel["SSH local port forwarding"]

    subgraph Server["Ubuntu Server virtual machine"]
        Listener["127.0.0.1:8081"]

        subgraph Compose["Docker Compose project"]
            Frontend["Nginx frontend · Port 8080"]
            Assets["React application and Tailwind CSS"]
            Backend["Express API · Port 3000"]
            Runtime["Node.js process and OS metadata"]

            Frontend -->|Static assets| Assets
            Frontend -->|Reverse proxy| Backend
            Backend --> Runtime
        end

        Listener --> Frontend
    end

    Browser --> Tunnel
    Tunnel --> Listener
```

The browser accesses a single HTTP origin. Nginx handles static
assets and forwards API requests to the backend.

The backend has no published host port. Only the frontend publishes
a port, bound to the server's loopback interface.

## 3. Technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19 | Dashboard components and state |
| Styling | Tailwind CSS 4 | Responsive layout and visual design |
| Language | TypeScript | Static type checking |
| Frontend build | Vite | Production asset generation |
| Backend | Express 5 | REST API and HTTP error handling |
| Runtime | Node.js 24 | Application execution |
| Web server | Nginx | Static assets and reverse proxy |
| Containers | Docker | Application packaging and isolation |
| Orchestration | Docker Compose | Multi-container lifecycle |
| CI | GitHub Actions | Automated validation |
| Operating system | Ubuntu Server | Docker host |
| Virtualization | Proxmox VE | Virtual machine management |

## 4. Frontend architecture

The frontend is a React application written in TypeScript.

The dashboard coordinates API requests and distributes validated
responses to presentation components.

```mermaid
flowchart TD
    App["App"]
    Dashboard["Dashboard"]
    API["API service"]
    Timer["Auto-refresh service"]
    Health["HealthCard"]
    Application["ApplicationCard"]
    Runtime["RuntimeCard"]
    States["LoadingState and ErrorMessage"]

    App --> Dashboard
    Dashboard --> API
    Timer --> Dashboard
    Dashboard --> Health
    Dashboard --> Application
    Dashboard --> Runtime
    Dashboard --> States
```

### Component responsibilities

| Component | Responsibility |
|---|---|
| App | Application entry component |
| Dashboard | Request lifecycle and dashboard state |
| HealthCard | Service health indicator |
| ApplicationCard | Version and environment information |
| RuntimeCard | Hostname, process uptime and timestamp |
| LoadingState | Accessible loading feedback |
| ErrorMessage | Error feedback and retry action |

### Data refresh behavior

- Fetches the three application endpoints concurrently.
- Refreshes automatically every 30 seconds.
- Supports manual refresh.
- Prevents overlapping refresh operations.
- Cancels active requests during component cleanup.
- Applies a five-second timeout to API requests.
- Validates API responses at runtime.
- Warns users when previously loaded data becomes stale.

Server timestamps are displayed in UTC.

## 5. Backend architecture

The backend uses Express and TypeScript.

Application construction and HTTP server startup are separated so
the API can be tested independently from the production server.

| Source file | Responsibility |
|---|---|
| `backend/src/app.ts` | Express application, routes and error handlers |
| `backend/src/server.ts` | Network binding and graceful shutdown |
| `backend/tests/app.test.mjs` | API contract and HTTP response tests |

### REST endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Application health |
| GET | `/api/info` | Application name, version and environment |
| GET | `/api/status` | Runtime hostname, uptime and UTC timestamp |

The runtime endpoint disables HTTP caching.

Unknown routes return structured JSON errors. The application
disables the Express identification header and avoids returning
internal stack traces to clients.

The HTTP server handles SIGTERM and SIGINT to support graceful
container shutdown.

## 6. Request lifecycle

```mermaid
sequenceDiagram
    participant Browser
    participant Nginx
    participant API as Express API

    Browser->>Nginx: GET /
    Nginx-->>Browser: HTML, JavaScript and CSS

    par Service health
        Browser->>Nginx: GET /health
        Nginx->>API: GET /health
        API-->>Nginx: Health response
        Nginx-->>Browser: JSON
    and Application information
        Browser->>Nginx: GET /api/info
        Nginx->>API: GET /api/info
        API-->>Nginx: Application metadata
        Nginx-->>Browser: JSON
    and Runtime status
        Browser->>Nginx: GET /api/status
        Nginx->>API: GET /api/status
        API-->>Nginx: Runtime metadata
        Nginx-->>Browser: JSON
    end

    Browser->>Browser: Validate and render responses

    loop Every 30 seconds
        Browser->>Nginx: Refresh dashboard data
        Nginx->>API: Forward API requests
        API-->>Nginx: Updated responses
        Nginx-->>Browser: Updated JSON
    end
```

The frontend uses relative endpoint URLs. The same application
code works with the Vite development proxy and the production
Nginx reverse proxy.

## 7. Container image architecture

Both services use multi-stage Docker builds.

### Backend image

```mermaid
flowchart TD
    Source["TypeScript source and lockfile"]
    Build["Build stage"]
    Dependencies["Production dependency stage"]
    Runtime["Node.js runtime image"]
    Process["Express process running as node"]

    Source --> Build
    Source --> Dependencies
    Build -->|Compiled JavaScript| Runtime
    Dependencies -->|Production dependencies| Runtime
    Runtime --> Process
```

The final image contains compiled JavaScript and production
dependencies. TypeScript compilation takes place during the build.

### Frontend image

```mermaid
flowchart TD
    Source["React and TypeScript source"]
    Builder["Node.js build stage"]
    Vite["Vite production build"]
    Static["Compiled HTML, CSS and JavaScript"]
    Nginx["Non-root Nginx runtime"]

    Source --> Builder
    Builder --> Vite
    Vite --> Static
    Static --> Nginx
```

Nginx serves the production assets without requiring a Node.js
development server in the frontend runtime container.

## 8. Networking

Docker Compose connects both services through a dedicated bridge
network.

| Component | Listening port | Host publication |
|---|---:|---|
| Frontend | 8080 | `127.0.0.1:8081` |
| Backend | 3000 | None |

Nginx communicates with the backend using Docker service discovery.

The browser sends all application requests to the frontend origin.

### Remote access

The home lab uses SSH local port forwarding to access the dashboard
from a workstation.

```bash
ssh -N -L 127.0.0.1:8081:127.0.0.1:8081 user@server
```

Replace `user@server` with the SSH destination for the Docker host.

Once connected, open [http://127.0.0.1:8081](http://127.0.0.1:8081)
on the workstation.

## 9. Container security and resource limits

| Control | Backend | Frontend |
|---|---|---|
| Runtime user | `node` | `nginx` |
| Root filesystem | Read-only | Read-only |
| Linux capabilities | Dropped | Dropped |
| No new privileges | Enabled | Enabled |
| Memory limit | 256 MiB | 128 MiB |
| Health check | Enabled | Enabled |
| Host port published | No | Loopback only |

The combined configured memory limit is 384 MiB.

Application containers run under non-root accounts. Writable
temporary directories support runtime operations while the root
filesystem remains read-only.

The dashboard exposes operational metadata. The deployed home lab
configuration restricts access through loopback binding and SSH.

Public deployment would require a separate access-control and
transport-security design.

## 10. Health checks and service startup

The backend health check verifies the Express application through
`/health`.

The frontend health check verifies Nginx through `/nginx-health`.

Docker Compose waits for the backend health check to succeed before
starting the dependent frontend service.

```mermaid
flowchart TD
    Start["Docker Compose startup"]
    Backend["Start backend"]
    Check["Backend health check"]
    Ready{"Backend healthy?"}
    Frontend["Start frontend"]
    Proxy["Nginx health check"]
    Dashboard["Dashboard available"]

    Start --> Backend
    Backend --> Check
    Check --> Ready
    Ready -->|Yes| Frontend
    Ready -->|No, retry while permitted| Check
    Frontend --> Proxy
    Proxy -->|Healthy| Dashboard
```

A successful Nginx health check verifies the web server. The
application health endpoint provides a separate check of the
backend through the reverse proxy.

## 11. Continuous integration

GitHub Actions validates application changes using four jobs.

```mermaid
flowchart TD
    Trigger["Pull request or push to main"]
    Backend["Backend validation"]
    Frontend["Frontend validation"]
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

The pipeline checks dependency installation, TypeScript compilation,
application tests, production builds and Docker integration.

| Test suite | Tests |
|---|---:|
| Backend API contracts | 24 |
| Frontend API service | 23 |
| Automatic refresh timer | 10 |
| Total | 57 |

Integration tests run on GitHub-hosted runners and use temporary
containers. The workflow cleans up the test environment after
execution.

Production deployment remains a separate operation.

## 12. Deployment environment

The reference deployment runs on an Ubuntu Server virtual machine
hosted by Proxmox VE on a Dell OptiPlex 7060 Micro.

| Component | Configuration |
|---|---|
| Physical host | Dell OptiPlex 7060 Micro |
| Hypervisor | Proxmox VE |
| Guest operating system | Ubuntu Server 26.04 LTS |
| Architecture | x86_64 |
| Container engine | Docker Engine |
| Service management | Docker Compose |
| Remote administration | SSH |
| Dashboard access | SSH local port forwarding |

The application can also run on another compatible Docker host.

## 13. Design decisions

| Decision | Rationale |
|---|---|
| Separate frontend and backend images | Independent build and runtime environments |
| Multi-stage Docker builds | Keep build tooling outside runtime images |
| Relative API URLs | Keep frontend requests independent of host addresses |
| Nginx reverse proxy | Provide one browser-facing HTTP origin |
| Private backend port | Avoid direct host publication of the API |
| Runtime response validation | Detect malformed API responses |
| Periodic polling | Keep the status refresh mechanism simple |
| Stateless application | Avoid database and volume dependencies |
| GitHub Actions | Validate changes before integration |

## 14. Scope and limitations

The dashboard reports the status of its own backend process.

- Uptime resets when the backend process restarts.
- The hostname identifies the runtime environment.
- Health checks provide point-in-time availability information.
- Historical metrics are not stored.
- The application does not implement a user authentication system.
- The current deployment runs a single instance of each service.
- Continuous deployment is outside the current CI workflow.

## 15. Related project files

- [Docker Compose configuration](../compose.yaml)
- [Backend Dockerfile](../backend/Dockerfile)
- [Frontend Dockerfile](../frontend/Dockerfile)
- [Nginx configuration](../frontend/nginx.conf)
- [GitHub Actions workflow](../.github/workflows/ci.yml)
- [Backend application](../backend/src/app.ts)
- [Dashboard component](../frontend/src/components/Dashboard.tsx)
- [Desktop screenshot](screenshots/dashboard-desktop.png)
- [Tablet screenshot](screenshots/dashboard-tablet.png)
- [Mobile screenshot](screenshots/dashboard-mobile.png)
