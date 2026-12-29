import { getEnv } from "~/utils/env.utils";

export function erSaksbehandlermodus(): boolean {
  return getEnv("APP_MODUS") === "saksbehandler";
}
