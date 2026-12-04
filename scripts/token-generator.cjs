const { rawlist } = require("@inquirer/prompts");
const { chromium } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

const envPath = path.resolve(__dirname, "..", ".env");
let envText = fs.readFileSync(envPath, "utf-8");

const TOKENX_BASE_URL = "https://tokenx-token-generator.intern.dev.nav.no/api/public/obo";
const TOKENX_IDPORTEN_URL = "https://tokenx-token-generator.intern.dev.nav.no/api/obo";

const ISSUER = {
  tokenX: "tokenX",
  tokenXIdPorten: "tokenXIdPorten",
};

const TOKEN_LIST = [
  {
    env: "DP_SOKNAD_ORKESTRATOR_TOKEN",
    aud: "dev-gcp:teamdagpenger:dp-soknad-orkestrator",
    issuer: ISSUER.tokenXIdPorten,
  },
  {
    env: "DP_MELLOMLAGRING_TOKEN",
    aud: "dev-gcp:teamdagpenger:dp-mellomlagring",
    issuer: ISSUER.tokenX,
  },
  {
    env: "ARBEIDSSOKERREGISTERET_TOKEN",
    aud: "dev-gcp:paw:paw-arbeidssoekerregisteret-api-oppslag-v2",
    issuer: ISSUER.tokenX,
  },
];

const IDENT_LIST = [
  { name: "arbe: 27527939998", value: "27527939998" },
  { name: "Top Sure: 21857998666", value: "21857998666" },
  { name: "Hes Påske: 17477146473", value: "17477146473" },
  { name: "Komplett Sol: 07447534341", value: "07447534341" },
  { name: "Dynamisk Røyskatt: 07430195322", value: "07430195322" },
  {
    name: "Ängslig Innestemme (folkeregistrert i Sverige, 67+): 11439813689",
    value: "11439813689",
  },
  {
    name: "Idiotsikker Distingvert Porto (uten folkeregistrert adresse): 30848997419",
    value: "30848997419",
  },
  { name: "Veik Bly: 19897299162", value: "19897299162" },
];

init();

async function init() {
  try {
    const ident = await rawlist({
      message: "👤 Velg ident:",
      choices: IDENT_LIST,
    });

    for (const { env, aud, issuer } of TOKEN_LIST) {
      const token =
        issuer === ISSUER.tokenXIdPorten
          ? await getIdPortenToken(ident, aud)
          : await getToken(ident, aud);

      if (!token) {
        throw new Error(`Token ble ikke funnet for ${env}`);
      }

      setEnvValue(env, token);
    }
  } catch (err) {
    console.error("❌ Feil:", err.message);
    process.exitCode = 1;
  }
}

async function getToken(ident, aud) {
  const formData = new URLSearchParams({ pid: ident, aud });

  try {
    const response = await fetch(TOKENX_BASE_URL, {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    return response.text();
  } catch (err) {
    console.error("❌ Feil ved henting av token fra TokenX:", err.message);
    return null;
  }
}

// Token basert på ekte ID-porten-innlogging krever nettleserflyten via TestID.
// Playwright automatiserer innloggingen og henter tokenet; headless-endepunktet bruker ikke ID-porten.
// https://docs.nais.io/auth/tokenx/how-to/generate/#generate-a-token-interactively
async function getIdPortenToken(ident, aud) {
  const url = new URL(TOKENX_IDPORTEN_URL);
  url.searchParams.set("aud", aud);

  // Sett headless til false for å vise nettleseren ved feilsøking.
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

function setEnvValue(key, value) {
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (envText.match(regex)) {
    envText = envText.replace(regex, `${key}=${value}`);
  } else {
    envText += `\n${key}=${value}`;
  }

  fs.writeFileSync(envPath, envText, "utf-8");

  console.info(`✅ ${key}`);
}
