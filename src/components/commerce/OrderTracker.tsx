"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, Check, Copy, RotateCcw, Star } from "lucide-react";
import type { PublicOrder } from "@/server/services";
import { STATUS_LABEL, TRACK_STEPS } from "@/server/domain/orderState";
import { formatMoney, formatRobux } from "@/server/domain/money";
import { gamepassListPrice } from "@/server/domain/catalogSeed";
import { useStore } from "@/features/store/StoreProvider";
import { track } from "@/lib/analytics";

const STEP_HINT: Record<string, string> = {
  AWAITING_PAYMENT: "Paga con el método que elegiste usando tu código como referencia.",
  PAYMENT_REVIEW: "Comprobamos que el pago llegó. Suele resolverse dentro del horario de atención.",
  PAID: "Pago confirmado. Tu pedido entra a la fila de entrega.",
  PROCESSING: "Estamos preparando la entrega por el método elegido.",
  COMPLETED: "Pedido completado.",
};

const dt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" });

export function OrderTracker({ initial }: { initial: PublicOrder }) {
  const params = useSearchParams();
  const { rememberOrder } = useStore();
  const [order, setOrder] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [notify, setNotify] = useState(false);
  const [canNotify, setCanNotify] = useState(false);
  const last = useRef(initial.status);

  useEffect(() => {
    rememberOrder(initial.code);
    track("order_status_viewed", { status: initial.status });
    setCanNotify(typeof Notification !== "undefined");
    setNotify(typeof Notification !== "undefined" && Notification.permission === "granted");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setInterval(async () => {
      if (document.hidden) return;
      const r = await fetch(`/api/orders/${order.code}`, { cache: "no-store" }).catch(() => null);
      if (!r?.ok) return;
      const { order: o } = (await r.json()) as { order: PublicOrder };
      setOrder(o);
      if (o.status !== last.current) {
        last.current = o.status;
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          new Notification(`Pedido ${o.code}`, { body: STATUS_LABEL[o.status] });
        }
      }
    }, 15_000);
    return () => clearInterval(t);
  }, [order.code]);

  async function markPaid() {
    setBusy(true);
    setMsg("");
    const r = await fetch(`/api/orders/${order.code}/pay`, { method: "POST" });
    const data = (await r.json()) as { order?: PublicOrder; message?: string };
    if (data.order) {
      setOrder(data.order);
      last.current = data.order.status;
      setMsg("Listo: tu pago simulado quedó en revisión.");
    } else setMsg(data.message ?? "No se pudo actualizar.");
    setBusy(false);
  }

  const failed = ["CANCELLED", "REFUNDED", "FAILED"].includes(order.status);
  const idx = TRACK_STEPS.indexOf(order.status);

  return (
    <div className="checkout">
      <div>
        <div className="page__head">
          {params.get("nuevo") && <span className="tag tag--ok" style={{ width: "max-content" }}>Pedido creado</span>}
          <h1 key={order.status} className="status-swap">{STATUS_LABEL[order.status]}</h1>
          <p>
            {formatRobux(order.amount)} Robux por {order.method === "group" ? "Grupo" : "Gamepass"} para{" "}
            <strong style={{ color: "var(--ink)", fontWeight: 500 }}>{order.robloxUsername}</strong>.
          </p>
        </div>

        <div className="card panel step-in" style={{ ["--i" as string]: 0 }}>
          <h2>Seguimiento</h2>
          {failed ? (
            <p className="notice">Este pedido está en estado «{STATUS_LABEL[order.status]}». Escríbenos con tu código si necesitas ayuda.</p>
          ) : (
            <ol className="tracker">
              {TRACK_STEPS.map((s, i) => {
                const state = i < idx || order.status === "COMPLETED" ? "done" : i === idx ? "current" : "todo";
                const when = order.history.filter((h) => h.status === s).at(-1)?.at;
                return (
                  <li key={s} data-state={state} aria-current={state === "current" ? "step" : undefined}>
                    <span className="tracker__dot" aria-hidden="true">{state === "done" ? <Check size={16} strokeWidth={3} /> : null}</span>
                    <div>
                      <strong>{STATUS_LABEL[s]}</strong>
                      <span>{when ? dt.format(new Date(when)) : state === "current" ? STEP_HINT[s] : "Pendiente"}</span>
                      {state === "current" && when && <span style={{ display: "block" }}>{STEP_HINT[s]}</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {order.status === "AWAITING_PAYMENT" && order.demo && (
            <div style={{ marginTop: 24 }}>
              <button type="button" className="btn btn--primary" onClick={markPaid} disabled={busy}>
                Simular pago
              </button>
              <p className="form__status" role="status">{msg}</p>
            </div>
          )}
          {order.status !== "AWAITING_PAYMENT" && msg && <p className="form__status" role="status">{msg}</p>}
        </div>

        {order.method === "gamepass" && order.status !== "COMPLETED" && !failed && (
          <div className="card panel">
            <h2>Tu Gamepass</h2>
            <p style={{ color: "#d4d4d8" }}>
              Crea un Gamepass con un precio de <strong>{formatRobux(gamepassListPrice(order.amount))} Robux</strong>. Así, después del 30 % que
              cobra Roblox, llegan {formatRobux(order.amount)} Robux a tu cuenta.
            </p>
          </div>
        )}

        {order.status === "COMPLETED" && <ReviewForm code={order.code} reviewed={order.reviewed} />}
      </div>

      <aside className="card panel order-summary step-in" style={{ ["--i" as string]: 1 }}>
        <h2>Pedido {order.code}</h2>
        <button
          type="button"
          className="btn btn--secondary"
          style={{ width: "100%", marginBottom: 16 }}
          onClick={async () => {
            await navigator.clipboard?.writeText(order.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied ? "Código copiado" : "Copiar código"}
        </button>
        <dl className="rows">
          <div><dt>Creado</dt><dd>{dt.format(new Date(order.createdAt))}</dd></div>
          <div><dt>Plazo</dt><dd>{order.timingSnapshot}</dd></div>
          <div><dt>Pago</dt><dd style={{ textTransform: "capitalize" }}>{order.paymentMethod}</dd></div>
          <div><dt>Precio</dt><dd>{formatMoney(order.priceMinor, order.currency)}</dd></div>
          <div><dt>Comisiones</dt><dd>{formatMoney(order.feesMinor, order.currency)}</dd></div>
        </dl>
        <div className="total"><span>Total</span><strong>{formatMoney(order.totalMinor, order.currency)}</strong></div>
        {order.demo && <p className="notice" style={{ marginTop: 16 }}><span className="tag tag--demo">Demo</span><span>Pedido de demostración: no hubo cobro.</span></p>}
        <div className="btn-row" style={{ marginTop: 16 }}>
          {!notify && canNotify && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={async () => setNotify((await Notification.requestPermission()) === "granted")}
            >
              <Bell size={16} aria-hidden="true" /> Avisarme aquí
            </button>
          )}
          <Link href={`/checkout?amount=${order.amount}&method=${order.method}`} className="btn btn--secondary">
            <RotateCcw size={16} aria-hidden="true" /> Repetir pedido
          </Link>
        </div>
      </aside>
    </div>
  );
}

function ReviewForm({ code, reviewed }: { code: string; reviewed: boolean }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">(reviewed ? "sent" : "idle");
  const [error, setError] = useState("");
  if (state === "sent") return <div className="card panel"><h2>Gracias por tu reseña</h2><p className="muted">La revisamos antes de publicarla.</p></div>;
  return (
    <form
      className="card panel"
      onSubmit={async (e) => {
        e.preventDefault();
        if (comment.trim().length < 10) return setError("Escribe al menos 10 caracteres sobre tu pedido");
        setState("sending");
        const r = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderCode: code, rating, comment }) });
        if (r.ok) setState("sent");
        else {
          setError(((await r.json()) as { message?: string }).message ?? "No se pudo enviar");
          setState("idle");
        }
      }}
      noValidate
    >
      <h2>¿Cómo te fue?</h2>
      <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend>Calificación</legend>
        <div style={{ display: "flex", gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className="nav__icon" aria-label={`${n} de 5`} aria-pressed={rating === n} onClick={() => setRating(n)} style={{ color: n <= rating ? "var(--star)" : "var(--line-strong)" }}>
              <Star size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label htmlFor="comment">Tu reseña</label>
        <textarea id="comment" maxLength={280} value={comment} onChange={(e) => setComment(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "rev-err" : undefined} />
        {error && <p className="field__error" id="rev-err">{error}</p>}
      </div>
      <button type="submit" className="btn btn--primary" style={{ marginTop: 16 }} disabled={state === "sending"}>Enviar reseña</button>
    </form>
  );
}
