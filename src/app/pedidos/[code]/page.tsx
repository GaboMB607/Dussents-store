import type { Metadata } from "next";
import Link from "next/link";
import { getOrderByCode } from "@/server/services";
import { OrderTracker } from "@/components/commerce/OrderTracker";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Estado del pedido", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const order = /^DS-[A-Z0-9]{6}$/i.test(code) ? await getOrderByCode(code) : null;
  return (
    <div className="page">
      <div className="wrap">
        {order ? (
          <OrderTracker initial={order} />
        ) : (
          <div className="empty">
            <h1 style={{ fontSize: 36 }}>No encontramos ese pedido</h1>
            <p>Revisa el código. Tiene la forma DS-4K9P2Q y aparece al crear el pedido.</p>
            <Link href="/pedidos" className="btn btn--secondary">Buscar otro pedido</Link>
          </div>
        )}
      </div>
    </div>
  );
}
