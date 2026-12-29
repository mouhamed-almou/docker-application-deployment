import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  ApplicationInfo,
  HealthResponse,
  RuntimeStatus,
} from "../types/api";

import {
  ApiError,
  getApplicationInfo,
  getHealth,
  getRuntimeStatus,
} from "../services/api";

import {
  AUTO_REFRESH_INTERVAL_MS,
  startAutoRefresh,
} from "../services/autoRefresh";

import ApplicationCard from "./ApplicationCard";
import ErrorMessage from "./ErrorMessage";
import HealthCard from "./HealthCard";
import LoadingState from "./LoadingState";
import RuntimeCard from "./RuntimeCard";

interface DashboardData {
  readonly health: HealthResponse;
  readonly info: ApplicationInfo;
  readonly runtime: RuntimeStatus;
}

function getErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "An unexpected error occurred.";
  }

  switch (error.kind) {
    case "timeout":
      return "The server took too long to respond.";

    case "network":
      return "Unable to connect to the backend.";

    case "http":
      return `The server returned HTTP ${error.status ?? "error"}.`;

    case "invalid-response":
      return "The server returned unexpected data.";

    case "cancelled":
      return "The request was cancelled.";
  }
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeRequest = useRef<AbortController | null>(null);

  const refresh = useCallback(async (): Promise<void> => {
    if (activeRequest.current !== null) {
      return;
    }

    const controller = new AbortController();
    activeRequest.current = controller;

    setLoading(true);

    try {
      const [health, info, runtime] = await Promise.all([
        getHealth(controller.signal),
        getApplicationInfo(controller.signal),
        getRuntimeStatus(controller.signal),
      ]);

      if (activeRequest.current !== controller) {
        return;
      }

      setData({
        health,
        info,
        runtime,
      });

      setError(null);
    } catch (requestError: unknown) {
      if (activeRequest.current !== controller) {
        return;
      }

      controller.abort();
      setError(getErrorMessage(requestError));
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refresh();

    const stopAutoRefresh = startAutoRefresh(() => {
      void refresh();
    });

    return () => {
      stopAutoRefresh();

      const controller = activeRequest.current;

      activeRequest.current = null;
      controller?.abort();
    };
  }, [refresh]);

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div className="dashboard-heading">
          <p className="dashboard-eyebrow">
            Infrastructure monitoring
          </p>

          <h1>Deployment Status Dashboard</h1>

          <p className="dashboard-description">
            Application health, environment and runtime
            information.
          </p>
        </div>

        <button
          type="button"
          className="button refresh-button"
          onClick={() => void refresh()}
          disabled={loading}
        >
          {loading && data !== null
            ? "Refreshing..."
            : "Refresh"}
        </button>
      </header>

      {loading && data === null && error === null && (
        <LoadingState />
      )}

      {error !== null && (
        <ErrorMessage
          message={error}
          onRetry={() => void refresh()}
          isRetrying={loading}
        />
      )}

      {data !== null && (
        <>
          {error !== null && (
            <p className="stale-warning" role="status">
              Showing the last successful response.
              These values may be outdated.
            </p>
          )}

          <div
            className="dashboard-grid"
            aria-busy={loading}
          >
            <HealthCard health={data.health} />

            <ApplicationCard info={data.info} />

            <RuntimeCard runtime={data.runtime} />
          </div>
        </>
      )}

      <footer className="dashboard-footer">
        <p>Deployment Status Dashboard</p>

        <p className="refresh-information">
          Auto-refresh every {AUTO_REFRESH_INTERVAL_MS / 1000} seconds.
        </p>

        <p>Server timestamps are displayed in UTC.</p>
      </footer>
    </main>
  );
}
