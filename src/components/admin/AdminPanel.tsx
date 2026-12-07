"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Db, Order } from "@/server/store";
import { STATUS_LABEL, nextStatuses, type OrderStatus } from "@/server/domain/orderState";
import { CURRENCY_EXPONENT, formatMoney, formatRobux, type CurrencyCode } from "@/server/domain/money";

type AdminData = Pick<Db, "prices" | "countries" | "deliveryMethods" | "paymentMethods" | "reviews" | "faqs" | "settings" | "audit"> & {
  orders: Order[];
  stats: { orders: number; completed: number; awaiting: number; pendingReviews: number };
};

export function AdminLogin() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="card panel"
      style={{ maxWidth: 460 }}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
        if (r.ok) router.refresh();
        else setError(((await r.json()) as { message?: string }).message ?? "No se pudo entrar");
      }}
    >
      <h2>Entrar</h2>
      <div className="field">
        <label htmlFor="token">Clave de administración</label>
        <input id="token" type="password" autoComplete="current-password" value={token} onChange={(e) => setToken(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "tk-err" : "tk-hint"} />
        <p className="field__hint" id="tk-hint">Es el valor de ADMIN_TOKEN en .env.local.</p>
        {error && <p className="field__error" id="tk-err">{error}</p>}
      </div>
      <button type="submit" className="btn btn--primary" style={{ marginTop: 20 }}>Entrar al panel</button>
    </form>
  );
}

const TABS = ["Pedidos", "Precios", "Reseñas", "Ajustes", "Preguntas", "Auditoría"] as const;

export function AdminPanel() {
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Pedidos");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/admin", { cache: "no-store" });
    if (r.ok) setData((await r.json()) as AdminData);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (body: unknown, ok = "Guardado") => {
    setMsg("Guardando…");
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = (await r.json()) as AdminData & { message?: string };
    if (r.ok) {
      setData(j);
      setMsg(ok);
    } else setMsg(j.message ?? "Error al guardar");
  };

  if (!data) return <p className="muted">Cargando panel…</p>;

  return (
    <div>
      <div className="admin-grid">
        <div className="card stat"><strong>{data.stats.orders}</strong><span>Pedidos</span></div>
        <div className="card stat"><strong>{data.stats.awaiting}</strong><span>Esperando pago o revisión</span></div>
        <div className="card stat"><strong>{data.stats.completed}</strong><span>Completados</span></div>
        <div className="card stat"><strong>{data.stats.pendingReviews}</strong><span>Reseñas por revisar</span></div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div className="admin-tabs" role="tablist" aria-label="Secciones del panel">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={async () => {
            await fetch("/api/admin/session", { method: "DELETE" });
            router.refresh();
          }}
        >
          Cerrar sesión
        </button>
      </div>
      <p className="form__status" role="status">{msg}</p>

      {tab === "Pedidos" && <OrdersTab data={data} act={act} />}
      {tab === "Precios" && <PricesTab data={data} act={act} />}
      {tab === "Reseñas" && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Usuario</th><th>Nota</th><th>Comentario</th><th>Estado</th><th>Acción</th></tr></thead>
            <tbody>
              {data.reviews.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}{r.demo && <> <span className="tag tag--demo">Demo</span></>}</td>
                  <td>{r.rating}/5</td>
                  <td style={{ maxWidth: 380 }}>{r.comment}</td>
                  <td>{r.status}</td>
                  <td style={{ display: "flex", gap: 6 }}>
                    <button className="mini-btn" onClick={() => act({ action: "review", id: r.id, status: "approved" })}>Aprobar</button>
                    <button className="mini-btn" onClick={() => act({ action: "review", id: r.id, status: "rejected" })}>Ocultar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "Ajustes" && <SettingsTab data={data} act={act} />}
      {tab === "Preguntas" && <FaqTab data={data} act={act} />}
      {tab === "Auditoría" && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Fecha</th><th>Quién</th><th>Acción</th><th>Detalle</th></tr></thead>
            <tbody>
              {data.audit.map((a) => (
                <tr key={a.id}><td>{new Date(a.at).toLocaleString("es-CO")}</td><td>{a.actor}</td><td>{a.action}</td><td>{a.detail}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

type Act = (body: unknown, ok?: string) => Promise<void>;

function OrdersTab({ data, act }: { data: AdminData; act: Act }) {
  if (!data.orders.length) return <div className="empty"><h3>Sin pedidos todavía</h3><p>Crea uno desde la tienda para probar el flujo.</p></div>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Código</th><th>Usuario Roblox</th><th>Paquete</th><th>Total</th><th>Pago</th><th>Estado</th><th>Pasar a</th></tr></thead>
        <tbody>
          {data.orders.map((o) => (
            <tr key={o.code}>
              <td><a className="link" href={`/pedidos/${o.code}`}>{o.code}</a>{o.demo && <> <span className="tag tag--demo">Demo</span></>}</td>
              <td>{o.robloxUsername}<br /><span className="muted" style={{ fontSize: 13 }}>{o.email ?? "sin correo"}</span></td>
              <td>{formatRobux(o.amount)} · {o.method === "group" ? "Grupo" : "Gamepass"}</td>
              <td>{formatMoney(o.totalMinor, o.currency)}</td>
              <td>{o.paymentMethod}</td>
              <td>{STATUS_LABEL[o.status]}</td>
              <td style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {nextStatuses(o.status).map((s: OrderStatus) => (
                  <button key={s} className="mini-btn" onClick={() => act({ action: "transition", code: o.code, to: s }, `${o.code}: ${STATUS_LABEL[s]}`)}>
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PricesTab({ data, act }: { data: AdminData; act: Act }) {
  const currencies = [...new Set(data.countries.flatMap((c) => c.currencies))] as CurrencyCode[];
  const [currency, setCurrency] = useState<CurrencyCode>("COP");
  const amounts = [...new Set(data.prices.map((p) => p.amount))].sort((a, b) => a - b);
  const exp = CURRENCY_EXPONENT[currency];

  return (
    <div className="card panel">
      <div className="field" style={{ maxWidth: 240 }}>
        <label htmlFor="cur">Moneda</label>
        <select id="cur" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
          {currencies.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <p className="field__hint" style={{ margin: "12px 0 20px" }}>
        Escribe el precio en {currency}{exp ? ` con hasta ${exp} decimales` : " en pesos enteros"}. Un precio sin marcar como disponible no se vende.
      </p>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Robux</th><th>Grupo</th><th>Gamepass</th></tr></thead>
          <tbody>
            {amounts.map((a) => (
              <tr key={`${currency}-${a}`}>
                <td>{formatRobux(a)}</td>
                {(["group", "gamepass"] as const).map((m) => (
                  <td key={m}><PriceCell data={data} amount={a} method={m} currency={currency} act={act} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PriceCell({ data, amount, method, currency, act }: { data: AdminData; amount: number; method: "group" | "gamepass"; currency: CurrencyCode; act: Act }) {
  const p = data.prices.find((x) => x.amount === amount && x.method === method && x.currency === currency);
  const exp = CURRENCY_EXPONENT[currency];
  const [val, setVal] = useState(p ? (p.priceMinor / 10 ** exp).toFixed(exp) : "");
  const [avail, setAvail] = useState(p?.available ?? false);
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <input className="mini-input" inputMode="decimal" aria-label={`Precio ${amount} ${method} ${currency}`} value={val} onChange={(e) => setVal(e.target.value)} />
      <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
        <input type="checkbox" checked={avail} onChange={(e) => setAvail(e.target.checked)} /> Disponible
      </label>
      <button
        className="mini-btn"
        onClick={() => {
          // Conversión a unidades mínimas sin coma flotante: se separa la parte decimal como texto.
          const [i = "0", f = ""] = val.replace(",", ".").split(".");
          if (!/^\d+$/.test(i) || !/^\d*$/.test(f) || f.length > exp) return;
          const minor = Number(i) * 10 ** exp + Number((f + "0".repeat(exp)).slice(0, exp) || 0);
          act({ action: "price", price: { amount, method, currency, priceMinor: minor, available: avail } }, `Precio de ${amount} ${method} en ${currency} guardado`);
        }}
      >
        Guardar
      </button>
    </div>
  );
}

function SettingsTab({ data, act }: { data: AdminData; act: Act }) {
  const [hours, setHours] = useState(data.settings.supportHours);
  const [claim, setClaim] = useState(data.settings.deliveredRobuxClaim ?? "");
  const [pm, setPm] = useState<Record<string, boolean>>(Object.fromEntries(data.paymentMethods.map((p) => [p.id, p.enabled])));
  const [dm, setDm] = useState<Record<string, boolean>>(Object.fromEntries(data.deliveryMethods.map((m) => [m.id, m.enabled])));
  return (
    <form
      className="card panel"
      style={{ maxWidth: 640 }}
      onSubmit={(e) => {
        e.preventDefault();
        act({ action: "settings", settings: { supportHours: hours, deliveredRobuxClaim: claim.trim() || null, paymentMethods: pm, deliveryMethods: dm } });
      }}
    >
      <div className="field">
        <label htmlFor="hours">Horario de atención</label>
        <input id="hours" type="text" value={hours} onChange={(e) => setHours(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="claim">Robux entregados (vacío para ocultar)</label>
        <input id="claim" type="text" value={claim} onChange={(e) => setClaim(e.target.value)} />
        <p className="field__hint">Muéstralo solo si la cifra está confirmada.</p>
      </div>
      <fieldset className="field" style={{ border: 0, padding: 0 }}>
        <legend>Métodos de pago visibles</legend>
        {data.paymentMethods.map((p) => (
          <label key={p.id} className="check"><input type="checkbox" checked={!!pm[p.id]} onChange={(e) => setPm({ ...pm, [p.id]: e.target.checked })} /> {p.name}</label>
        ))}
      </fieldset>
      <fieldset className="field" style={{ border: 0, padding: 0 }}>
        <legend>Métodos de entrega visibles</legend>
        {data.deliveryMethods.map((m) => (
          <label key={m.id} className="check"><input type="checkbox" checked={!!dm[m.id]} onChange={(e) => setDm({ ...dm, [m.id]: e.target.checked })} /> {m.name}</label>
        ))}
      </fieldset>
      <button type="submit" className="btn btn--primary" style={{ marginTop: 20 }}>Guardar ajustes</button>
    </form>
  );
}

function FaqTab({ data, act }: { data: AdminData; act: Act }) {
  const [faqs, setFaqs] = useState(data.faqs);
  return (
    <form className="card panel" onSubmit={(e) => { e.preventDefault(); act({ action: "faqs", faqs }); }}>
      {faqs.map((f, i) => (
        <div key={f.id} style={{ paddingBottom: 20, marginBottom: 20, borderBottom: "1px solid var(--line)" }}>
          <div className="field">
            <label htmlFor={`q-${f.id}`}>Pregunta {i + 1}</label>
            <input id={`q-${f.id}`} type="text" value={f.q} onChange={(e) => setFaqs(faqs.map((x) => (x.id === f.id ? { ...x, q: e.target.value } : x)))} />
          </div>
          <div className="field">
            <label htmlFor={`a-${f.id}`}>Respuesta</label>
            <textarea id={`a-${f.id}`} value={f.a} onChange={(e) => setFaqs(faqs.map((x) => (x.id === f.id ? { ...x, a: e.target.value } : x)))} />
          </div>
        </div>
      ))}
      <button type="submit" className="btn btn--primary">Guardar preguntas</button>
    </form>
  );
}
