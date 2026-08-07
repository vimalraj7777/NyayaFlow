import { createApp } from "./app.js";
import { config } from "./config.js";

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`[nyayaflow] API listening on http://localhost:${config.port} (${config.env}, mock=${config.useMock})`);
});

function shutdown(signal: string) {
  console.log(`[nyayaflow] ${signal} received, shutting down gracefully…`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
