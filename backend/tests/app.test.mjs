import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import os from "node:os";

import { createApp } from "../dist/app.js";

const metadata = JSON.parse(
  readFileSync(
    new URL("../package.json", import.meta.url),
    "utf8"
  )
);

const originalEnvironment = process.env.NODE_ENV;

let server;
let baseUrl;

before(async () => {
  process.env.NODE_ENV = "test";

  const app = createApp();

  server = app.listen(0, "127.0.0.1");

  await once(server, "listening");

  const address = server.address();

  assert.ok(address);
  assert.notEqual(typeof address, "string");

  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (originalEnvironment === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalEnvironment;
  }

  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
});

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    signal: AbortSignal.timeout(5000),
  });

  const data = await response.json();

  return {
    response,
    data,
  };
}

// Health endpoint

test("GET /health returns HTTP 200", async () => {
  const { response } = await request("/health");

  assert.equal(response.status, 200);
});

test("GET /health returns healthy status", async () => {
  const { data } = await request("/health");

  assert.equal(data.status, "healthy");
});

test("GET /health respects the response contract", async () => {
  const { data } = await request("/health");

  assert.deepEqual(data, {
    status: "healthy",
  });
});

// Application information

test("GET /api/info returns HTTP 200", async () => {
  const { response } = await request("/api/info");

  assert.equal(response.status, 200);
});

test("Application name matches package metadata", async () => {
  const { data } = await request("/api/info");

  assert.equal(data.name, metadata.name);
});

test("Application version matches package metadata", async () => {
  const { data } = await request("/api/info");

  assert.equal(data.version, metadata.version);
});

test("Node.js version matches the runtime", async () => {
  const { data } = await request("/api/info");

  assert.equal(data.nodeVersion, process.version);
});

test("Application reports the test environment", async () => {
  const { data } = await request("/api/info");

  assert.equal(data.environment, "test");
});

test("Application information respects its contract", async () => {
  const { data } = await request("/api/info");

  assert.deepEqual(
    Object.keys(data).sort(),
    ["environment", "name", "nodeVersion", "version"]
  );
});

// Runtime information

test("GET /api/status returns HTTP 200", async () => {
  const { response } = await request("/api/status");

  assert.equal(response.status, 200);
});

test("Runtime hostname matches the operating system", async () => {
  const { data } = await request("/api/status");

  assert.equal(data.hostname, os.hostname());
});

test("Runtime uptime is a safe integer", async () => {
  const { data } = await request("/api/status");

  assert.ok(Number.isSafeInteger(data.uptime));
});

test("Runtime uptime is non-negative", async () => {
  const { data } = await request("/api/status");

  assert.ok(data.uptime >= 0);
});

test("Runtime timestamp is a valid ISO date", async () => {
  const { data } = await request("/api/status");

  const date = new Date(data.timestamp);

  assert.ok(Number.isFinite(date.getTime()));
  assert.equal(date.toISOString(), data.timestamp);
});

test("Runtime status respects its response contract", async () => {
  const { data } = await request("/api/status");

  assert.deepEqual(
    Object.keys(data).sort(),
    ["hostname", "timestamp", "uptime"]
  );
});

// HTTP error handling

test("Unknown routes return HTTP 404", async () => {
  const { response } = await request("/missing");

  assert.equal(response.status, 404);
});

test("Unknown API routes return a JSON error", async () => {
  const { data } = await request("/api/missing");

  assert.deepEqual(data, {
    error: "Not Found",
    status: 404,
  });
});

test("Unsupported POST requests return HTTP 404", async () => {
  const { response } = await request("/health", {
    method: "POST",
  });

  assert.equal(response.status, 404);
});

test("Unknown routes do not expose stack traces", async () => {
  const { data } = await request("/api/unknown");

  assert.equal("stack" in data, false);
  assert.equal("trace" in data, false);
});

// HTTP headers

test("API responses use JSON content type", async () => {
  for (const path of [
    "/health",
    "/api/info",
    "/api/status",
    "/api/missing",
  ]) {
    const { response } = await request(path);

    assert.match(
      response.headers.get("content-type") ?? "",
      /^application\/json\b/i
    );
  }
});

test("Express identification header is disabled", async () => {
  for (const path of [
    "/health",
    "/api/info",
    "/api/status",
    "/missing",
  ]) {
    const { response } = await request(path);

    assert.equal(
      response.headers.has("x-powered-by"),
      false
    );
  }
});

test("Runtime status disables HTTP caching", async () => {
  const { response } = await request("/api/status");

  assert.equal(
    response.headers.get("cache-control"),
    "no-store"
  );
});

// Environment configuration

test("Production environment is reported correctly", async () => {
  const previous = process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = "production";

    const { data } = await request("/api/info");

    assert.equal(data.environment, "production");
  } finally {
    process.env.NODE_ENV = previous;
  }
});

test("Missing environment defaults to development", async () => {
  const previous = process.env.NODE_ENV;

  try {
    delete process.env.NODE_ENV;

    const { data } = await request("/api/info");

    assert.equal(data.environment, "development");
  } finally {
    process.env.NODE_ENV = previous;
  }
});
