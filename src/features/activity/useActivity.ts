"use client";

import { useEffect, useState } from "react";
import type { ActivityItem } from "@/server/services";

// Una sola consulta compartida cada 30 s para la cinta y la tabla, solo con la pestaña visible.
let current: ActivityItem[] | null = null;
const listeners = new Set<(items: ActivityItem[]) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

async function load() {
  if (document.hidden) return;
  try {
    const r = await fetch("/api/activity", { cache: "no-store" });
    if (!r.ok) return;
    current = ((await r.json()) as { items: ActivityItem[] }).items;
    listeners.forEach((l) => l(current!));
  } catch {
    /* sin conexión: se conserva lo último */
  }
}

export function useActivity(initial: ActivityItem[]): ActivityItem[] {
  const [items, setItems] = useState<ActivityItem[]>(current ?? initial);
  useEffect(() => {
    current ??= initial;
    listeners.add(setItems);
    timer ??= setInterval(load, 30_000);
    return () => {
      listeners.delete(setItems);
      if (!listeners.size && timer) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, [initial]);
  return items;
}

const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
export function relativeTime(iso: string): string {
  const diff = (Date.parse(iso) - Date.now()) / 1000;
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export const COUNTRY_NAME: Record<string, string> = { CO: "Colombia", MX: "México", PE: "Perú", AR: "Argentina", BR: "Brasil", GL: "Global" };
