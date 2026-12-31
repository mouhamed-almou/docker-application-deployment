# REST API Reference

[Back to README](../README.md) · [Architecture](architecture.md)

## 1. Overview

The Express backend provides JSON endpoints for application health,
metadata and runtime information.

The production frontend accesses these endpoints through Nginx
using relative URLs.

Base URL for the reference deployment

```text
http://127.0.0.1:8081
```

## 2. Endpoint summary

| Method | Path | Response | Handler |
|---|---|---|---|
| GET | `/` | HTML | Nginx |
| GET | `/nginx-health` | Plain text | Nginx |
| GET | `/health` | JSON | Express |
| GET | `/api/info` | JSON | Express |
| GET | `/api/status` | JSON | Express |

The application does not implement API authentication. Access
to the reference deployment is restricted at the network level.

## 3. Application health

### GET /health

Checks whether the Express application can respond to requests.

```bash
curl -i http://127.0.0.1:8081/health
```

Successful response — HTTP 200

```json
{
  "status": "healthy"
}
```

| Field | Type | Description |
|---|---|---|
| `status` | string | Application health status |

The endpoint provides an application-level availability check.
It does not measure historical uptime or host resource usage.

## 4. Application information

### GET /api/info

Returns application package metadata and runtime information.

```bash
curl -i http://127.0.0.1:8081/api/info
```

Example response — HTTP 200

```json
{
  "name": "deployment-status-dashboard",
  "version": "1.0.0",
  "environment": "production",
  "nodeVersion": "v24.24.0"
}
```

| Field | Type | Source |
|---|---|---|
| `name` | string | Backend package metadata |
| `version` | string | Backend package version |
| `environment` | string | NODE_ENV |
| `nodeVersion` | string | Node.js runtime |

The application defaults to `development` when NODE_ENV is
missing or empty.

## 5. Runtime status

### GET /api/status

Returns information about the running backend process.

```bash
curl -i http://127.0.0.1:8081/api/status
```

Example response — HTTP 200

```json
{
  "hostname": "example-container",
  "uptime": 3600,
  "timestamp": "2026-12-31T12:00:00.000Z"
}
```

| Field | Type | Description |
|---|---|---|
| `hostname` | string | Runtime hostname |
| `uptime` | integer | Process uptime in seconds |
| `timestamp` | string | ISO 8601 UTC timestamp |

The uptime represents the lifetime of the Node.js process.
Restarting the process resets this value.

The endpoint sets the following response header.

```text
Cache-Control: no-store
```

## 6. Nginx health

### GET /nginx-health

Checks the web server independently of the Express application.

```bash
curl -i http://127.0.0.1:8081/nginx-health
```

Expected response — HTTP 200

```text
healthy
```

A successful response confirms that Nginx is serving the health
endpoint. Use `/health` to verify the backend through the proxy.

## 7. Error responses

Unknown API routes return a structured JSON error.

```bash
curl -i http://127.0.0.1:8081/api/unknown
```

Example response — HTTP 404

```json
{
  "error": "Not Found",
  "status": 404
}
```

An unhandled Express server error returns a generic response.

```json
{
  "error": "Internal Server Error",
  "status": 500
}
```

| HTTP status | Meaning |
|---|---|
| 200 | Successful request |
| 400 | Invalid request |
| 404 | Unknown backend route |
| 500 | Internal application error |
| 502 | Reverse proxy could not obtain a valid upstream response |
| 504 | Upstream response timed out |

Proxy-generated errors may use a different response format
from Express errors.

## 8. Frontend API client

The frontend uses the native Fetch API.

The client implements the following behavior.

- Five-second request timeout
- Request cancellation through AbortController
- HTTP status checks
- JSON parsing
- Runtime response validation
- Handling of malformed responses and network failures

The dashboard requests health, application information and
runtime status concurrently.

## 9. Automated testing

The project contains 24 backend API tests and 23 frontend API
service tests.

These cover successful responses, invalid payloads, HTTP errors,
request cancellation and timeout behavior.

The additional 10 frontend timer tests validate automatic refresh.

## 10. Related source files

- [Express application](../backend/src/app.ts)
- [HTTP server](../backend/src/server.ts)
- [Backend API tests](../backend/tests/app.test.mjs)
- [Frontend API service](../frontend/src/services/api.ts)
- [Frontend API types](../frontend/src/types/api.ts)
- [Frontend API tests](../frontend/tests/api.test.mjs)
