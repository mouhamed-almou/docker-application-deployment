import { createApp } from "./app.js";

const host: string = process.env.HOST || "127.0.0.1";
const rawPort: string = process.env.PORT ?? "3000";

if (!/^\d+$/.test(rawPort) || Number(rawPort) > 65535) {
  console.error("Invalid PORT: expected an integer between 0 and 65535.");
  process.exit(1);
}

const port: number = Number(rawPort);
const app = createApp();

export const server = app.listen(port, host);

server.on("listening", () => {
  const address = server.address();

  if (address && typeof address !== "string") {
    console.log(
      `Server listening on http://${address.address}:${address.port}`
    );
  }
});

server.on("error", (error: NodeJS.ErrnoException) => {
  console.error(`HTTP server error: ${error.code || "UNKNOWN"}`);
  process.exitCode = 1;
});

let shuttingDown = false;

function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.log(`${signal} received. Shutting down HTTP server.`);

  const timeout = setTimeout(() => {
    console.error("Shutdown timeout exceeded.");
    process.exit(1);
  }, 8000);

  timeout.unref();

  server.close((error) => {
    clearTimeout(timeout);

    if (error) {
      console.error("HTTP server shutdown failed.");
      process.exitCode = 1;
      return;
    }

    console.log("HTTP server closed.");
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
