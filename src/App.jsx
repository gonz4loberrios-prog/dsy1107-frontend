import { useEffect, useState } from "react";
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { InteractionStatus } from "@azure/msal-browser";
import { loginRequest, bffUrl } from "./authConfig";
import { llamarBff, obtenerTokens } from "./api";
import { decodificar } from "./jwt";

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

function useBff() {
  const { instance, accounts, inProgress } = useMsal();
  const account = accounts[0];
  const listo = !!account && inProgress === InteractionStatus.None;
  const llamar = (ruta, opciones) => llamarBff(instance, account, ruta, opciones);
  return { instance, account, listo, llamar };
}

function Tienda() {
  const { listo, llamar } = useBff();
  const [catalogo, setCatalogo] = useState([]);
  const [cant, setCant] = useState({});
  const [tienda, setTienda] = useState("tienda-01");
  const [venta, setVenta] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (listo) llamar("/api/catalogo").then(setCatalogo).catch((e) => setError(e.message));
  }, [listo]);

  const items = Object.entries(cant).filter(([, q]) => q > 0).map(([sku, quantity]) => ({ sku, quantity }));
  const estimado = catalogo.reduce((s, p) => s + p.precio * (cant[p.sku] || 0), 0);

  async function confirmar() {
    setError("");
    setVenta(null);
    try {
      const r = await llamar("/api/checkout", { method: "POST", body: JSON.stringify({ storeId: tienda, items }) });
      setVenta(r);
      for (let i = 0; i < 20; i++) {
        await new Promise((res) => setTimeout(res, 1500));
        const v = await llamar(`/api/ventas/${r.id}`);
        setVenta(v);
        if (v.status !== "PENDING") break;
      }
      setCant({});
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section>
      <h2>Tienda</h2>
      <label>Tienda: <input value={tienda} onChange={(e) => setTienda(e.target.value)} /></label>
      <table>
        <thead><tr><th>Producto</th><th>Precio</th><th>Cantidad</th></tr></thead>
        <tbody>
          {catalogo.map((p) => (
            <tr key={p.sku}>
              <td>{p.nombre} <small>({p.sku})</small></td>
              <td>{clp.format(p.precio)}</td>
              <td>
                <input type="number" min="0" max="1000" value={cant[p.sku] || 0} style={{ width: 70 }}
                  onChange={(e) => setCant({ ...cant, [p.sku]: parseInt(e.target.value || "0", 10) })} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Subtotal estimado: <b>{clp.format(estimado)}</b> <small>(el total final lo calcula el backend, con descuentos)</small></p>
      <button disabled={items.length === 0} onClick={confirmar}>Confirmar compra</button>
      {error && <p className="error">Error: {error}</p>}
      {venta && (
        <div className="caja">
          <p>Venta <code>{venta.id}</code></p>
          <p>Estado: <b className={venta.status}>{venta.status}</b></p>
          {venta.total != null && <p>Total: <b>{clp.format(venta.total)}</b></p>}
          {venta.motivoRechazo && <p>Motivo: {venta.motivoRechazo}</p>}
        </div>
      )}
    </section>
  );
}

function Panel() {
  const { listo, llamar } = useBff();
  const [filas, setFilas] = useState([]);
  const [error, setError] = useState("");

  const cargar = () => llamar("/api/ventas-procesadas").then(setFilas).catch((e) => setError(e.message));
  useEffect(() => { if (listo) cargar(); }, [listo]);

  return (
    <section>
      <h2>Mis ventas procesadas</h2>
      <button onClick={cargar}>Actualizar</button>
      {error && <p className="error">Error: {error}</p>}
      <table>
        <thead><tr><th>Venta</th><th>Tienda</th><th>Total</th><th>Procesada</th></tr></thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id}>
              <td><code>{String(f.id).slice(0, 8)}</code></td>
              <td>{f.tienda}</td>
              <td>{clp.format(f.total)}</td>
              <td>{String(f.procesadaEn)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {filas.length === 0 && <p>Sin ventas procesadas todavía.</p>}
    </section>
  );
}

function Sesion() {
  const { instance, account, listo } = useBff();
  const [tokens, setTokens] = useState(null);
  const [prueba, setPrueba] = useState("");

  useEffect(() => { if (listo) obtenerTokens(instance, account).then(setTokens); }, [listo]);

  async function probarConIdToken() {
    const res = await fetch(`${bffUrl}/api/catalogo`, { headers: { Authorization: `Bearer ${tokens.idToken}` } });
    setPrueba(`El BFF respondió HTTP ${res.status} al ID token`);
  }

  if (!tokens) return <p>Cargando tokens…</p>;
  const id = decodificar(tokens.idToken);
  const acc = decodificar(tokens.accessToken);
  const fila = (k, v) => <tr key={k}><td><code>{k}</code></td><td>{String(v)}</td></tr>;

  return (
    <section>
      <h2>Sesión</h2>
      <h3>ID token <small>(es para esta app; NO se envía a la API)</small></h3>
      <table><tbody>
        {fila("aud (la SPA)", id.aud)}{fila("name", id.name)}{fila("preferred_username", id.preferred_username)}{fila("iss", id.iss)}
      </tbody></table>
      <h3>Access token <small>(se envía al BFF como Bearer)</small></h3>
      <table><tbody>
        {fila("aud (la API)", acc.aud)}{fila("scp", acc.scp)}{fila("oid", acc.oid)}{fila("iss", acc.iss)}
        {fila("exp", new Date(acc.exp * 1000).toLocaleString())}
      </tbody></table>
      <p><small>Decodificar el access token aquí es solo para la demostración: el cliente no debería depender de su contenido.</small></p>
      <button onClick={probarConIdToken}>Llamar al BFF con el ID token (debe fallar)</button>
      {prueba && <p><b>{prueba}</b></p>}
    </section>
  );
}

export default function App() {
  const { instance } = useMsal();
  const autenticado = useIsAuthenticated();
  const [vista, setVista] = useState("tienda");

  if (!autenticado) {
    return (
      <main>
        <h1>Comercio reactivo</h1>
        <button onClick={() => instance.loginRedirect(loginRequest)}>Iniciar sesión con Microsoft</button>
      </main>
    );
  }
  return (
    <main>
      <header>
        <h1>Comercio reactivo</h1>
        <nav>
          <button onClick={() => setVista("tienda")}>Tienda</button>
          <button onClick={() => setVista("panel")}>Ventas procesadas</button>
          <button onClick={() => setVista("sesion")}>Sesión</button>
          <button onClick={() => instance.logoutRedirect()}>Salir</button>
        </nav>
      </header>
      {vista === "tienda" && <Tienda />}
      {vista === "panel" && <Panel />}
      {vista === "sesion" && <Sesion />}
    </main>
  );
}
