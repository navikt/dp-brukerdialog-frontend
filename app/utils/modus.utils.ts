import { getEnv } from "~/utils/env.utils";

// Appen deployes i to varianter fra samme kodebase:
// - innbygger (standard): dp-brukerdialog-frontend, ID-porten + TokenX
// - saksbehandler: dp-brukerdialog-saksbehandler, Entra ID (Azure) + OBO, settes med APP_MODUS=saksbehandler
//
// Fungerer både på server (process.env) og klient (window.env, eksponert fra root-loaderen).
// All sjekk av modus skal gå via denne filen.

export type AppModus = "innbygger" | "saksbehandler";

export function hentAppModus(): AppModus {
  return getEnv("APP_MODUS") === "saksbehandler" ? "saksbehandler" : "innbygger";
}

export function erSaksbehandlermodus(): boolean {
  return hentAppModus() === "saksbehandler";
}
