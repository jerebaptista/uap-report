"use client";

import { useMemo } from "react";

import { BlurFade } from "@/components/velora/blur-fade";
import { Globe, type GlobeArc, type GlobeMarker } from "@/components/velora/globe";
import { NumberTicker } from "@/components/velora/number-ticker";
import type { MetricsCase } from "@/domain";
import { useI18n } from "@/i18n/provider";
import { casePins } from "@/metrics/geo";

const EMPTY_ARCS: GlobeArc[] = [];
const BRAZIL_CENTER: [number, number] = [-14, -52];

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}

/**
 * Split hero for the metrics page: copy and real case counts on one side,
 * a globe of stored coordinates on the other. Stacks with the globe below
 * on small screens. Demo cities, arcs and calls to action stay out.
 */
export function HeroGlobe({ cases }: { cases: readonly MetricsCase[] }) {
  const { locale, dictionary } = useI18n();
  const copy = dictionary.metrics;
  const { pins, unknownCount } = useMemo(() => casePins(cases), [cases]);
  const markers = useMemo<GlobeMarker[]>(
    () =>
      pins.map((pin) => ({
        lat: pin.latitude,
        lng: pin.longitude,
      })),
    [pins],
  );

  return (
    <section
      aria-labelledby="metrics-hero-title"
      data-slot="hero-globe"
      className="relative isolate overflow-hidden rounded-3xl border bg-card/40 px-4 py-8 sm:px-6 sm:py-10"
    >
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 -z-10 w-full bg-radial-[at_75%_50%] from-brand/10 to-transparent to-60% lg:w-2/3"
      />

      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="max-w-xl">
          <h2
            id="metrics-hero-title"
            className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
          >
            {copy.heroTitle}
          </h2>
          <p className="mt-4 text-base text-pretty text-muted-foreground sm:text-lg">
            {copy.heroDescription}
          </p>

          <BlurFade delay={0.2}>
            <dl className="mt-8 grid grid-cols-2 gap-6 border-t pt-6">
              <div className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-sm text-muted-foreground">{copy.heroMapped}</dt>
                <dd className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  <NumberTicker locale={locale} value={pins.length} />
                </dd>
              </div>
              <div className="flex flex-col-reverse justify-end gap-1">
                <dt className="text-sm text-muted-foreground">{copy.heroMissing}</dt>
                <dd className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  <NumberTicker locale={locale} value={unknownCount} />
                </dd>
              </div>
            </dl>
          </BlurFade>
        </div>

        <BlurFade
          delay={0.2}
          direction="none"
          className="relative flex justify-center"
        >
          <Globe
            markers={markers}
            arcs={EMPTY_ARCS}
            center={BRAZIL_CENTER}
            speed={5}
            className="max-w-[min(100%,34rem)]"
            label={fill(copy.heroGlobeLabel, { count: String(pins.length) })}
            data-mapped-count={pins.length}
            data-missing-count={unknownCount}
          />
        </BlurFade>
      </div>
    </section>
  );
}
