import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacidad", description: "Qué datos guarda Dussets Store, para qué y cuánto tiempo." };

export default function Privacy() {
  return (
    <div className="page legal-page">
      <div className="wrap">
        <div className="page__head">
          <span className="eyebrow">Legal</span>
          <h1>Política de privacidad</h1>
          <p>Borrador para revisión legal. No es un texto definitivo.</p>
        </div>
        <article>
          <h2>Qué guardamos</h2>
          <p>Para cada pedido: tu usuario de Roblox, el paquete, el método, el país, la moneda, el importe, el método de pago elegido y, si lo escribes, un correo para avisos. No guardamos contraseñas, códigos ni cookies de Roblox, ni datos de tarjetas.</p>
          <h2>Qué mostramos</h2>
          <p>En la actividad pública solo aparecen pedidos completados con el usuario abreviado (por ejemplo «ma*****»), la cantidad, el país y el método. Nunca correos, nombres completos ni datos de pago.</p>
          <h2>En tu navegador</h2>
          <p>Guardamos en tu navegador tu país preferido y los códigos de tus pedidos, para que veas tu historial sin registrarte. Puedes borrarlos limpiando los datos del sitio.</p>
          <h2>Analítica</h2>
          <p>Contamos eventos anónimos de uso (por ejemplo, «paquete elegido») sin cookies de seguimiento ni datos personales.</p>
          <h2>Tus derechos</h2>
          <p>Puedes pedir acceso, corrección o eliminación de los datos de tus pedidos escribiendo a soporte con tu código.</p>
        </article>
      </div>
    </div>
  );
}
