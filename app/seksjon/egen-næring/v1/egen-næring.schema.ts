import { z } from "zod";
import {
  andre,
  annet,
  driverDuEgenNæringsvirksomhet,
  driverDuEgetGårdsbruk,
  dyr,
  lagEgenNæringEgenNæringsvirksomhetKomponenter,
  lagEgenNæringEgetGårdsbrukKomponenter,
  EgenNæringSvar,
  gårdsbruketsNavn,
  hvemEierGårdsbruket,
  hvilkeTypeGårdsbrukDriverDu,
  hvordanHarDuBeregnetAntallArbeidstimerTotalt,
  hvorMangeArbeidstimerBlirBruktPåGårdsbruketTotaltILøpetAvEtÅrAntallTimer,
  hvorMangeArbeidstimerBlirBruktPåGårdsbruketTotaltILøpetAvEtÅrValgtÅr,
  hvorMangeProsentAvInntektenGårTilAndre,
  hvorMangeProsentAvInntektenGårTilDeg,
  hvorMangeProsentAvInntektenGårTilSamboerEktefelle,
  hvorMangeTimerJobbetPerUkeFørArbeidstidenBleRedusert,
  hvorMangeTimerJobbetPerUkeNå,
  jeg,
  jord,
  lagLeggTilGårdsbrukKomponenter,
  LeggTilGårdsbrukSvar,
  lagLeggTilNæringsvirksomhetKomponenter,
  LeggTilNæringsvirksomhetSvar,
  nårBleArbeidstidenRedusert,
  organisasjonsnummer,
  pdfGrunnlag,
  samboerEktefelle,
  seksjonsvar,
  skog,
  virksomhetensNavn,
} from "./egen-næring.komponenter";
import { valider } from "~/utils/validering.utils";
import { handling } from "~/seksjon/annen-pengestøtte/v1/annen-pengestøtte.komponent";
import { Seksjonshandling } from "~/utils/Seksjonshandling";
import { fallbackT } from "~/i18n";

export const egenNæringSchema = z
  .object({
    [seksjonsvar]: z.string().optional(),
    [pdfGrunnlag]: z.string().optional(),
    [driverDuEgenNæringsvirksomhet]: z.enum(["ja", "nei"]).optional(),
    [driverDuEgetGårdsbruk]: z.enum(["ja", "nei"]).optional(),
    versjon: z.number().optional(),
    språk: z.string().optional(),
    [handling]: z.string().optional(),
  })
  .superRefine((data, context) => {
    if (
      data.handling === Seksjonshandling.tilbakenavigering ||
      data.handling === Seksjonshandling.fortsettSenere
    ) {
      return;
    }

    lagEgenNæringEgenNæringsvirksomhetKomponenter(fallbackT)
      .concat(lagEgenNæringEgetGårdsbrukKomponenter(fallbackT))
      .forEach((spørsmål) => {
        const synlig = !spørsmål.visHvis || spørsmål.visHvis(data);
        const svar = data[spørsmål.id as keyof EgenNæringSvar];
        valider(spørsmål, svar, synlig, context);
      });
  });

export const leggTilNæringsvirksomhetSchema = z
  .object({
    [virksomhetensNavn]: z.string().optional(),
    [organisasjonsnummer]: z.string().optional(),
    [nårBleArbeidstidenRedusert]: z.string().optional(),
    [hvorMangeTimerJobbetPerUkeFørArbeidstidenBleRedusert]: z.string().optional(),
    [hvorMangeTimerJobbetPerUkeNå]: z.string().optional(),
  })
  .superRefine((data, context) => {
    lagLeggTilNæringsvirksomhetKomponenter(fallbackT).forEach((spørsmål) => {
      const synlig = !spørsmål.visHvis || spørsmål.visHvis(data);
      const svar = data[spørsmål.id as keyof LeggTilNæringsvirksomhetSvar];
      valider(spørsmål, svar, synlig, context);
    });
  });

export const leggTilGårdsbrukSchema = z
  .object({
    [organisasjonsnummer]: z.string().optional(),
    [gårdsbruketsNavn]: z.string().optional(),
    [hvilkeTypeGårdsbrukDriverDu]: z.array(z.enum([dyr, jord, skog, annet])).optional(),
    [hvemEierGårdsbruket]: z.array(z.enum([jeg, samboerEktefelle, andre])).optional(),
    [hvorMangeProsentAvInntektenGårTilDeg]: z.string().optional(),
    [hvorMangeProsentAvInntektenGårTilSamboerEktefelle]: z.string().optional(),
    [hvorMangeProsentAvInntektenGårTilAndre]: z.string().optional(),
    [hvorMangeArbeidstimerBlirBruktPåGårdsbruketTotaltILøpetAvEtÅrValgtÅr]: z.string().optional(),
    [hvorMangeArbeidstimerBlirBruktPåGårdsbruketTotaltILøpetAvEtÅrAntallTimer]: z
      .string()
      .optional(),
    [hvordanHarDuBeregnetAntallArbeidstimerTotalt]: z.string().optional(),
  })
  .superRefine((data, context) => {
    lagLeggTilGårdsbrukKomponenter(fallbackT).forEach((spørsmål) => {
      const synlig = !spørsmål.visHvis || spørsmål.visHvis(data);
      const svar = data[spørsmål.id as keyof LeggTilGårdsbrukSvar];
      valider(spørsmål, svar, synlig, context);
    });
  });
