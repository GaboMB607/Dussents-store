import type { Metadata } from "next";
import { isAdmin } from "@/server/security";
import { AdminLogin, AdminPanel } from "@/components/admin/AdminPanel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administración", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const ok = await isAdmin();
  return (
    <div className="page">
      <div className="wrap">
        <div className="page__head">
          <span className="eyebrow">Panel interno</span>
          <h1>Administración</h1>
          <p>Precios, pedidos, reseñas y ajustes sin tocar el código.</p>
        </div>
        {ok ? <AdminPanel /> : <AdminLogin />}
      </div>
    </div>
  );
}
