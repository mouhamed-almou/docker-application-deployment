import test from "node:test";
import assert from "node:assert/strict";

import {
  ApiError,
  getHealth,
  getApplicationInfo,
  getRuntimeStatus,
} from "../src/services/api.ts";

const applicationInfo = {
  name: "deployment-status-dashboard",
  version: "0.1.0",
  environment: "production",
  nodeVersion: "v24.24.0",
};

const runtimeStatus = {
  hostname: "dashboard-container",
  uptime: 120,
  timestamp: "2026-12-29T12:00:00.000Z",
};

function mockJson(t, data, status = 200) {
  return t.mock.method(
    globalThis,
    "fetch",
    async () => Response.json(data, { status })
  );
}

function expectApiError(kind, status) {
  return (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.kind, kind);
    assert.equal(error.status, status);
    assert.equal(error.name, "ApiError");

    return true;
  };
}

function mockPendingRequest(t) {
  t.mock.method(
    globalThis,
    "fetch",
    async (_, options) =>
      new Promise((resolve, reject) => {
        options.signal.addEventListener(
          "abort",
          () => reject(options.signal.reason),
          { once: true }
        );
      })
  );
}

// Successful API responses

test("Health endpoint returns valid data", async (t) => {
  mockJson(t, { status: "healthy" });

  assert.deepEqual(await getHealth(), {
    status: "healthy",
  });
});

test("Application information returns valid data", async (t) => {
  mockJson(t, applicationInfo);

  assert.deepEqual(
    await getApplicationInfo(),
    applicationInfo
  );
});

test("Runtime endpoint returns valid data", async (t) => {
  mockJson(t, runtimeStatus);

  assert.deepEqual(
    await getRuntimeStatus(),
    runtimeStatus
  );
});

// Runtime response validation

test("Reject invalid health status", async (t) => {
  mockJson(t, { status: "unknown" });

  await assert.rejects(
    getHealth(),
    expectApiError("invalid-response")
  );
});

test("Reject missing application fields", async (t) => {
  mockJson(t, { name: "dashboard" });

  await assert.rejects(
    getApplicationInfo(),
    expectApiError("invalid-response")
  );
});

test("Reject invalid application version type", async (t) => {
  mockJson(t, {
    ...applicationInfo,
    version: 123,
  });

  await assert.rejects(
    getApplicationInfo(),
    expectApiError("invalid-response")
  );
});

test("Reject negative uptime", async (t) => {
  mockJson(t, {
    ...runtimeStatus,
    uptime: -1,
  });

  await assert.rejects(
    getRuntimeStatus(),
    expectApiError("invalid-response")
  );
});

test("Reject fractional uptime", async (t) => {
  mockJson(t, {
    ...runtimeStatus,
    uptime: 12.5,
  });

  await assert.rejects(
    getRuntimeStatus(),
    expectApiError("invalid-response")
  );
});

test("Reject invalid timestamp", async (t) => {
  mockJson(t, {
    ...runtimeStatus,
    timestamp: "invalid-date",
  });

  await assert.rejects(
    getRuntimeStatus(),
    expectApiError("invalid-response")
  );
});

test("Reject null API response", async (t) => {
  mockJson(t, null);

  await assert.rejects(
    getHealth(),
    expectApiError("invalid-response")
  );
});

test("Reject array API response", async (t) => {
  mockJson(t, []);

  await assert.rejects(
    getHealth(),
    expectApiError("invalid-response")
  );
});

test("Reject malformed JSON", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("{invalid-json")
  );

  await assert.rejects(
    getHealth(),
    expectApiError("invalid-response")
  );
});

// HTTP errors

test("Handle HTTP 400 response", async (t) => {
  mockJson(t, {
    error: "Bad Request",
    status: 400,
  }, 400);

  await assert.rejects(
    getHealth(),
    expectApiError("http", 400)
  );
});

test("Handle HTTP 404 response", async (t) => {
  mockJson(t, {
    error: "Not Found",
    status: 404,
  }, 404);

  await assert.rejects(
    getApplicationInfo(),
    expectApiError("http", 404)
  );
});

test("Handle HTTP 500 response", async (t) => {
  mockJson(t, {
    error: "Internal Server Error",
    status: 500,
  }, 500);

  await assert.rejects(
    getRuntimeStatus(),
    expectApiError("http", 500)
  );
});

test("Handle non-JSON HTTP 502 response", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(
      "Bad Gateway",
      { status: 502 }
    )
  );

  await assert.rejects(
    getHealth(),
    expectApiError("http", 502)
  );
});

// Network failure

test("Handle network connection failure", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => {
      throw new TypeError("Network unavailable");
    }
  );

  await assert.rejects(
    getHealth(),
    expectApiError("network")
  );
});

// Request cancellation

test("Reject pre-cancelled requests", async (t) => {
  const fetchMock = mockJson(t, {
    status: "healthy",
  });

  const controller = new AbortController();

  controller.abort();

  await assert.rejects(
    getHealth(controller.signal),
    expectApiError("cancelled")
  );

  assert.equal(fetchMock.mock.callCount(), 0);
});

test("Cancel an active request", async (t) => {
  mockPendingRequest(t);

  const controller = new AbortController();
  const request = getHealth(controller.signal);

  controller.abort();

  await assert.rejects(
    request,
    expectApiError("cancelled")
  );
});

// Request timeout

test("Abort requests after five seconds", async (t) => {
  t.mock.timers.enable({
    apis: ["setTimeout"],
  });

  mockPendingRequest(t);

  const request = getHealth();

  t.mock.timers.tick(5000);

  await assert.rejects(
    request,
    expectApiError("timeout")
  );
});

// HTTP request configuration

test("Health request uses the expected HTTP options", async (t) => {
  const fetchMock = mockJson(t, {
    status: "healthy",
  });

  await getHealth();

  assert.equal(fetchMock.mock.callCount(), 1);

  const [path, options] =
    fetchMock.mock.calls[0].arguments;

  assert.equal(path, "/health");
  assert.equal(options.method, "GET");
  assert.equal(options.cache, "no-store");
  assert.equal(options.headers.Accept, "application/json");
  assert.ok(options.signal instanceof AbortSignal);
});

test("Application information uses relative API URL", async (t) => {
  const fetchMock = mockJson(t, applicationInfo);

  await getApplicationInfo();

  assert.equal(fetchMock.mock.callCount(), 1);

  const [path] = fetchMock.mock.calls[0].arguments;

  assert.equal(path, "/api/info");
});

test("Runtime status uses relative API URL", async (t) => {
  const fetchMock = mockJson(t, runtimeStatus);

  await getRuntimeStatus();

  assert.equal(fetchMock.mock.callCount(), 1);

  const [path] = fetchMock.mock.calls[0].arguments;

  assert.equal(path, "/api/status");
});
