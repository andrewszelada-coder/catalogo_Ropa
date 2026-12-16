"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { subscribeToPoleras } from "@/lib/polerasService";
import { Polera, TODAS_TALLAS, Talla } from "@/types/polera";
import ProductCard from "@/components/ProductCard";
import { Search, SlidersHorizontal, ShoppingBag, Lock, RotateCcw } from "lucide-react";

const COLORES_OPCIONALES = [
  "Negro",
  "Blanco",
  "Gris",
  "Azul",
  "Rojo",
  "Verde",
  "Beige",
  "Café",
];

export default function CatalogPage() {
  const [poleras, setPoleras] = useState<Polera[]>([]);
  const [loading, setLoading] = useState(true);
  const [brandFilter, setBrandFilter] = useState<string>("Todas");
  const [cutFilter, setCutFilter] = useState<string>("Todos");
  const [sizeFilter, setSizeFilter] = useState<string>("Todas");
  const [modelFilter, setModelFilter] = useState<string>("Todos");
  const [colorFilter, setColorFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToPoleras(
      (items) => {
        setPoleras(items);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Vista comprador: ÚNICAMENTE disponible === true y stock > 0
  const availablePoleras = useMemo(() => {
    return poleras.filter((p) => p.disponible === true && p.stock > 0);
  }, [poleras]);

  const availableModels = useMemo(() => {
    const names = Array.from(new Set(availablePoleras.map((p) => p.nombre)));
    return names.sort((a, b) => a.localeCompare(b));
  }, [availablePoleras]);

  const hasActiveFilters =
    brandFilter !== "Todas" ||
    cutFilter !== "Todos" ||
    sizeFilter !== "Todas" ||
    modelFilter !== "Todos" ||
    colorFilter !== "" ||
    searchQuery.trim() !== "";

  const clearFilters = () => {
    setBrandFilter("Todas");
    setCutFilter("Todos");
    setSizeFilter("Todas");
    setModelFilter("Todos");
    setColorFilter("");
    setSearchQuery("");
  };

  const filteredPoleras = useMemo(() => {
    return availablePoleras.filter((p) => {
      const matchesBrand =
        brandFilter === "Todas" ||
        p.marca.toLowerCase() === brandFilter.toLowerCase();
      const matchesCut = cutFilter === "Todos" || p.corte === cutFilter;
      const matchesSize =
        sizeFilter === "Todas" || p.tallas.includes(sizeFilter as Talla);
      const matchesModel =
        modelFilter === "Todos" || p.nombre === modelFilter;
      const matchesColor =
        !colorFilter ||
        `${p.nombre} ${p.descripcion}`
          .toLowerCase()
          .includes(colorFilter.toLowerCase());
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        p.marca.toLowerCase().includes(q) ||
        p.descripcion.toLowerCase().includes(q);
      return (
        matchesBrand &&
        matchesCut &&
        matchesSize &&
        matchesModel &&
        matchesColor &&
        matchesSearch
      );
    });
  }, [
    availablePoleras,
    brandFilter,
    cutFilter,
    sizeFilter,
    modelFilter,
    colorFilter,
    searchQuery,
  ]);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-zinc-900 sm:text-lg">
                Catálogo Urbano &amp; Sport
              </h1>
              <p className="text-[11px] font-medium text-zinc-500">
                Poleras originales • Envíos a toda Bolivia
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">

        {/* Buscador y Filtros */}
        <section className="mb-6 space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por modelo, color o marca..."
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm text-zinc-900 outline-none transition focus:border-zinc-900 focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Filtro por Marca */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 flex items-center gap-1 text-xs font-semibold text-zinc-500">
                <SlidersHorizontal className="h-3.5 w-3.5" /> Marca:
              </span>
              {["Todas", "Puma", "Calvin Klein Jeans"].map((marca) => (
                <button
                  key={marca}
                  type="button"
                  onClick={() => setBrandFilter(marca)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    brandFilter === marca
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                >
                  {marca}
                </button>
              ))}
            </div>

            {/* Filtro por Corte */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-zinc-500">
                Corte:
              </span>
              {["Todos", "Boxy / Oversize", "Regular / Clásico"].map((corte) => (
                <button
                  key={corte}
                  type="button"
                  onClick={() => setCutFilter(corte)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    cutFilter === corte
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                >
                  {corte}
                </button>
              ))}
            </div>
          </div>

          {/* Filtros principales (Talla, Modelo) y opcional (Color) */}
          <div className="flex flex-col gap-3 border-t border-zinc-100 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            {/* Filtro por Talla */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-zinc-500">
                Talla:
              </span>
              {["Todas", ...TODAS_TALLAS].map((talla) => (
                <button
                  key={talla}
                  type="button"
                  onClick={() => setSizeFilter(talla)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    sizeFilter === talla
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                >
                  {talla}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filtro por Modelo */}
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="model-filter"
                  className="text-xs font-semibold text-zinc-500"
                >
                  Modelo:
                </label>
                <select
                  id="model-filter"
                  value={modelFilter}
                  onChange={(e) => setModelFilter(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 outline-none transition focus:border-zinc-900 focus:bg-white"
                >
                  <option value="Todos">Todos los modelos</option>
                  {availableModels.map((modelo) => (
                    <option key={modelo} value={modelo}>
                      {modelo}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filtro por Color (opcional) */}
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="color-filter"
                  className="text-xs font-semibold text-zinc-500"
                >
                  Color (opcional):
                </label>
                <select
                  id="color-filter"
                  value={colorFilter}
                  onChange={(e) => setColorFilter(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 outline-none transition focus:border-zinc-900 focus:bg-white"
                >
                  <option value="">Cualquier color</option>
                  {COLORES_OPCIONALES.map((color) => (
                    <option key={color} value={color}>
                      {color}
                    </option>
                  ))}
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Grid de Productos */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-2xl border border-zinc-200 bg-white"
              />
            ))}
          </div>
        ) : filteredPoleras.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
            <p className="text-base font-semibold text-zinc-700">
              No hay poleras disponibles con esos filtros.
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Prueba limpiando el buscador o cambiando la talla, modelo, color, marca o corte.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPoleras.map((polera) => (
              <ProductCard key={polera.id} polera={polera} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
