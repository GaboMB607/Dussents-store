import type { Metadata } from "next";

export const metadata: Metadata = { title: "Términos", description: "Condiciones de uso de Dussets Store en su versión de demostración." };

export default function Terms() {
  return (
    <div className="page legal-page">
      <div className="wrap">
        <div className="page__head">
          <span className="eyebrow">Legal</span>
          <h1>Términos de uso</h1>
          <p>Borrador para revisión legal. No es un texto definitivo.</p>
        </div>
        <article>
          <p>Dussets Store es una tienda independiente. No está afiliada, asociada ni respaldada por Roblox Corporation. Roblox y Robux son marcas de Roblox Corporation.</p>
          <h2>Versión de demostración</h2>
          <p>Este sitio funciona hoy en modo de demostración. Los pedidos y los pagos son simulados: no se cobra dinero y no se entregan Robux. Las ventas reales permanecen desactivadas hasta confirmar que la operación está autorizada por Roblox y que los medios de pago están contratados.</p>
          <h2>Reglas de Roblox</h2>
          <p>Los Robux están sujetos a los Términos de uso de Roblox. Roblox restringe el intercambio de Robux por dinero fuera de sus programas autorizados y puede cambiar sus reglas en cualquier momento. Léelos antes de comprar.</p>
          <h2>Tu cuenta</h2>
          <p>Nunca pedimos tu contraseña de Roblox, códigos de verificación ni cookies de sesión. Solo tu nombre de usuario.</p>
          <h2>Plazos</h2>
          <p>Por Grupo, la entrega estimada es de 14 a 15 días. Por Gamepass, Roblox muestra los Robux como pendientes durante 5 días. El estado de cada pedido se consulta con su código.</p>
          <h2>Menores de edad</h2>
          <p>Si eres menor de edad, usa la tienda con permiso y acompañamiento de un adulto responsable.</p>
        </article>
      </div>
    </div>
  );
}
