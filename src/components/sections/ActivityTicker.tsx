"use client";

import { useEffect, useState } from "react";
import type { ActivityItem } from "@/server/services";
import { InfiniteMarquee } from "@/components/motion/InfiniteMarquee";
import { Flag } from "@/components/ui/Flag";
import { formatRobux } from "@/server/domain/money";
import { COUNTRY_NAME, relativeTime, useActivity } from "@/features/activity/useActivity";
import { MARQUEE } from "@/lib/motion/tokens";

/**
 * Cinta de pedidos completados bajo el hero. Solo pedidos reales del sistema (anonimizados);
 * los de la demo llevan la etiqueta «Demo». Sin pedidos, no se mueve ni inventa nada.
 */
export function ActivityTicker({ initial }: { initial: ActivityItem[] }) {
  const items = useActivity(initial);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <section className="ticker" aria-label="Pedidos completados recientemente">
      <div className="ticker__inner">
        <span className="ticker__label">
          <span className="live-dot" aria-hidden="true" /> Compras completadas
        </span>
        {items.length === 0 ? (
          <p className="muted" style={{ fontSize: 13.5, paddingRight: "var(--gut)" }}>
            Aún no hay pedidos completados para mostrar.
          </p>
        ) : (
          <InfiniteMarquee speed={MARQUEE.ticker} gap={12} label="Pedidos completados, en movimiento">
            {items.map((it) => (
              <span className="tick-item" key={`${it.user}-${it.at}`}>
                <span className="avatar" aria-hidden="true">{it.user.slice(0, 2).toUpperCase()}</span>
                <span>
                  <strong style={{ fontWeight: 500, color: "#fff" }}>{it.user}</strong> recibió {formatRobux(it.amount)} Robux por{" "}
                  {it.method === "group" ? "Grupo" : "Gamepass"}
                </span>
                <Flag code={it.country} size={16} />
                <span className="muted">{COUNTRY_NAME[it.country]}{mounted ? ` · ${relativeTime(it.at)}` : ""}</span>
                {it.demo && <span className="tag tag--demo">Demo</span>}
              </span>
            ))}
          </InfiniteMarquee>
        )}
      </div>
    </section>
  );
}
