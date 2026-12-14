import { InteractionRequiredAuthError } from "@azure/msal-browser";
import { apiScopes, bffUrl } from "./authConfig";

export async function obtenerTokens(instance, account) {
  try {
    return await instance.acquireTokenSilent({ scopes: apiScopes, account });
  } catch (e) {
    if (e instanceof InteractionRequiredAuthError) {
      await instance.acquireTokenRedirect({ scopes: apiScopes, account });
    }
    throw e;
  }
}

export async function llamarBff(instance, account, ruta, opciones = {}) {
  const { accessToken } = await obtenerTokens(instance, account);   // access token, NO el ID token
  const res = await fetch(`${bffUrl}${ruta}`, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(opciones.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
