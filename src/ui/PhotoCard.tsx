"use client";

import { useRef, useState } from "react";
import { computePhotoObjectFit } from "@/lib/photoFit";

interface PhotoCardProps {
  src: string;
  alt: string;
  caption?: string;
  /** Pastilla blanca abajo a la izquierda con un dato de la Hoja de Hechos (solo en Recuerdo del día) */
  badge?: string;
  /** En sesión usa alto fijo de 250 px (sección 2.1) */
  sessionFrame?: boolean;
  className?: string;
}

/**
 * Tarjeta de foto (Actualización 02, secciones 2.1 y 2.2):
 * Alto 250 px en sesión, radio 28, sombra suave única permitida.
 * Regla de encuadre: cover solo si se pierde < 12 % de la imagen; si no, contain sobre --paper.
 */
export function PhotoCard({
  src,
  alt,
  caption,
  badge,
  sessionFrame = true,
  className = "",
}: PhotoCardProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [fitMode, setFitMode] = useState<"cover" | "contain">("contain");

  function handleImageLoad(event: React.SyntheticEvent<HTMLImageElement>) {
    const img = event.currentTarget;
    const frame = frameRef.current;
    const frameW = frame?.clientWidth || 342;
    const frameH = frame?.clientHeight || 250;
    const nextFit = computePhotoObjectFit(
      img.naturalWidth,
      img.naturalHeight,
      frameW,
      frameH,
    );
    setFitMode(nextFit);
  }

  return (
    <figure className={`m-0 flex w-full flex-col gap-3 ${className}`.trim()}>
      <div
        ref={frameRef}
        className={`relative overflow-hidden rounded-[var(--radius-photo)] border border-line bg-paper shadow-[var(--shadow-photo)] ${
          sessionFrame ? "h-[250px]" : "max-h-[420px]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          onLoad={handleImageLoad}
          className={`block h-full w-full bg-paper ${
            fitMode === "cover" ? "object-cover" : "object-contain"
          }`}
        />

        {badge && (
          <span className="absolute bottom-3 left-3 rounded-full bg-surface px-4 py-1.5 text-[calc(15px*var(--text-scale))] font-semibold leading-snug text-ink shadow-xs">
            {badge}
          </span>
        )}
      </div>

      {caption && (
        <figcaption className="text-[var(--text-support-size)] leading-[var(--text-support-leading)] text-ink-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
