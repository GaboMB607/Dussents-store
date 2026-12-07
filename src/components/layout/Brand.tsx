import Link from "next/link";

// MARCA PROVISIONAL: Dussets debe entregar su logo original en SVG (public/brand/logo.svg).
// Cuando exista, reemplaza este marcado por <img src="/brand/logo.svg" alt="Dussets Store">
// sin alterar proporciones. Este cubo y el texto son solo un sustituto tipográfico.
export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="Dussets Store, inicio">
      <svg className="brand__mark" viewBox="0 0 40 40" aria-hidden="true">
        <defs>
          <linearGradient id="bm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#8d9094" />
          </linearGradient>
        </defs>
        <path d="M20 3 35 11.5v17L20 37 5 28.5v-17Z" fill="none" stroke="url(#bm)" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M5 11.5 20 20l15-8.5M20 20v17" fill="none" stroke="url(#bm)" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M12.5 15.8 20 20l7.5-4.2" fill="none" stroke="#bfc2c5" strokeWidth="1.2" opacity=".6" />
      </svg>
      <span className="brand__name">
        DUSSETS<small>STORE</small>
      </span>
    </Link>
  );
}
