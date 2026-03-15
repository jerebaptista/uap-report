"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface RelatoImageItem {
  src: string;
  caption: string;
}

export function RelatoImagesGrid({ images }: { images: RelatoImageItem[] }) {
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const open = (i: number) => setLightboxIndex(i);
  const close = () => setLightboxIndex(null);
  const count = images.length;
  const goPrev = () => setLightboxIndex((i) => (i === null ? null : i <= 0 ? count - 1 : i - 1));
  const goNext = () => setLightboxIndex((i) => (i === null ? null : i >= count - 1 ? 0 : i + 1));

  React.useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex]);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {images.map((img, i) => (
          <button
            key={i}
            type="button"
            onClick={() => open(i)}
            className="w-full rounded-lg overflow-hidden border bg-muted/30 block text-left group relative"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.src}
                alt={img.caption || `Imagem ${i + 1}`}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
              {/* Overlay com legenda no hover */}
              <div
                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end p-3"
                aria-hidden
              >
                {img.caption ? (
                  <p className="text-sm text-white line-clamp-3">{img.caption}</p>
                ) : (
                  <span className="text-sm text-white/80">Clique para ampliar</span>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox: backdrop clicável fecha; conteúdo (imagem + setas) não propaga o clique */}
      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização da imagem"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 md:p-8 bg-black/95 cursor-pointer"
          onClick={close}
        >
          {/* Conteúdo: setas ao lado da imagem; acompanham o redimensionamento; em mobile ficam mais próximas do centro */}
          <div
            className="relative flex flex-col items-center max-w-[95vw] cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center w-full gap-2 sm:gap-4 md:gap-6 lg:gap-8">
              {count > 1 ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); goPrev(); }}
                  className="flex-shrink-0 p-2 rounded-full text-white/90 hover:bg-white/20 hover:text-white transition-colors touch-manipulation"
                  aria-label="Imagem anterior"
                >
                  <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12" />
                </button>
              ) : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[lightboxIndex]!.src}
                alt={images[lightboxIndex]!.caption || `Imagem ${lightboxIndex + 1}`}
                className="max-w-full max-h-[70vh] w-auto h-auto object-contain rounded-lg flex-shrink min-w-0"
              />
              {count > 1 ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); goNext(); }}
                  className="flex-shrink-0 p-2 rounded-full text-white/90 hover:bg-white/20 hover:text-white transition-colors touch-manipulation"
                  aria-label="Próxima imagem"
                >
                  <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12" />
                </button>
              ) : null}
            </div>
            {images[lightboxIndex]!.caption && (
              <p className="mt-4 text-sm md:text-base text-white/90 text-center max-w-2xl">
                {images[lightboxIndex]!.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
