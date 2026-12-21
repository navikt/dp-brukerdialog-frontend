import { useEffect } from "react";
import { redirect, useNavigate } from "react-router";
import { useTypedRouteLoaderData } from "~/hooks/useTypedRouteLoaderData";
import { ArbeidssøkerView } from "~/seksjon/arbeidssøker/ArbeidssøkerView";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

export function loader() {
  if (erSaksbehandlermodus()) {
    return redirect("/saksbehandler");
  }

  return null;
}

export default function ArbeidssokerSide() {
  const navigate = useNavigate();
  const { arbeidssøkerStatus } = useTypedRouteLoaderData("root");

  useEffect(() => {
    if (arbeidssøkerStatus === "REGISTRERT") {
      navigate("/opprett-soknad", { replace: true });
    }
  }, [arbeidssøkerStatus, navigate]);

  return (
    <main id="maincontent" tabIndex={-1}>
      <ArbeidssøkerView />
    </main>
  );
}
