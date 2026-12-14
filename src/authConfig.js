export const msalConfig = {
  auth: {
    clientId: import.meta.env.VITE_SPA_CLIENT_ID,
    authority: `https://login.microsoftonline.com/${import.meta.env.VITE_TENANT_ID}`,
    redirectUri: window.location.origin,
  },
  cache: { cacheLocation: "sessionStorage" },
};

const api = `api://${import.meta.env.VITE_API_CLIENT_ID}`;
export const apiScopes = [`${api}/ventas.read`, `${api}/ventas.write`];
export const loginRequest = { scopes: ["openid", "profile", ...apiScopes] };
export const bffUrl = import.meta.env.VITE_BFF_URL;
