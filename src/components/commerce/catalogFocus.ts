"use client";

/** Lleva al catálogo sin recargar: desplazamiento suave (instantáneo con movimiento reducido)
 *  y un aviso para que el catálogo resalte el cambio de método. */
export function goToCatalog() {
  const el = document.getElementById("paquetes");
  if (!el) return;
  const full = document.documentElement.dataset.motion === "full";
  el.scrollIntoView({ behavior: full ? "smooth" : "auto", block: "start" });
  history.replaceState(null, "", "#paquetes");
  window.dispatchEvent(new CustomEvent("catalog:focus"));
}
