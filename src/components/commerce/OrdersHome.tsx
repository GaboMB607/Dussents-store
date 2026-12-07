"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useStore } from "@/features/store/StoreProvider";
import type { PublicOrder } from "@/server/services";
import { STATUS_LABEL } from "@/server/domain/orderState";
import { formatMoney, formatRobux } from "@/server/domain/money";

export function OrdersHome() {
  const router = useRouter();
  const { orderCodes, ready } = useStore();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<PublicOrder[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    Promise.all(
      orderCodes.map((c) =>
        fetch(`/api/orders/${c}`).then((r) => (r.ok ? (r.json() as Promise<{ order: PublicOrder }>) : null)).catch(() => null),
      ),
    ).then((res) => setOrders(res.filter((x): x is { order: PublicOrder } => !!x).map((x) => x.order)));
  }, [orderCodes, ready]);

  return (
    <div className="checkout">
      <div>
        <h2 style={{ fontSize: 24, marginBottom: 20 }}>Pedidos de este navegador</h2>
        {orders === null ? (
          <p className="muted">Cargando tu historial…</p>
        ) : orders.length === 0 ? (
          <div className="empty">
            <h3>Todavía no hay pedidos aquí</h3>
            <p>Cuando crees un pedido, aparecerá en esta lista para que lo sigas o lo repitas.</p>
            <Link href="/#paquetes" className="btn btn--secondary">Ver paquetes</Link>
          </div>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
            {orders.map((o) => (
              <li key={o.code} className="card" style={{ padding: 20, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <strong style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 18 }}>
                    {formatRobux(o.amount)} Robux · {o.method === "group" ? "Grupo" : "Gamepass"}
                  </strong>
                  <p className="muted" style={{ fontSize: 14 }}>
                    {o.code} · {formatMoney(o.totalMinor, o.currency)} · {STATUS_LABEL[o.status]}
                    {o.demo ? " · demo" : ""}
                  </p>
                </div>
                <div className="btn-row">
                  <Link href={`/checkout?amount=${o.amount}&method=${o.method}`} className="btn btn--secondary" aria-label={`Repetir ${formatRobux(o.amount)} Robux por ${o.method === "group" ? "Grupo" : "Gamepass"}`}>
                    <RotateCcw size={16} aria-hidden="true" /> Repetir
                  </Link>
                  <Link href={`/pedidos/${o.code}`} className="btn btn--secondary" aria-label={`Ver estado del pedido ${o.code}`}>
                    Ver estado <ArrowRight size={16} className="arrow" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form
        className="card panel"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (!/^DS-[A-Z0-9]{6}$/.test(c)) {
            setError("Escribe el código completo, por ejemplo DS-4K9P2Q");
            return;
          }
          router.push(`/pedidos/${c}`);
        }}
        noValidate
      >
        <h2>Buscar por código</h2>
        <div className="field">
          <label htmlFor="code">Código del pedido</label>
          <input id="code" type="text" autoCapitalize="characters" value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "code-err" : undefined} />
          {error && <p className="field__error" id="code-err">{error}</p>}
        </div>
        <button type="submit" className="btn btn--primary" style={{ marginTop: 20, width: "100%" }}>
          Buscar pedido
        </button>
      </form>
    </div>
  );
}
