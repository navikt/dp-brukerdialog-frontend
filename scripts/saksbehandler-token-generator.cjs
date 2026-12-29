const { chromium } = require("@playwright/test");
const path = require("node:path");
const os = require("node:os");
const { setEnvValues } = require("./token-env.cjs");

const AZURE_TOKEN_URL =
  "https://azure-token-generator.intern.dev.nav.no/api/obo?aud=dev-gcp.teamdagpenger.dp-soknad-orkestrator";

const PROFILE_DIR = path.join(os.homedir(), ".dp-soknad-orkestrator-token-profile");

async function getSaksbehandlerToken() {
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
  });

  try {
    const page = await context.newPage();
    const [response] = await Promise.all([
      page.waitForResponse((res) => res.url() === AZURE_TOKEN_URL && res.status() === 200, {
        timeout: 120_000,
      }),
      page.goto(AZURE_TOKEN_URL),
    ]);
    const json = await response.json();
    if (typeof json?.access_token !== "string" || !json.access_token.trim()) {
      throw new Error("Fant ikke access_token i svaret fra Entra ID-generatoren.");
    }
    return json.access_token;
  } finally {
    await context.close();
  }
}

async function init() {
  try {
    const token = await getSaksbehandlerToken();
    setEnvValues({ DP_SOKNAD_ORKESTRATOR_TOKEN: token, APP_MODUS: "saksbehandler" });
    console.info("✅ DP_SOKNAD_ORKESTRATOR_TOKEN");
  } catch (err) {
    console.error("❌ Feil:", err.message);
    process.exitCode = 1;
  }
}

init();
