# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-31

### Added

- Initial implementation of the Deployment Status Dashboard.
- Express REST API built with Node.js 24 and TypeScript.
- Application health, metadata and runtime status endpoints.
- Responsive React dashboard styled with Tailwind CSS.
- Automatic refresh every 30 seconds and manual refresh controls.
- Runtime API response validation, request cancellation and timeouts.
- Loading, error, retry and stale-data handling.
- Multi-stage Docker builds for the frontend and backend.
- Docker Compose orchestration with service health checks.
- Nginx reverse proxy and static asset serving.
- Dedicated Docker bridge network.
- Container resource limits and log rotation.
- Graceful backend shutdown handling.
- GitHub Actions continuous integration pipeline.
- 57 automated application tests.
- Docker integration and runtime security checks.
- Desktop, tablet and mobile dashboard screenshots.
- Architecture diagrams and technical documentation.
- Deployment, API, CI, security and troubleshooting guides.
- MIT license and repository configuration.

### Security

- Non-root execution for both application containers.
- Read-only container root filesystems.
- Dropped Linux capabilities.
- No-new-privileges runtime restrictions.
- Loopback-only frontend port publication.
- Backend network isolation without direct host port publication.
- Dependency auditing in continuous integration.
- Read-only repository contents permissions for CI.

[Unreleased]: https://github.com/mouhamed-almou/docker-application-deployment/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/mouhamed-almou/docker-application-deployment/releases/tag/v1.0.0
