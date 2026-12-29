const { rawlist } = require("@inquirer/prompts");
const { chromium } = require("@playwright/test");
const { setEnvValues } = require("./token-env.cjs");

const TOKENX_BASE_URL = "https://tokenx-token-generator.intern.dev.nav.no/api/public/obo";
const TOKENX_IDPORTEN_URL = "https://tokenx-token-generator.intern.dev.nav.no/api/obo";

const TOKEN_LIST = [
  {
    env: "DP_SOKNAD_ORKESTRATOR_TOKEN",
    aud: "dev-gcp:teamdagpenger:dp-soknad-orkestrator",
    idPorten: true,
  },
  {
    env: "DP_MELLOMLAGRING_TOKEN",
    aud: "dev-gcp:teamdagpenger:dp-mellomlagring",
    idPorten: false,
  },
  {
    env: "ARBEIDSSOKERREGISTERET_TOKEN",
    aud: "dev-gcp:paw:paw-arbeidssoekerregisteret-api-oppslag-v2",
    idPorten: false,
  },
];

const TESTBRUKER_LIST = [
  {
    name: "Rektangulær Servitrise",
    description: "47 år, arbeidsforhold",
    value: "27527939998",
  },
  { name: "Top Sure", description: "47 år, kvinne, gift, barn", value: "21857998666" },
  { name: "Hes Påske", description: "47 år, kvinne, ugift, uten barn", value: "17477146473" },
  { name: "Komplett Sol", description: "51 år, mann, ugift", value: "07447534341" },
  { name: "Dynamisk Røyskatt", value: "07430195322" },
  {
    name: "Ängslig Innestemme",
    description: "folkeregistrert i Sverige, 67+",
    value: "11439813689",
  },
  {
    name: "Idiotsikker Distingvert Porto",
    description: "uten folkeregistrert adresse",
    value: "30848997419",
  },
  { name: "Veik Bly", value: "19897299162" },
];

init();

async function init() {
  try {
    const testbruker = await rawlist({
      message: "👤 Velg testbruker:",
      choices: TESTBRUKER_LIST,
    });

    const tokens = {};
    for (const { env, aud, idPorten } of TOKEN_LIST) {
      const fetchToken = idPorten ? getIdPortenToken : getToken;
      const token = await fetchToken(testbruker, aud);
      if (!token) {
        throw new Error(`Token ble ikke funnet for ${env}.`);
      }
      tokens[env] = token;
    }

    setEnvValues({ ...tokens, APP_MODUS: "" });
    for (const { env } of TOKEN_LIST) {
      console.info(`✅ ${env}`);
    }
  } catch (err) {
    console.error("❌ Feil:", err.message);
    process.exitCode = 1;
  }
}

async function getToken(ident, aud) {
  const formData = new URLSearchParams({ pid: ident, aud });
  const response = await fetch(TOKENX_BASE_URL, { method: "POST", body: formData });
  if (!response.ok) {
    throw new Error(`TokenX svarte med HTTP ${response.status}.`);
  }
  return response.text();
}

// Token basert på ekte ID-porten-innlogging krever nettleserflyten via TestID.
// Playwright automatiserer innloggingen og henter tokenet; headless-endepunktet bruker ikke ID-porten.
// https://docs.nais.io/auth/tokenx/how-to/generate/#generate-a-token-interactively
async function getIdPortenToken(ident, aud) {
  const url = new URL(TOKENX_IDPORTEN_URL);
  url.searchParams.set("aud", aud);

  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();
    const [response] = await Promise.all([
      page.waitForResponse(
        (response) => {
          const responseUrl = new URL(response.url());
          return (
            responseUrl.origin === url.origin &&
            responseUrl.pathname === url.pathname &&
            responseUrl.searchParams.get("aud") === aud &&
            response.status() === 200
          );
        },
        { timeout: 120_000 }
      ),
      (async () => {
        await page.goto(url.href, { timeout: 120_000 });
        await page.locator("#testid2 a").click();
        await page.locator("#pid").fill(ident);
        await page.locator("#submit").click();
      })(),
    ]);
    const json = await response.json();

    if (typeof json?.access_token !== "string" || !json.access_token.trim()) {
      throw new Error("Fant ikke access_token i svaret fra ID-porten-generatoren.");
    }

    return json.access_token;
  } finally {
    await browser.close();
  }
}

