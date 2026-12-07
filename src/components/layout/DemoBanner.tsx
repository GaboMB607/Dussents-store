/** Aviso de modo demostración, en el flujo de la página (no flota sobre el contenido). */
export function DemoBanner() {
  return (
    <div className="demo-banner" role="note">
      <div className="wrap">
        <span className="tag tag--demo">Demo</span>
        <span>Versión de demostración: los pedidos y pagos son simulados. No se cobra dinero ni se entregan Robux.</span>
      </div>
    </div>
  );
}
