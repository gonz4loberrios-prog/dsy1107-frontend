import { createRoot } from "react-dom/client";
import { PublicClientApplication } from "@azure/msal-browser";
import { MsalProvider } from "@azure/msal-react";
import { msalConfig } from "./authConfig";
import App from "./App.jsx";
import "./index.css";

const pca = new PublicClientApplication(msalConfig);

pca.initialize().then(() => {
  createRoot(document.getElementById("root")).render(
    <MsalProvider instance={pca}>
      <App />
    </MsalProvider>
  );
});
