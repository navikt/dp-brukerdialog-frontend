import type { SetupServer } from "msw/node";
import { setupServer } from "msw/node";
import { handlers } from "./handlers";

export const server = setupServer(...handlers);
export const setup = () => setupServer(...handlers) as SetupServer;

export async function startMockServer() {
  const server = setupServer(...handlers);
  server.listen({ onUnhandledFrame: "bypass" });

  process.once("SIGINT", () => server.close());
  process.once("SIGTERM", () => server.close());
  console.info("🔶 Mock server running");
}
