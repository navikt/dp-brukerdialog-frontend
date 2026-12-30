import { readFileSync } from "node:fs";
import path from "node:path";
import { createContext, runInContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(new URL("./token-generator.cjs", import.meta.url), "utf8").replace(
  "init();",
  ""
);
const envSource = readFileSync(new URL("./token-env.cjs", import.meta.url), "utf8");

function setup(payload: unknown = { access_token: "idporten-token" }) {
  const response = {
    url: () =>
      "https://tokenx-token-generator.intern.dev.nav.no/api/obo?aud=dev-gcp:teamdagpenger:dp-soknad-orkestrator",
    status: () => 200,
    json: vi.fn().mockResolvedValue(payload),
  };
  const provider = { click: vi.fn().mockResolvedValue(undefined) };
  const identField = { fill: vi.fn().mockResolvedValue(undefined) };
  const authenticate = { click: vi.fn().mockResolvedValue(undefined) };
  const page = {
    waitForResponse: vi.fn().mockResolvedValue(response),
    goto: vi.fn().mockResolvedValue(undefined),
    locator: vi.fn((selector: string) => {
      if (selector === "#testid2 a") return provider;
      if (selector === "#pid") return identField;
      if (selector === "#submit") return authenticate;
      throw new Error(`Unexpected selector: ${selector}`);
    }),
  };
  const browser = {
    newPage: vi.fn().mockResolvedValue(page),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const launch = vi.fn().mockResolvedValue(browser);
  const writeFileSync = vi.fn();
  const error = vi.fn();
  const process = { exitCode: 0 };
  const fetch = vi.fn().mockResolvedValue({ ok: true, text: async () => "tokenx-token" });
  const modules = new Map<string, unknown>([
    ["@inquirer/prompts", { rawlist: async () => "test-ident" }],
    ["@playwright/test", { chromium: { launch } }],
    ["node:fs", { readFileSync: () => "APP_MODUS=saksbehandler\n", writeFileSync }],
    ["node:path", path],
  ]);
  const context = createContext({
    require: (name: string) => {
      if (!modules.has(name)) throw new Error(`Unexpected dependency: ${name}`);
      return modules.get(name);
    },
    __dirname: import.meta.dirname,
    URL,
    URLSearchParams,
    console: { info: vi.fn(), error },
    process,
    fetch,
  });
  const loadEnvModule = runInContext(
    `(function (module) { ${envSource}\nreturn module.exports; })`,
    context
  );
  modules.set("./token-env.cjs", loadEnvModule({ exports: {} }));
  runInContext(source, context);

  return {
    context,
    page,
    browser,
    launch,
    writeFileSync,
    error,
    process,
    fetch,
    response,
    provider,
    identField,
    authenticate,
  };
}

describe("token-generator", () => {
  it("uses Playwright only for ID-porten and saves all tokens", async () => {
    const {
      context,
      page,
      browser,
      launch,
      writeFileSync,
      fetch,
      response,
      provider,
      identField,
      authenticate,
    } = setup();

    await runInContext("init()", context);

    expect(launch).toHaveBeenCalledWith({ headless: true });
    expect(browser.close).toHaveBeenCalledOnce();
    const url = new URL(page.goto.mock.calls[0][0]);
    expect(url.pathname).toBe("/api/obo");
    expect(url.searchParams.get("aud")).toBe("dev-gcp:teamdagpenger:dp-soknad-orkestrator");
    expect(page.locator).toHaveBeenCalledWith("#testid2 a");
    expect(provider.click).toHaveBeenCalledOnce();
    expect(page.locator).toHaveBeenCalledWith("#pid");
    expect(identField.fill).toHaveBeenCalledWith("test-ident");
    expect(page.locator).toHaveBeenCalledWith("#submit");
    expect(authenticate.click).toHaveBeenCalledOnce();
    const matchesResponse = page.waitForResponse.mock.calls[0][0];
    expect(matchesResponse(response)).toBe(true);
    expect(matchesResponse({ ...response, status: () => 302 })).toBe(false);
    expect(matchesResponse({ ...response, url: () => "https://example.com/api/obo" })).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(2);
    const audiences = [
      "dev-gcp:teamdagpenger:dp-mellomlagring",
      "dev-gcp:paw:paw-arbeidssoekerregisteret-api-oppslag-v2",
    ];
    fetch.mock.calls.forEach(([url, options], index) => {
      expect(url).toBe("https://tokenx-token-generator.intern.dev.nav.no/api/public/obo");
      expect(options.method).toBe("POST");
      expect(options.body.get("pid")).toBe("test-ident");
      expect(options.body.get("aud")).toBe(audiences[index]);
    });
    expect(writeFileSync).toHaveBeenCalledOnce();
    expect(writeFileSync.mock.lastCall?.[1]).toMatch(/^APP_MODUS=$/m);
    expect(writeFileSync.mock.lastCall?.[1]).toContain(
      "DP_SOKNAD_ORKESTRATOR_TOKEN=idporten-token"
    );
    expect(writeFileSync.mock.lastCall?.[1]).toContain("DP_MELLOMLAGRING_TOKEN=tokenx-token");
    expect(writeFileSync.mock.lastCall?.[1]).toContain("ARBEIDSSOKERREGISTERET_TOKEN=tokenx-token");
  });

  it.each([null, {}, { access_token: " " }])(
    "closes the browser and reports invalid token responses: %j",
    async (payload) => {
      const { context, browser, writeFileSync, error, process } = setup(payload);

      await runInContext("init()", context);

      expect(browser.close).toHaveBeenCalledOnce();
      expect(writeFileSync).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        "❌ Feil:",
        "Fant ikke access_token i svaret fra ID-porten-generatoren."
      );
      expect(process.exitCode).toBe(1);
    }
  );

  it("closes the browser and reports a login timeout", async () => {
    const { context, page, browser, writeFileSync, error } = setup();
    page.waitForResponse.mockRejectedValue(new Error("Login timed out"));

    await runInContext("init()", context);

    expect(browser.close).toHaveBeenCalledOnce();
    expect(writeFileSync).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith("❌ Feil:", "Login timed out");
  });

  it("closes the browser and reports failures when selecting TestID", async () => {
    const { context, provider, browser, writeFileSync, error } = setup();
    provider.click.mockRejectedValue(new Error("TestID unavailable"));

    await runInContext("init()", context);

    expect(browser.close).toHaveBeenCalledOnce();
    expect(writeFileSync).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith("❌ Feil:", "TestID unavailable");
  });
});
