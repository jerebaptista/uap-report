"use client";

import { useEffect, useRef } from "react";
import {
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";

import { cn } from "@/lib/utils";

interface NumberTickerProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: number;
  startValue?: number;
  /** Seconds to wait after entering the viewport */
  delay?: number;
  decimalPlaces?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
}

export function NumberTicker({
  value,
  startValue = 0,
  delay = 0,
  decimalPlaces = 0,
  prefix = "",
  suffix = "",
  locale = "pt-BR",
  className,
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(startValue);
  const springValue = useSpring(motionValue, {
    damping: 60,
    stiffness: 100,
  });
  const isInView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reducedMotion = useReducedMotion();

  const format = (n: number) =>
    `${prefix}${Intl.NumberFormat(locale, {
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces,
    }).format(n)}${suffix}`;

  useEffect(() => {
    if (!isInView) return;
    if (reducedMotion) {
      // jump() on the source alone still makes the spring follow it,
      // so jump the spring too to skip the count-up entirely
      motionValue.jump(value);
      springValue.jump(value);
      return;
    }
    const timeout = setTimeout(() => motionValue.set(value), delay * 1000);
    return () => clearTimeout(timeout);
  }, [isInView, reducedMotion, motionValue, springValue, value, delay]);

  useEffect(() => {
    const write = (latest: number) => {
      if (ref.current) ref.current.textContent = format(latest);
    };
    write(springValue.get());
    return springValue.on("change", write);
    // format closes over locale, prefix, suffix and decimalPlaces
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [springValue, prefix, suffix, decimalPlaces, locale]);

  return (
    <span
      data-slot="number-ticker"
      className={cn("inline-block tabular-nums", className)}
      {...props}
    >
      <span className="sr-only">{format(value)}</span>
      <span ref={ref} aria-hidden>
        {format(startValue)}
      </span>
    </span>
  );
}
