# Docker Application Deployment

[![CI](https://github.com/mouhamed-almou/docker-application-deployment/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mouhamed-almou/docker-application-deployment/actions/workflows/ci.yml)

A Docker deployment project for a Node.js application using Docker
Compose, Nginx, container health checks, and automated deployment
verification.

## Project status

**In development — Repository initialization**

The application and deployment configuration are under development.
Installation instructions and verification results will be added as
each component is implemented and tested.

## Overview

This project demonstrates how to package, configure, deploy, and
validate a containerized web application in a Linux environment.

The demonstration application, **Deployment Status Dashboard**, will
provide runtime information through a web interface and REST API.

The primary focus is reproducible deployment, container isolation,
service connectivity, and operational verification.

## Planned architecture

```mermaid
flowchart TD
    A["Browser / curl"]
    B["127.0.0.1:8080"]

    subgraph D["Docker Compose"]
        C["Nginx Reverse Proxy"]
        E["Private Docker Network"]
        F["Node.js Application"]
        G["Health Check"]
    end

    A -->|HTTP| B
    B --> C
    C --> E
    E --> F
    G -->|GET /health| F
```

Nginx will act as the public entry point on the local host.
The application will be reachable through the dedicated Docker
network without publishing its backend port directly to the host.

## Planned features

- Node.js and Express application
- Deployment status dashboard
- REST API and health endpoint
- Docker image with a non-root application user
- Docker Compose service management
- Dedicated Docker network
- Nginx reverse proxy
- Environment-based configuration
- Container health checks
- Automated deployment verification
- Controlled failure and recovery testing
- Continuous integration with GitHub Actions

## Planned technology stack

| Technology | Purpose |
| --- | --- |
| Linux | Development and deployment environment |
| Node.js 24 | Application runtime |
| Express | HTTP server and REST API |
| Docker | Application containerization |
| Docker Compose | Multi-container deployment |
| Nginx | Reverse proxy |
| Bash | Deployment verification |
| curl | HTTP integration testing |
| GitHub Actions | Continuous integration |

## Planned API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/` | Deployment status dashboard |
| GET | `/health` | Application health |
| GET | `/api/info` | Application version and runtime |
| GET | `/api/status` | Container hostname and application uptime |

## Project organization

| Directory | Responsibility |
| --- | --- |
| `app/` | Application source and Docker build context |
| `nginx/` | Reverse proxy configuration |
| `scripts/` | Deployment automation and verification |
| `docs/` | Technical documentation |
| `.github/workflows/` | Continuous integration workflows |

Directories will appear in the repository as their contents are
implemented.

## Deployment principles

- Publish the reverse proxy on the loopback interface by default.
- Keep the application port internal to the Docker network.
- Run the application as a non-root user.
- Keep secrets out of Git and Docker images.
- Use project-specific Docker resources.
- Verify service health after deployment.

## Development roadmap

- [x] Repository initialization
- [ ] Node.js application and automated tests
- [ ] Docker image and containerization
- [ ] Docker Compose, networking, and Nginx
- [ ] Health checks, deployment validation, and CI
- [ ] Technical documentation and release v1.0.0

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the project history.

## Author

**Mouhamed Almou Inguidazane**

GitHub:   [mouhamed-almou](https://github.com/mouhamed-almou)
LinkedIn: [LinkedIn](https://www.linkedin.com/in/almou-inguidazane-mouhamed)
## License

This project is distributed under the [MIT License](LICENSE).
