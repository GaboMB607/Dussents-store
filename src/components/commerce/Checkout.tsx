"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { findPrice, useStore } from "@/features/store/StoreProvider";
import { Flag } from "@/components/ui/Flag";
import { formatMoney, formatRobux } from "@/server/domain/money";
import type { DeliveryMethodId, PaymentMethodId } from "@/server/domain/catalogSeed";
import { track } from "@/lib/analytics";
import { motion } from "motion/react";
import { AnimatedCounter } from "@/components/motion/Interactive";
import { BEZIER, DUR } from "@/lib/motion/tokens";

type Errors = Partial<Record<"amount" | "robloxUsername" | "email" | "paymentMethod" | "acceptTerms" | "form", string>>;

export function Checkout() {
  const router = useRouter();
  const params = useSearchParams();
  const store = useStore();
  const { catalog, country, currency, method, amount, setMethod, setAmount, ready } = store;

  // Lee la selección de la URL una vez (enlace compartible / repetir pedido).
  useEffect(() => {
    const a = Number(params.get("amount"));
    const m = params.get("method");
    if (m === "group" || m === "gamepass") setMethod(m as DeliveryMethodId);
    if (a && catalog.amounts.includes(a)) setAmount(a);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const payments = catalog.paymentMethods.filter((p) => p.countries.includes(country));
  const [payment, setPayment] = useState<PaymentMethodId | "">("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const idemKey = useRef<string>("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    idemKey.current = crypto.randomUUID();
  }, []);

  const price = amount ? findPrice(catalog, amount, method, currency) : null;
  const methodObj = catalog.deliveryMethods.find((m) => m.id === method)!;
  const countryObj = catalog.countries.find((c) => c.code === country)!;
  const total = price?.priceMinor ?? null;

  function validate(): Errors {
    const e: Errors = {};
    if (!amount || total === null) e.amount = "Elige un paquete con precio publicado";
    if (!/^(?=.{3,20}$)[A-Za-z0-9]+(?:_[A-Za-z0-9]+)?$/.test(username.trim()))
      e.robloxUsername = "Escribe tu usuario de Roblox: 3 a 20 letras o números, con un guion bajo como máximo";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Escribe un correo con @ y dominio, o déjalo vacío";
    if (!payment) e.paymentMethod = "Elige un método de pago";
    if (!terms) e.acceptTerms = "Acepta las condiciones para continuar";
    return e;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    const n = Object.keys(e).length;
    if (n) {
      setStatus(n === 1 ? "Hay 1 dato por corregir." : `Hay ${n} datos por corregir.`);
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      first?.focus();
      return;
    }
    setSending(true);
    const t = setTimeout(() => setStatus("Creando tu pedido…"), 300);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country,
          currency,
          method,
          amount,
          paymentMethod: payment,
          robloxUsername: username.trim(),
          email: email.trim(),
          acceptTerms: terms,
          idempotencyKey: idemKey.current,
        }),
      });
      const data = (await r.json()) as { order?: { code: string }; fields?: Errors; message?: string };
      if (!r.ok || !data.order) {
        setErrors({ ...(data.fields ?? {}), form: data.message });
        setStatus(data.message ?? "No pudimos crear el pedido. Revisa los datos.");
        return;
      }
      store.rememberOrder(data.order.code);
      track("checkout_completed_demo", { amount: amount!, method });
      router.push(`/pedidos/${data.order.code}?nuevo=1`);
    } catch {
      setStatus("No hay conexión. Tus datos siguen aquí; intenta de nuevo.");
    } finally {
      clearTimeout(t);
      setSending(false);
    }
  }

  const err = (k: keyof Errors) =>
    errors[k] ? (
      <motion.p className="field__error" id={`err-${k}`} key={errors[k]} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DUR.micro, ease: BEZIER.out }}>{errors[k]}</motion.p>
    ) : null;

  return (
    <form ref={formRef} className="checkout" onSubmit={onSubmit} noValidate>
      <div>
        <fieldset className="card panel step-in" style={{ border: "1px solid var(--line)", margin: 0, ["--i" as string]: 0 }}>
          <legend className="visually-hidden">Paquete</legend>
          <h2><span className="n">1</span> Tu paquete</h2>
          <div className="field">
            <span className="field__hint" id="method-hint">Método de entrega</span>
            <div className="choice-grid" role="radiogroup" aria-labelledby="method-hint">
              {catalog.deliveryMethods.map((m) => (
                <label key={m.id} className="choice">
                  <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <div>
                    <strong>{m.name}</strong>
                    <span>{m.timing}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="amount">Cantidad de Robux</label>
            <select
              id="amount"
              value={amount ?? ""}
              onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : null)}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? "err-amount" : undefined}
            >
              <option value="">Elige una cantidad</option>
              {catalog.amounts.map((a) => {
                const p = findPrice(catalog, a, method, currency);
                const ok = p?.available && p.priceMinor != null;
                return (
                  <option key={a} value={a} disabled={!ok}>
                    {formatRobux(a)} Robux · {ok ? formatMoney(p!.priceMinor!, currency) : "sin precio en este país"}
                  </option>
                );
              })}
            </select>
            {err("amount")}
            <p className="field__hint">
              País: <Flag code={country} size={14} /> {countryObj.name} ({currency}). Cámbialo en el menú superior.
            </p>
          </div>
        </fieldset>

        <fieldset className="card panel step-in" style={{ border: "1px solid var(--line)", margin: "20px 0 0", ["--i" as string]: 1 }}>
          <legend className="visually-hidden">Tus datos</legend>
          <h2><span className="n">2</span> Tus datos</h2>
          <div className="field">
            <label htmlFor="roblox">Usuario de Roblox</label>
            <input
              id="roblox"
              type="text"
              autoComplete="username"
              autoCapitalize="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={!!errors.robloxUsername}
              aria-describedby={`roblox-hint${errors.robloxUsername ? " err-robloxUsername" : ""}`}
            />
            <p className="field__hint" id="roblox-hint">El nombre de usuario, no el nombre visible. Nunca te pediremos la contraseña.</p>
            {err("robloxUsername")}
          </div>
          <div className="field">
            <label htmlFor="email">Correo para avisos (opcional)</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!errors.email}
              aria-describedby={`email-hint${errors.email ? " err-email" : ""}`}
            />
            <p className="field__hint" id="email-hint">Solo para avisarte cambios de estado de este pedido.</p>
            {err("email")}
          </div>
        </fieldset>

        <fieldset className="card panel step-in" style={{ border: "1px solid var(--line)", margin: "20px 0 0", ["--i" as string]: 2 }}>
          <legend className="visually-hidden">Pago</legend>
          <h2><span className="n">3</span> Método de pago</h2>
          <div className="choice-grid" role="radiogroup" aria-label="Método de pago" aria-describedby={errors.paymentMethod ? "err-paymentMethod" : undefined}>
            {payments.map((p) => (
              <label key={p.id} className="choice">
                <input
                  type="radio"
                  name="payment"
                  value={p.id}
                  checked={payment === p.id}
                  onChange={() => setPayment(p.id)}
                  aria-invalid={!!errors.paymentMethod}
                />
                <div>
                  <strong>{p.name}</strong>
                  <span>{p.id === "binance" ? "USDT · valor confirmado antes de pagar" : p.id === "paypal" ? "USD · valor confirmado antes de pagar" : `En ${currency}`} · simulado</span>
                </div>
              </label>
            ))}
          </div>
          {err("paymentMethod")}
          <div className="field" style={{ marginTop: 24 }}>
            <label className="check">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                aria-invalid={!!errors.acceptTerms}
                aria-describedby={errors.acceptTerms ? "err-acceptTerms" : undefined}
              />
              <span>
                Acepto los <Link href="/terminos" className="link" style={{ textDecoration: "underline" }}>términos</Link> y entiendo el plazo
                {" "}por {methodObj.short} ({methodObj.timing}).
              </span>
            </label>
            {err("acceptTerms")}
          </div>
        </fieldset>
      </div>

      <aside className="card panel order-summary step-in" style={{ ["--i" as string]: 1 }} aria-labelledby="resumen-title">
        <h2 id="resumen-title">Resumen</h2>
        <dl className="rows">
          <div><dt>Paquete</dt><dd>{amount ? `${formatRobux(amount)} Robux` : "Sin elegir"}</dd></div>
          <div><dt>Método</dt><dd>{methodObj.name}</dd></div>
          <div><dt>Plazo</dt><dd>{methodObj.timing}</dd></div>
          <div><dt>Precio</dt><dd>{total !== null ? formatMoney(total, currency) : "—"}</dd></div>
          <div><dt>Comisiones de Dussets</dt><dd>{total !== null ? formatMoney(0, currency) : "—"}</dd></div>
        </dl>
        <div className="total">
          <span>Total</span>
          <strong>{total !== null ? <AnimatedCounter value={total} unitKey={currency} format={(n) => formatMoney(n, currency)} /> : "—"}</strong>
        </div>
        <p className="field__hint" style={{ marginTop: 8 }}>Moneda: {currency}. El precio lo calcula el servidor al crear el pedido.</p>
        <button type="submit" className="btn btn--primary" style={{ width: "100%", marginTop: 24 }} disabled={sending}>
          {sending ? <Loader2 size={18} className="spin" aria-hidden="true" /> : null}
          {sending ? "Creando pedido" : "Crear pedido de demostración"}
          {!sending && <ArrowRight size={18} className="arrow" aria-hidden="true" />}
        </button>
        <p className="form__status" role="status">{status}</p>
        {errors.form && <p className="field__error">{errors.form}</p>}
        <p className="notice" style={{ marginTop: 16 }}>
          <ShieldCheck size={18} aria-hidden="true" />
          <span>Modo demostración: no se cobra nada ni se entregan Robux. Las ventas reales están desactivadas.</span>
        </p>
      </aside>
    </form>
  );
}
