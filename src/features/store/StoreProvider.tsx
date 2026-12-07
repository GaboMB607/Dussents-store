"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { PublicCatalog } from "@/server/services";
import type { CountryCode, DeliveryMethodId } from "@/server/domain/catalogSeed";
import type { CurrencyCode } from "@/server/domain/money";
import { track } from "@/lib/analytics";

interface Prefs {
  country: CountryCode;
  currency: CurrencyCode;
  method: DeliveryMethodId;
  amount: number | null;
}

interface StoreValue extends Prefs {
  catalog: PublicCatalog;
  ready: boolean;
  setCountry(c: CountryCode): void;
  setCurrency(c: CurrencyCode): void;
  setMethod(m: DeliveryMethodId): void;
  setAmount(a: number | null): void;
  orderCodes: string[];
  rememberOrder(code: string): void;
}

const StoreContext = createContext<StoreValue | null>(null);
const PREFS_KEY = "ds_prefs_v1";
const ORDERS_KEY = "ds_orders_v1";
const VISIT_KEY = "ds_visited";

/** Sugiere un país por el idioma del navegador; el usuario siempre puede cambiarlo. */
function suggestCountry(): CountryCode {
  const langs = navigator.languages ?? [navigator.language];
  for (const l of langs) {
    const region = l.split("-")[1]?.toUpperCase();
    if (region === "CO" || region === "MX" || region === "PE" || region === "AR" || region === "BR") return region;
  }
  return "CO";
}

export function StoreProvider({ catalog, children }: { catalog: PublicCatalog; children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ country: "CO", currency: "COP", method: "group", amount: null });
  const [orderCodes, setOrderCodes] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Prefs>;
        const country = catalog.countries.find((c) => c.code === saved.country);
        if (country) {
          setPrefs((p) => ({
            ...p,
            country: country.code,
            currency: saved.currency && country.currencies.includes(saved.currency) ? saved.currency : country.currencies[0]!,
            method: saved.method === "gamepass" ? "gamepass" : "group",
          }));
        }
      } else {
        const c = catalog.countries.find((x) => x.code === suggestCountry());
        if (c) setPrefs((p) => ({ ...p, country: c.code, currency: c.currencies[0]! }));
      }
      const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]") as unknown;
      if (Array.isArray(orders)) setOrderCodes(orders.filter((x): x is string => typeof x === "string").slice(0, 20));
      if (localStorage.getItem(VISIT_KEY)) track("repeat_visit");
      localStorage.setItem(VISIT_KEY, "1");
    } catch {
      /* almacenamiento bloqueado: se usan los valores por defecto */
    }
    setReady(true);
  }, [catalog.countries]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ country: prefs.country, currency: prefs.currency, method: prefs.method }));
    } catch {}
  }, [prefs.country, prefs.currency, prefs.method, ready]);

  const setCountry = useCallback(
    (code: CountryCode) => {
      const c = catalog.countries.find((x) => x.code === code);
      if (!c) return;
      setPrefs((p) => ({ ...p, country: code, currency: c.currencies[0]!, amount: null }));
      track("country_changed", { country: code });
    },
    [catalog.countries],
  );

  const value = useMemo<StoreValue>(
    () => ({
      ...prefs,
      catalog,
      ready,
      setCountry,
      setCurrency: (currency) => setPrefs((p) => ({ ...p, currency, amount: null })),
      setMethod: (method) => {
        setPrefs((p) => ({ ...p, method }));
        track("delivery_method_selected", { method });
      },
      setAmount: (amount) => {
        setPrefs((p) => ({ ...p, amount }));
        if (amount) track("package_selected", { amount });
      },
      orderCodes,
      rememberOrder: (code) =>
        setOrderCodes((list) => {
          const next = [code, ...list.filter((c) => c !== code)].slice(0, 20);
          try {
            localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        }),
    }),
    [prefs, catalog, ready, setCountry, orderCodes],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error("useStore fuera de StoreProvider");
  return v;
}

export function findPrice(catalog: PublicCatalog, amount: number, method: DeliveryMethodId, currency: CurrencyCode) {
  return catalog.packages.find((p) => p.amount === amount && p.method === method && p.currency === currency) ?? null;
}
