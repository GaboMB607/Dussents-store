"use client";

import { useRef, useState } from "react";
import { BadgeCheck, Pause, Play, Star } from "lucide-react";
import type { PublicReview } from "@/server/services";
import { track } from "@/lib/analytics";
import { InfiniteMarquee, useIsMarqueeCopy } from "@/components/motion/InfiniteMarquee";
import { RevealText, StaggerContainer } from "@/components/motion/Reveal";
import { useSpotlight } from "@/components/motion/Interactive";
import { MARQUEE } from "@/lib/motion/tokens";
import { useEffect } from "react";

function Stars({ n }: { n: number }) {
  return (
    <span className="stars" role="img" aria-label={`${n} de 5 estrellas`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={14} fill="currentColor" strokeWidth={0} className={i < n ? "" : "off"} aria-hidden="true" />
      ))}
    </span>
  );
}

const dateFmt = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" });

// Avatares distintos sin fotos: un degradado plateado por persona (no hay retratos autorizados).
const AVATAR_TONES = [
  "linear-gradient(160deg,#5a5a5a,#141414)",
  "linear-gradient(160deg,#d9dbdd,#5d6064)",
  "linear-gradient(160deg,#3b3b3b,#0b0b0b)",
  "linear-gradient(200deg,#8d9094,#1c1c1c)",
  "linear-gradient(120deg,#2a2a2a,#bfc2c5)",
];

function ReviewCard({ r, i }: { r: PublicReview; i: number }) {
  const ref = useSpotlight<HTMLElement>(0);
  const copy = useIsMarqueeCopy();
  const light = i % AVATAR_TONES.length === 1 || i % AVATAR_TONES.length === 4;
  return (
    <article ref={ref} className="card review fx-tilt fx-spot" tabIndex={copy ? -1 : 0} aria-label={`Reseña de ${r.name}, ${r.rating} de 5`}>
      <div className="review__head">
        <span className="avatar" aria-hidden="true" style={{ background: AVATAR_TONES[i % AVATAR_TONES.length], color: light ? "#080808" : "#fff" }}>
          {r.name.slice(0, 2).toUpperCase()}
        </span>
        <div>
          <div className="review__name">{r.name}</div>
          <div className="review__meta">{dateFmt.format(new Date(r.createdAt))}</div>
        </div>
        <span style={{ marginLeft: "auto" }}><Stars n={r.rating} /></span>
      </div>
      <p>“{r.comment}”</p>
      <div className="review__foot">
        {r.demo && <span className="tag tag--demo">Reseña de demostración</span>}
        {r.verified && !r.demo && (
          <span className="tag tag--ok"><BadgeCheck size={14} aria-hidden="true" style={{ marginRight: 4 }} />Pedido verificado</span>
        )}
      </div>
    </article>
  );
}

export function ReviewsMarquee({ reviews }: { reviews: PublicReview[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const seen = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting && !seen.current) {
        seen.current = true;
        track("reviews_viewed");
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (reviews.length === 0) return null;
  const half = Math.ceil(reviews.length / 2);
  const a = reviews.slice(0, half);
  const b = reviews.slice(half).length ? reviews.slice(half) : a;

  return (
    <section className="reviews" id="resenas" aria-labelledby="resenas-title">
      <div className="wrap">
        <div className="section-head reviews__head" style={{ maxWidth: "none" }}>
          <div style={{ display: "grid", gap: 16, maxWidth: 680 }}>
            <RevealText id="resenas-title">La comunidad Dussets</RevealText>
            <p>Conoce las experiencias de quienes ya nos eligieron. Mientras no haya reseñas verificadas, ves ejemplos marcados como demostración.</p>
          </div>
          <button type="button" className="pause-btn" aria-pressed={userPaused} onClick={() => setUserPaused((p) => !p)}>
            {userPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            {userPaused ? "Reanudar reseñas" : "Pausar reseñas"}
          </button>
        </div>
      </div>
      {/* Las filas entran desde lados opuestos; dentro, cada una se mueve en su dirección */}
      <div ref={ref}>
        <StaggerContainer className="reviews-rows" variant="left" stagger={0.15} start="top 85%">
          <InfiniteMarquee speed={MARQUEE.reviewsA} direction="left" paused={userPaused} manualOnMobile label="Reseñas, primera fila">
            {a.map((r, i) => <ReviewCard key={r.id} r={r} i={i} />)}
          </InfiniteMarquee>
          <InfiniteMarquee speed={MARQUEE.reviewsB} direction="right" paused={userPaused} manualOnMobile label="Reseñas, segunda fila">
            {b.map((r, i) => <ReviewCard key={r.id} r={r} i={i + half} />)}
          </InfiniteMarquee>
        </StaggerContainer>
      </div>
    </section>
  );
}
