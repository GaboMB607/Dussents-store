"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, Menu, ShoppingBag, X } from "lucide-react";
import { Brand } from "./Brand";
import { Flag } from "@/components/ui/Flag";
import { findPrice, useStore } from "@/features/store/StoreProvider";
import { MagneticButton, ScrollProgress } from "@/components/motion/Interactive";
import { BEZIER, DUR } from "@/lib/motion/tokens";
import { formatMoney, formatRobux } from "@/server/domain/money";

/** Carrito: muestra el paquete elegido y el total antes de ir al pago. */
function CartButton() {
  const { catalog, amount, method, currency } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const price = amount ? findPrice(catalog, amount, method, currency) : null;
  const methodName = catalog.deliveryMethods.find((m) => m.id === method)?.name;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="cart-wrap" ref={ref}>
      <button
        type="button"
        className="nav__icon"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={amount ? "Carrito: 1 paquete elegido" : "Carrito vacío"}
        onClick={() => setOpen((o) => !o)}
      >
        <ShoppingBag size={19} aria-hidden="true" />
        {amount ? <span className="nav__badge" key={`${amount}-${method}`} aria-hidden="true">1</span> : null}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="cart-pop"
            role="dialog"
            aria-label="Tu carrito"
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: DUR.micro, ease: BEZIER.out } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
            style={{ transformOrigin: "top right" }}
          >
            {amount && price?.priceMinor != null ? (
              <>
                <strong style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 20 }}>{formatRobux(amount)} Robux</strong>
                <dl>
                  <div><dt>Método</dt><dd>{methodName}</dd></div>
                  <div><dt>Total</dt><dd>{formatMoney(price.priceMinor, currency)}</dd></div>
                </dl>
                <Link href={`/checkout?amount=${amount}&method=${method}`} className="btn btn--primary" onClick={() => setOpen(false)}>
                  Ir al pago <ArrowRight size={16} className="arrow" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <p style={{ color: "#d4d4d8" }}>Aún no eliges un paquete.</p>
                <Link href="/#paquetes" className="btn btn--secondary" onClick={() => setOpen(false)}>Ver paquetes</Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const LINKS = [
  { href: "/#inicio", label: "Inicio", id: "inicio" },
  { href: "/#paquetes", label: "Robux", id: "paquetes" },
  { href: "/#como-funciona", label: "Cómo funciona", id: "como-funciona" },
  { href: "/#resenas", label: "Reseñas", id: "resenas" },
  { href: "/#preguntas", label: "Preguntas", id: "preguntas" },
];

export function Navbar() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const { catalog, country, setCountry } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("inicio");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Indicador de sección activa ligado al scroll (sin recalcular layout: IntersectionObserver).
  useEffect(() => {
    if (!onHome) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const l of LINKS) {
      const el = document.getElementById(l.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [onHome]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = catalog.countries.find((c) => c.code === country)!;

  return (
    <>
      <header className="nav" data-scrolled={scrolled || open} data-solid={!onHome}>
        <div className="wrap">
          <a className="skip-link" href="#contenido">Saltar al contenido</a>
          <Brand />
          <nav aria-label="Principal">
            <ul className="nav__links">
              {LINKS.map((l) => (
                <li key={l.id}>
                  {onHome && active === l.id && <motion.span layoutId="nav-pill" className="nav__pill" transition={{ duration: DUR.component, ease: BEZIER.out }} />}
                  <Link href={l.href} aria-current={onHome && active === l.id ? "true" : undefined}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="nav__tools">
            <div className="country-select" ref={menuRef}>
              <button
                type="button"
                className="country-select__btn"
                aria-haspopup="menu"
                aria-expanded={menu}
                aria-label={`País y moneda: ${current.name}, ${current.currencies.join(" / ")}`}
                onClick={() => setMenu((m) => !m)}
              >
                <Flag code={current.code} />
                {current.currencies[0]}
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              <AnimatePresence>
              {menu && (
                <motion.ul
                  className="country-select__menu"
                  role="menu"
                  aria-label="Elige tu país"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: DUR.micro, ease: BEZIER.out } }}
                  exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                  style={{ transformOrigin: "top right" }}
                >
                  {catalog.countries.map((c) => (
                    <li key={c.code} role="none">
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={c.code === country}
                        onClick={() => {
                          setCountry(c.code);
                          setMenu(false);
                        }}
                      >
                        <Flag code={c.code} /> {c.name}
                        <small>{c.currencies.join(" / ")}</small>
                      </button>
                    </li>
                  ))}
                </motion.ul>
              )}
              </AnimatePresence>
            </div>
            <Link href="/pedidos" className="nav__text-link nav__orders">Mis pedidos</Link>
            <CartButton />
            <MagneticButton><Link href="/#paquetes" className="btn btn--primary">Comprar Robux</Link></MagneticButton>
            <button
              type="button"
              className="nav__icon nav__toggle"
              aria-expanded={open}
              aria-controls="menu-movil"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
        {onHome && <ScrollProgress />}
      </header>

      <AnimatePresence>
      {open && (
        <motion.div
          className="sheet"
          id="menu-movil"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0, transition: { duration: DUR.component, ease: BEZIER.out } }}
          exit={{ opacity: 0, y: -8, transition: { duration: DUR.micro } }}
          onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        >
          <nav aria-label="Menú móvil">
            <ul>
              {LINKS.map((l) => (
                <li key={l.id}><Link href={l.href}>{l.label}</Link></li>
              ))}
              <li><Link href="/pedidos">Mis pedidos</Link></li>
            </ul>
          </nav>
          <div>
            <p className="muted" style={{ fontSize: 14, marginBottom: 8 }}>País y moneda</p>
            <div className="country-list">
              {catalog.countries.map((c) => (
                <button key={c.code} type="button" aria-pressed={c.code === country} onClick={() => setCountry(c.code)}>
                  <Flag code={c.code} /> {c.name}
                </button>
              ))}
            </div>
          </div>
          <Link href="/#paquetes" className="btn btn--primary" style={{ width: "100%" }}>Comprar Robux</Link>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
