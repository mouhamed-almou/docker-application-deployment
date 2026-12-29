export interface HealthResponse {
  status: "healthy";
}

export interface ApplicationInfo {
  name: string;
  version: string;
  environment: string;
  nodeVersion: string;
}

export interface RuntimeStatus {
  hostname: string;
  uptime: number;
  timestamp: string;
}

export interface ErrorResponse {
  error: string;
  status: number;
}

export type ApiErrorKind =
  | "http"
  | "network"
  | "timeout"
  | "invalid-response"
  | "cancelled";
