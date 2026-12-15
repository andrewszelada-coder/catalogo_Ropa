"use client";

import React, { useState, useMemo } from "react";
import { Polera, Talla } from "@/types/polera";
import {
  ChevronLeft,
  ChevronRight,
  X,
  MessageCircle,
  ZoomIn,
  Shirt,
} from "lucide-react";

interface ProductCardProps {
  polera: Polera;
}

export default function ProductCard({ polera }: ProductCardProps) {
  const orderedPhotos = useMemo(() => {
    const fotos = polera.fotos || [];
    return [...fotos].sort((a, b) => {
      if (a.esPortada && !b.esPortada) return -1;
      if (!a.esPortada && b.esPortada) return 1;
      return a.orden - b.orden;
    });
  }, [polera.fotos]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<Talla | null>(
    polera.tallas && polera.tallas.length > 0 ? polera.tallas[0] : null
  );
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const currentPhoto = orderedPhotos[activeIndex] || null;

  const fitLabel =
    polera.corte === "Boxy / Oversize"
      ? "Corte Boxy / Oversize (holgado, hombros caídos)"
      : "Corte Regular / Clásico (calce recto tradicional)";

  const whatsappNumber =
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "59170000000";

  const handleWhatsAppOrder = () => {
    const tallaTexto = selectedSize ? selectedSize : "Por confirmar";
    const mensaje = `¡Hola! Me interesa pedir la siguiente polera de Catálogo Urbano & Sport:\n\n• *Producto:* ${polera.nombre}\n• *Marca:* ${polera.marca}\n• *Talla:* ${tallaTexto}\n• *Precio:* ${polera.precio} Bs.\n\n¿Tienen disponibilidad para envío?`;
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      mensaje
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const prevPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (orderedPhotos.length <= 1) return;
    setActiveIndex((prev) =>
      prev === 0 ? orderedPhotos.length - 1 : prev - 1
    );
  };

  const nextPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (orderedPhotos.length <= 1) return;
    setActiveIndex((prev) =>
      prev === orderedPhotos.length - 1 ? 0 : prev + 1
    );
  };

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all hover:shadow-md">
        {/* Galería principal */}
        <div
          className="relative aspect-[4/5] w-full cursor-pointer overflow-hidden bg-zinc-100"
          onClick={() => currentPhoto && setLightboxOpen(true)}
        >
          {currentPhoto ? (
            <>
              <img
                src={currentPhoto.url}
                alt={`${polera.nombre} - ${currentPhoto.etiqueta}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                {currentPhoto.etiqueta}
              </span>
              <span className="absolute right-3 top-3 rounded-full bg-white/85 p-1.5 text-zinc-800 shadow-sm backdrop-blur-sm">
                <ZoomIn className="h-4 w-4" />
              </span>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-zinc-400">
              <Shirt className="h-12 w-12 stroke-[1.5]" />
              <span className="text-xs font-medium">Sin foto aún</span>
            </div>
          )}

          {orderedPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Foto anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-zinc-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Siguiente foto"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-zinc-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Miniaturas clicables */}
        {orderedPhotos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto border-b border-zinc-100 bg-zinc-50/70 px-3 py-2">
            {orderedPhotos.map((foto, idx) => (
              <button
                key={foto.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                  idx === activeIndex
                    ? "border-zinc-900 ring-1 ring-zinc-900"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <img
                  src={foto.url}
                  alt={foto.etiqueta}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* Información del producto */}
        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {polera.marca}
              </span>
              <span className="text-lg font-extrabold text-zinc-900">
                {polera.precio} Bs.
              </span>
            </div>

            <h2 className="text-base font-bold leading-snug text-zinc-900">
              {polera.nombre}
            </h2>

            {/* Etiqueta clara de calce */}
            <div className="mt-2">
              <span
                className={`inline-block rounded-md px-2.5 py-1 text-xs font-medium ${
                  polera.corte === "Boxy / Oversize"
                    ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                    : "bg-sky-50 text-sky-800 ring-1 ring-sky-200"
                }`}
              >
                {fitLabel}
              </span>
            </div>

            {polera.descripcion && (
              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
                {polera.descripcion}
              </p>
            )}
          </div>

          {/* Tallas seleccionables y botón WhatsApp */}
          <div className="mt-4 space-y-3 pt-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Talla disponible:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {polera.tallas.map((talla) => (
                  <button
                    key={talla}
                    type="button"
                    onClick={() => setSelectedSize(talla)}
                    className={`min-w-[2.25rem] rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      selectedSize === talla
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
                    }`}
                  >
                    {talla}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleWhatsAppOrder}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <MessageCircle className="h-4 w-4" />
              Pedir por WhatsApp
            </button>
          </div>
        </div>
      </article>

      {/* Lightbox */}
      {lightboxOpen && currentPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Cerrar vista ampliada"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white transition hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>

          {orderedPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Foto anterior"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/25"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Siguiente foto"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/25"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="relative max-h-[85vh] max-w-3xl overflow-hidden rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={currentPhoto.url}
              alt={`${polera.nombre} - ${currentPhoto.etiqueta}`}
              className="max-h-[80vh] w-auto object-contain"
            />
            <div className="mt-2 text-center text-sm font-medium text-white/90">
              {polera.nombre} • {currentPhoto.etiqueta} ({activeIndex + 1}/
              {orderedPhotos.length})
            </div>
          </div>
        </div>
      )}
    </>
  );
}
