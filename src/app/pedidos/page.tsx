import type { Metadata } from "next";
import { OrdersHome } from "@/components/commerce/OrdersHome";

export const metadata: Metadata = {
  title: "Mis pedidos",
  description: "Busca un pedido con su código DS y mira en qué paso va.",
};

export default function OrdersPage() {
  return (
    <div className="page">
      <div className="wrap">
        <div className="page__head">
          <span className="eyebrow">Mis pedidos</span>
          <h1>Tu pedido, siempre a la vista</h1>
          <p>Escribe tu código o abre uno de los pedidos hechos desde este navegador.</p>
        </div>
        <OrdersHome />
      </div>
    </div>
  );
}
