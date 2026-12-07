import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "@/components/commerce/Checkout";

export const metadata: Metadata = {
  title: "Pago",
  description: "Revisa tu paquete de Robux, escribe tu usuario de Roblox y elige cómo pagar.",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="page">
      <div className="wrap">
        <div className="page__head">
          <span className="eyebrow">Pago</span>
          <h1>Completa tu pedido</h1>
          <p>Sin registro. Solo tu usuario de Roblox; nunca tu contraseña.</p>
        </div>
        <Suspense>
          <Checkout />
        </Suspense>
      </div>
    </div>
  );
}
