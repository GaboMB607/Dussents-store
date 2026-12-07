"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Radio } from "lucide-react";
import type { ActivityItem } from "@/server/services";
import { Flag } from "@/components/ui/Flag";
import { formatRobux } from "@/server/domain/money";
import { COUNTRY_NAME as COUNTRY, relativeTime as relative, useActivity } from "@/features/activity/useActivity";
import { RevealText, StaggerContainer } from "@/components/motion/Reveal";

/** Pedidos completados reales y anonimizados. Se actualiza cada 30 s mientras la pestaña está visible. */
export function RecentTransactions({ initial }: { initial: ActivityItem[] }) {
  const items = useActivity(initial);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <section className="activity" id="actividad" aria-labelledby="actividad-title">
      <div className="wrap">
        <div className="section-head">
          <span className="eyebrow"><Radio size={14} aria-hidden="true" /> Se actualiza cada 30 segundos</span>
          <RevealText id="actividad-title">Actividad de la comunidad</RevealText>
          <p>Pedidos completados, sin nombres completos ni datos de pago.</p>
        </div>
        <StaggerContainer variant="clip">
        {items.length === 0 ? (
          <div className="empty">
            <h3>Aún no hay pedidos completados</h3>
            <p>
              Aquí aparecerán los pedidos que se completen, con el usuario abreviado. No mostramos compras
              inventadas para aparentar movimiento.
            </p>
            <Link href="#paquetes" className="btn btn--secondary">Ver paquetes</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <caption className="visually-hidden">Últimos pedidos completados</caption>
              <thead>
                <tr>
                  <th scope="col">Usuario</th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">País</th>
                  <th scope="col">Método de entrega</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Hace</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={`${it.user}-${it.at}-${i}`}>
                    <td>
                      <span className="cell-user">
                        <span className="avatar" aria-hidden="true">{it.user.slice(0, 2).toUpperCase()}</span>
                        {it.user}
                        {it.demo && <span className="tag tag--demo">Demo</span>}
                      </span>
                    </td>
                    <td>{formatRobux(it.amount)} Robux</td>
                    <td><span className="cell-user"><Flag code={it.country} size={18} /> {COUNTRY[it.country]}</span></td>
                    <td>{it.method === "group" ? "Grupo" : "Gamepass"}</td>
                    <td><span className="status status--ok"><CheckCircle2 size={14} aria-hidden="true" /> Completado</span></td>
                    <td className="muted">{mounted ? relative(it.at) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </StaggerContainer>
        {items.length > 0 && (
          <div className="btn-row" style={{ marginTop: 32 }}>
            <Link href="#paquetes" className="btn btn--secondary">Ver paquetes</Link>
          </div>
        )}
      </div>
    </section>
  );
}
