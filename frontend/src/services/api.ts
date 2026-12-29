import type {
  ApiErrorKind,
  ApplicationInfo,
  ErrorResponse,
  HealthResponse,
  RuntimeStatus,
} from "../types/api";

const REQUEST_TIMEOUT_MS = 5000;

type Validator<T> = (value: unknown) => value is T;

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;

  constructor(
    kind: ApiErrorKind,
    message: string,
    status?: number
  ) {
    super(message);

    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isHealthResponse(
  value: unknown
): value is HealthResponse {
  return isRecord(value) && value.status === "healthy";
}

function isApplicationInfo(
  value: unknown
): value is ApplicationInfo {
  return (
    isRecord(value) &&
    typeof value.name === "string" &&
    typeof value.version === "string" &&
    typeof value.environment === "string" &&
    typeof value.nodeVersion === "string"
  );
}

function isRuntimeStatus(
  value: unknown
): value is RuntimeStatus {
  return (
    isRecord(value) &&
    typeof value.hostname === "string" &&
    typeof value.uptime === "number" &&
    Number.isSafeInteger(value.uptime) &&
    value.uptime >= 0 &&
    typeof value.timestamp === "string" &&
    Number.isFinite(Date.parse(value.timestamp))
  );
}

function isErrorResponse(
  value: unknown
): value is ErrorResponse {
  return (
    isRecord(value) &&
    typeof value.error === "string" &&
    typeof value.status === "number" &&
    Number.isInteger(value.status) &&
    value.status >= 400 &&
    value.status <= 599
  );
}

async function requestJson<T>(
  path: string,
  validate: Validator<T>,
  signal?: AbortSignal
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;

  function cancelRequest(): void {
    controller.abort();
  }

  if (signal?.aborted) {
    throw new ApiError("cancelled", "Request cancelled.");
  }

  signal?.addEventListener("abort", cancelRequest, {
    once: true,
  });

  const timeout = setTimeout(() => {
    if (!controller.signal.aborted) {
      timedOut = true;
      controller.abort();
    }
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(path, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    const text = await response.text();
    let data: unknown;

    try {
      data = JSON.parse(text);
    } catch {
      if (!response.ok) {
        throw new ApiError(
          "http",
          `HTTP error ${response.status}.`,
          response.status
        );
      }

      throw new ApiError(
        "invalid-response",
        "The server returned invalid JSON."
      );
    }

    if (!response.ok) {
      const message =
        isErrorResponse(data) && data.status === response.status
          ? data.error
          : `HTTP error ${response.status}.`;

      throw new ApiError("http", message, response.status);
    }

    if (!validate(data)) {
      throw new ApiError(
        "invalid-response",
        "Unexpected API response structure."
      );
    }

    return data;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (timedOut) {
      throw new ApiError(
        "timeout",
        "The server did not respond in time."
      );
    }

    if (controller.signal.aborted) {
      throw new ApiError(
        "cancelled",
        "Request cancelled."
      );
    }

    throw new ApiError(
      "network",
      "Unable to connect to the server."
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancelRequest);
  }
}

export function getHealth(
  signal?: AbortSignal
): Promise<HealthResponse> {
  return requestJson("/health", isHealthResponse, signal);
}

export function getApplicationInfo(
  signal?: AbortSignal
): Promise<ApplicationInfo> {
  return requestJson("/api/info", isApplicationInfo, signal);
}

export function getRuntimeStatus(
  signal?: AbortSignal
): Promise<RuntimeStatus> {
  return requestJson("/api/status", isRuntimeStatus, signal);
}
