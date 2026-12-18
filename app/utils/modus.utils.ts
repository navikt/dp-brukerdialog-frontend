import { getEnv } from "~/utils/env.utils";

// Appen deployes i to varianter fra samme kodebase:
// - innbygger (standard): dp-brukerdialog-frontend, ID-porten + TokenX
// - saksbehandler: dp-brukerdialog-saksbehandler, Entra ID (Azure) + OBO, settes med APP_MODUS=saksbehandler
//
// Fungerer både på server (process.env) og klient (window.env, eksponert fra root-loaderen).
// All sjekk av modus skal gå via denne filen. Alt annet enn nøyaktig "saksbehandler" gir innbyggermodus.

export function erSaksbehandlermodus(): boolean {
  return getEnv("APP_MODUS") === "saksbehandler";
}
