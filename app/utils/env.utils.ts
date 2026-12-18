declare global {
  interface Window {
    env: IEnv;
  }
}

export type IEnv = {
  USE_MSW: string;
  BASE_PATH: string;
  APP_ENV: string;
  NAIS_CLUSTER_NAME: string;
  IS_LOCALHOST: string;
  DEKORATOR_ENV: string;
  DP_SOKNAD_ORKESTRATOR_TOKEN: string;
  DP_SOKNAD_ORKESTRATOR_URL: string;
  DP_MELLOMLAGRING_TOKEN: string;
  DP_MELLOMLAGRING_URL: string;
  DP_MINE_DAGPENGER_URL: string;
  ARBEIDSSOKERREGISTERET_URL: string;
  ARBEIDSSOKERREGISTERET_TOKEN: string;
  ARBEIDSSOKERREGISTRERING_URL: string;
  GENERELL_INNSENDING_URL: string;
  FARO_URL: string;
  UNLEASH_SERVER_API_URL: string;
  UNLEASH_SERVER_API_TOKEN: string;
  APP_MODUS: string;
};

export function getEnv(value: keyof IEnv) {
  if (typeof window !== "undefined") {
    return window.env?.[value] || "";
  }

  return process.env[value] || "";
}
