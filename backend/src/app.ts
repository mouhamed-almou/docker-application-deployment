import express from "express";
import type {
  ErrorRequestHandler,
  Express,
} from "express";
import os from "node:os";
import { readFileSync } from "node:fs";

interface PackageInfo {
  name: string;
  version: string;
}

interface HealthResponse {
  status: "healthy";
}

interface ApplicationInfo {
  name: string;
  version: string;
  environment: string;
  nodeVersion: string;
}

interface RuntimeStatus {
  hostname: string;
  uptime: number;
  timestamp: string;
}

interface ErrorResponse {
  error: string;
  status: number;
}

function readPackageInfo(): PackageInfo {
  const packageUrl = new URL("../package.json", import.meta.url);

  const metadata: unknown = JSON.parse(
    readFileSync(packageUrl, "utf8")
  );

  if (
    typeof metadata !== "object" ||
    metadata === null ||
    !("name" in metadata) ||
    !("version" in metadata) ||
    typeof metadata.name !== "string" ||
    typeof metadata.version !== "string"
  ) {
    throw new Error("Invalid application package metadata.");
  }

  return {
    name: metadata.name,
    version: metadata.version,
  };
}

const packageInfo = readPackageInfo();

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");

  app.get("/health", (_request, response) => {
    const health: HealthResponse = {
      status: "healthy",
    };

    response.json(health);
  });

  app.get("/api/info", (_request, response) => {
    const info: ApplicationInfo = {
      name: packageInfo.name,
      version: packageInfo.version,
      environment: process.env.NODE_ENV || "development",
      nodeVersion: process.version,
    };

    response.json(info);
  });

  app.get("/api/status", (_request, response) => {
    const status: RuntimeStatus = {
      hostname: os.hostname(),
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    response.set("Cache-Control", "no-store");
    response.json(status);
  });

  app.use((_request, response) => {
    const body: ErrorResponse = {
      error: "Not Found",
      status: 404,
    };

    response.status(404).json(body);
  });

  const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next
  ): void => {
    if (response.headersSent) {
      next(error);
      return;
    }

    let status = 500;

    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number" &&
      Number.isInteger(error.status) &&
      error.status >= 400 &&
      error.status < 500
    ) {
      status = error.status;
    }

    if (status === 500) {
      console.error("Internal server error");
    }

    const body: ErrorResponse = {
      error: status === 500 ? "Internal Server Error" : "Request Error",
      status,
    };

    response.status(status).json(body);
  };

  app.use(errorHandler);

  return app;
}
