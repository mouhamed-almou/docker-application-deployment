import assert from "node:assert/strict";
import test from "node:test";

import {
  AUTO_REFRESH_INTERVAL_MS,
  startAutoRefresh,
} from "../src/services/autoRefresh.ts";

test("refresh interval is 30 seconds", () => {
  assert.equal(AUTO_REFRESH_INTERVAL_MS, 30_000);
});

test("starting the timer returns a cleanup function", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const stop = startAutoRefresh(() => {});

  assert.equal(typeof stop, "function");

  stop();
});

test("timer does not immediately execute refresh", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  assert.equal(refresh.mock.callCount(), 0);

  stop();
});

test("refresh does not run before 30 seconds", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  t.mock.timers.tick(29_999);

  assert.equal(refresh.mock.callCount(), 0);

  stop();
});

test("first refresh runs after 30 seconds", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  t.mock.timers.tick(30_000);

  assert.equal(refresh.mock.callCount(), 1);

  stop();
});

test("refresh repeats every 30 seconds", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  for (let cycle = 1; cycle <= 5; cycle++) {
    t.mock.timers.tick(30_000);

    assert.equal(refresh.mock.callCount(), cycle);
  }

  stop();
});

test("cleanup stops future refresh calls", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  t.mock.timers.tick(30_000);

  assert.equal(refresh.mock.callCount(), 1);

  stop();

  t.mock.timers.tick(120_000);

  assert.equal(refresh.mock.callCount(), 1);
});

test("cleanup before first refresh prevents execution", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  stop();

  t.mock.timers.tick(60_000);

  assert.equal(refresh.mock.callCount(), 0);
});

test("cleanup can be called multiple times", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const refresh = t.mock.fn();
  const stop = startAutoRefresh(refresh);

  stop();
  stop();

  t.mock.timers.tick(30_000);

  assert.equal(refresh.mock.callCount(), 0);
});

test("independent timers can be stopped separately", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });

  const first = t.mock.fn();
  const second = t.mock.fn();

  const stopFirst = startAutoRefresh(first);
  const stopSecond = startAutoRefresh(second);

  t.mock.timers.tick(30_000);

  stopFirst();

  t.mock.timers.tick(30_000);

  assert.equal(first.mock.callCount(), 1);
  assert.equal(second.mock.callCount(), 2);

  stopSecond();
});
