"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Cifra que rueda como un odómetro al entrar en pantalla (momento "counter-rolls" de tasteskill).
 * En reposo, antes y después, se muestra el texto real; las tiras de dígitos solo existen mientras gira.
 */
export function CounterRoll({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"rest" | "reset" | "roll" | "done">("rest");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      setPhase("reset");
      requestAnimationFrame(() => requestAnimationFrame(() => setPhase("roll")));
      setTimeout(() => setPhase("done"), 2600);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const rolling = phase === "reset" || phase === "roll";
  const chars = [...value];
  const total = chars.filter((c) => /\d/.test(c)).length;
  let pos = 0;

  return (
    <span ref={ref} style={{ display: "inline-flex", fontVariantNumeric: "tabular-nums" }}>
      {!rolling ? (
        value
      ) : (
        <>
          <span className="visually-hidden">{value}</span>
          {chars.map((c, i) => {
            if (!/\d/.test(c)) return <span key={i} aria-hidden="true">{c}</span>;
            const p = pos++;
            const d = Number(c);
            const steps = (1 + (total - p)) * 10 + d; // la derecha gira más
            const y = phase === "reset" ? d : steps;
            return (
              <span key={i} aria-hidden="true" style={{ display: "inline-block", height: "1.1em", lineHeight: 1.1, overflow: "hidden" }}>
                <span
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    transform: `translateY(-${y * 1.1}em)`,
                    transition: phase === "roll" ? `transform ${1.1 + (total - p) * 0.12}s cubic-bezier(.2,.7,.2,1)` : "none",
                  }}
                >
                  {Array.from({ length: steps + 1 }, (_, k) => (
                    <span key={k} style={{ height: "1.1em" }}>{k % 10}</span>
                  ))}
                </span>
              </span>
            );
          })}
        </>
      )}
    </span>
  );
}
