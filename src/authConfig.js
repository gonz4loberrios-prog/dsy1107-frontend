const cfg = window.__CONFIG__ || {};
const valor = (clave) => cfg[clave] || import.meta.env[`VITE_${clave}`];

export const msalConfig = {
  auth: {
    clientId: valor("SPA_CLIENT_ID"),
    authority: `https://login.microsoftonline.com/${valor("TENANT_ID")}`,
    redirectUri: window.location.origin,
  },
  cache: { cacheLocation: "sessionStorage" },
};

const api = `api://${valor("API_CLIENT_ID")}`;
export const apiScopes = [`${api}/ventas.read`, `${api}/ventas.write`];
export const loginRequest = { scopes: ["openid", "profile", ...apiScopes] };
export const bffUrl = valor("BFF_URL");
