import { LoaderFunctionArgs } from "react-router";
import invariant from "tiny-invariant";
import { hentMellomlagringOboToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";

export async function loader({ request, params }: LoaderFunctionArgs) {
  invariant(params.filsti, "Filsti er påkrevd");

  const token = await hentMellomlagringOboToken(request);
  const response = await fetch(`${getEnv("DP_MELLOMLAGRING_URL")}/vedlegg/${params.filsti}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Response("Kunne ikke hente dokumentet", {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return response;
}
