"use client";

import { useEffect, useRef, useState } from "react";

interface BlurTextProps {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  animateBy?: "words" | "letters";
}

/**
 * React Bits-style BlurText entrance animation.
 * Reveals words or letters sequentially from blurred/offset to crisp with ease-out timing.
 */
export function BlurText({
  text,
  className = "",
  wordClassName = "",
  delay = 45,
  animateBy = "words",
}: BlurTextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const units = animateBy === "words" ? text.split(" ") : text.split("");

  return (
    <span ref={ref} className={`inline-flex flex-wrap justify-center gap-x-[0.28em] ${className}`}>
      {units.map((unit, index) => (
        <span
          key={`${unit}-${index}`}
          style={{
            transitionProperty: "opacity, filter, transform",
            transitionDuration: "520ms",
            transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
            transitionDelay: `${index * delay}ms`,
            opacity: visible ? 1 : 0,
            filter: visible ? "blur(0px)" : "blur(8px)",
            transform: visible ? "translateY(0px)" : "translateY(10px)",
          }}
          className={`inline-block ${wordClassName}`}
        >
          {unit === " " ? "\u00A0" : unit}
        </span>
      ))}
    </span>
  );
}
