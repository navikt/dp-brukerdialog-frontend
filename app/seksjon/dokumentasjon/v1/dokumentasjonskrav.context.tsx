import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { hentSeksjonKonfig } from "~/seksjon/seksjoner.konfig";
import {
  Bundle,
  Dokumentasjonskrav,
  DokumentkravFil,
} from "~/seksjon/dokumentasjon/dokumentasjon.types";
import { Seksjonshandling } from "~/utils/Seksjonshandling";
import { getEnv } from "~/utils/env.utils";
import {
  dokumentkravSvarSenderIkke,
  dokumentkravSvarSenderSenere,
  dokumentkravSvarSendNå,
  dokumentkravSvarSendtTidligere,
} from "./dokumentasjonskrav.komponenter";

const { seksjonId, nyesteVersjon } = hentSeksjonKonfig("dokumentasjon");

const FORRIGE_STEG = "../tilleggsopplysninger";
const NESTE_STEG = "../oppsummering";

type DokumentasjonskravTilLagring = {
  seksjonId: string;
  dokumentasjonskrav: Dokumentasjonskrav[];
};

type DokumentasjonskravProviderProps = {
  dokumentasjonskrav: Dokumentasjonskrav[];
  children: ReactNode;
};

type DokumentasjonskravContextType = {
  dokumentasjonskrav: Dokumentasjonskrav[];
  lagrer: boolean;
  setLagrer: (lagrer: boolean) => void;
  setDokumentasjonskrav: (dokumentasjonskrav: Dokumentasjonskrav[]) => void;
  oppdaterEtDokumentasjonskrav: (oppdatertKrav: Dokumentasjonskrav) => void;
  harTekniskFeil: boolean;
  setHarTekniskFeil: (harTekniskFeil: boolean) => void;
  valideringsTeller: number;
  setValideringsTeller: Dispatch<SetStateAction<number>>;
  bundleOgLagreDokumentasjonskrav: (tilbakenavigering: Seksjonshandling) => Promise<void>;
  pdfGrunnlag: string | null;
  setPdfGrunnlag: (pdfGrunnlag: string | null) => void;
};

const DokumentasjonskravContext = createContext<DokumentasjonskravContextType | undefined>(
  undefined
);

function useDokumentasjonskravContext() {
  const context = useContext(DokumentasjonskravContext);

  if (!context) {
    const feilmelding =
      "useDokumentasjonskravContext må brukes innenfor en DokumentasjonskravProvider. Sjekk om <DokumentasjonskravView> ligger inni <DokumentasjonskravProvider>.";

    console.error(feilmelding);
    throw new Error(feilmelding);
  }

  return context;
}

function DokumentasjonskravProvider({
  dokumentasjonskrav: dokumentasjonskravProps,
  children,
}: DokumentasjonskravProviderProps) {
  const { i18n } = useTranslation("dokumentasjon");
  const navigate = useNavigate();
  const { soknadId } = useParams();
  const [dokumentasjonskrav, setDokumentasjonskrav] = useState(dokumentasjonskravProps);
  const [lagrer, setLagrer] = useState(false);
  const [harTekniskFeil, setHarTekniskFeil] = useState(false);
  const [valideringsTeller, setValideringsTeller] = useState(0);
  const [pdfGrunnlag, setPdfGrunnlag] = useState<string | null>(null);

  useEffect(() => {
    if (valideringsTeller > 0) {
      const alleDokumentasjonskravErGyldige = sjekkOmAlleDokumentasjonskravErGyldige();
      if (alleDokumentasjonskravErGyldige) {
        bundleOgLagreDokumentasjonskrav(Seksjonshandling.neste);
      }
    }
  }, [valideringsTeller]);

  function oppdaterEtDokumentasjonskrav(oppdatertKrav: Dokumentasjonskrav) {
    setDokumentasjonskrav((current) =>
      current.map((etKrav) => (etKrav.id === oppdatertKrav.id ? oppdatertKrav : etKrav))
    );
  }

  function sjekkOmAlleDokumentasjonskravErGyldige(): boolean {
    return dokumentasjonskrav.every((krav) => {
      if (!krav.svar || krav.feil) {
        return false;
      }

      if (krav.svar === dokumentkravSvarSendNå) {
        const alleFilerErOk = krav.filer?.every((fil) => !fil.feil) ?? false;
        return alleFilerErOk;
      }

      if (
        krav.svar === dokumentkravSvarSenderSenere ||
        krav.svar === dokumentkravSvarSendtTidligere ||
        krav.svar === dokumentkravSvarSenderIkke
      ) {
        return !!krav.begrunnelse;
      }

      return true;
    });
  }

  async function bundleOgLagreDokumentasjonskrav(ønsketHandling: Seksjonshandling): Promise<void> {
    setLagrer(true);
    setHarTekniskFeil(false);

    const bundletDokumentasjonskrav: Dokumentasjonskrav[] = [];
    let bundlingFeilet = false;

    for (const etKrav of dokumentasjonskrav) {
      if (etKrav.svar !== dokumentkravSvarSendNå || ønsketHandling !== Seksjonshandling.neste) {
        continue;
      }

      if (!etKrav.filer || etKrav.filer.length === 0) {
        continue;
      }

      const bundle = await bundleFilerForDokumentasjonskrav(etKrav.id, etKrav.filer);

      if (bundle) {
        bundletDokumentasjonskrav.push({
          ...etKrav,
          bundle,
          filer: etKrav.filer,
        });
      } else {
        bundlingFeilet = true;
        console.error("Bundling feilet for dokumentkrav:", etKrav.id);
      }
    }

    if (bundlingFeilet) {
      setLagrer(false);
      return;
    }

    const alleDokumentasjonskrav = dokumentasjonskrav.map((etKrav) => {
      const oppdatertDokumentasjonskrav = bundletDokumentasjonskrav.find(
        (etBundletKrav) => etBundletKrav.id === etKrav.id
      );

      return oppdatertDokumentasjonskrav || etKrav;
    });

    const dokumentasjonskravTilLagring: DokumentasjonskravTilLagring[] = [];
    const seksjonIds: string[] = [];

    for (const etKrav of alleDokumentasjonskrav) {
      if (!seksjonIds.includes(etKrav.seksjonId)) {
        seksjonIds.push(etKrav.seksjonId);

        dokumentasjonskravTilLagring.push({
          seksjonId: etKrav.seksjonId,
          dokumentasjonskrav: alleDokumentasjonskrav.filter(
            (krav) => krav.seksjonId === etKrav.seksjonId
          ),
        });
      }
    }

    for (const etKrav of dokumentasjonskravTilLagring) {
      const { seksjonId, dokumentasjonskrav } = etKrav;
      const lagringsResultat = await lagreDokumentasjonskrav(seksjonId, dokumentasjonskrav);

      if (!lagringsResultat) {
        setLagrer(false);
        return;
      }
    }

    if (pdfGrunnlag) {
      const lagreSeksjonResponse = await lagreSeksjon(pdfGrunnlag);

      if (!lagreSeksjonResponse) {
        console.error("Feil ved lagring av seksjon med PDF-grunnlag");
        setHarTekniskFeil(true);
        return;
      }
    }

    setLagrer(false);

    if (ønsketHandling === Seksjonshandling.tilbakenavigering) {
      navigate(FORRIGE_STEG);
    } else {
      navigate(NESTE_STEG);
    }
  }

  async function bundleFilerForDokumentasjonskrav(
    dokumentasjonskravId: string,
    dokumentasjonskravFiler: DokumentkravFil[]
  ): Promise<Bundle | null> {
    try {
      const formData = new FormData();
      formData.append("filer", JSON.stringify(dokumentasjonskravFiler));

      const response = await fetch(
        `${getEnv("BASE_PATH")}/api/dokumentasjonskrav/${soknadId}/${dokumentasjonskravId}/bundle-filer`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        console.error("Feil ved bundling av filer for dokumentasjonskrav:", dokumentasjonskravId);

        setHarTekniskFeil(true);
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error("Feil ved bundling av filer:", error);

      setHarTekniskFeil(true);
      return null;
    }
  }

  async function lagreDokumentasjonskrav(
    seksjonId: string,
    dokumentasjonskrav: Dokumentasjonskrav[]
  ): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append("dokumentasjonskrav", JSON.stringify(dokumentasjonskrav));

      const response = await fetch(
        `${getEnv("BASE_PATH")}/api/dokumentasjonskrav/${soknadId}/${seksjonId}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      if (!response.ok) {
        console.error("Feil ved lagring av dokumentasjonskrav:", seksjonId);
        setHarTekniskFeil(true);
        return false;
      }

      return true;
    } catch (error) {
      setHarTekniskFeil(true);
      console.error("Feil ved lagring av dokumentasjonskrav:", error);
      return false;
    }
  }

  async function lagreSeksjon(pdfGrunnlag: string): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append("pdfGrunnlag", pdfGrunnlag);
      formData.append("språk", i18n.resolvedLanguage ?? i18n.language);

      const response = await fetch(
        `${getEnv("BASE_PATH")}/api/${soknadId}/${seksjonId}/${nyesteVersjon}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      if (!response.ok) {
        console.error(`Feil ved lagring av seksjon ${seksjonId} for søknadId: ${soknadId}`);
        setHarTekniskFeil(true);
        return false;
      }

      return true;
    } catch (error) {
      setHarTekniskFeil(true);
      console.error("Feil ved lagring av seksjon:", error);
      return false;
    }
  }

  return (
    <DokumentasjonskravContext.Provider
      value={{
        dokumentasjonskrav,
        setDokumentasjonskrav,
        oppdaterEtDokumentasjonskrav,
        lagrer,
        setLagrer,
        harTekniskFeil,
        setHarTekniskFeil,
        valideringsTeller,
        setValideringsTeller,
        bundleOgLagreDokumentasjonskrav,
        pdfGrunnlag,
        setPdfGrunnlag,
      }}
    >
      {children}
    </DokumentasjonskravContext.Provider>
  );
}

export { DokumentasjonskravProvider, useDokumentasjonskravContext };
