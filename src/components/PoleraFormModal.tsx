"use client";

import React, { useState, useRef } from "react";
import {
  Polera,
  PoleraFoto,
  Corte,
  Talla,
  EtiquetaFoto,
  TODAS_TALLAS,
  ETIQUETAS_FOTO,
  CORTES,
  MARCAS_PREDEFINIDAS,
} from "@/types/polera";
import {
  createPolera,
  updatePolera,
  uploadPoleraPhoto,
  deletePoleraPhoto,
} from "@/lib/polerasService";
import {
  X,
  Upload,
  Star,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
} from "lucide-react";

interface PoleraFormModalProps {
  polera?: Polera | null;
  onClose: () => void;
}

export default function PoleraFormModal({
  polera,
  onClose,
}: PoleraFormModalProps) {
  const isEditing = Boolean(polera);

  const [sku, setSku] = useState(polera?.sku || "");
  const [nombre, setNombre] = useState(polera?.nombre || "");
  const [marca, setMarca] = useState(polera?.marca || "Puma");
  const [corte, setCorte] = useState<Corte>(
    polera?.corte || "Regular / Clásico"
  );
  const [precio, setPrecio] = useState<number>(polera?.precio ?? 180);
  const [costo, setCosto] = useState<number>(polera?.costo ?? 100);
  const [stock, setStock] = useState<number>(polera?.stock ?? 1);
  const [tallas, setTallas] = useState<Talla[]>(polera?.tallas || ["M", "L"]);
  const [descripcion, setDescripcion] = useState(polera?.descripcion || "");
  const [disponible, setDisponible] = useState<boolean>(
    polera?.disponible ?? true
  );
  const [fotos, setFotos] = useState<PoleraFoto[]>(
    polera?.fotos ? [...polera.fotos].sort((a, b) => a.orden - b.orden) : []
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ID temporal para agrupar fotos en Storage si es una polera nueva
  const [tempId] = useState(
    () => polera?.id || `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  );

  const toggleTalla = (t: Talla) => {
    setTallas((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]
    );
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);

    try {
      const validFiles = Array.from(files).filter((f) =>
        ["image/jpeg", "image/png", "image/webp"].includes(f.type)
      );

      if (validFiles.length === 0) {
        setError("Solo se permiten imágenes .jpg, .png o .webp");
        setUploading(false);
        return;
      }

      const uploaded: PoleraFoto[] = [];
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const { url, storagePath } = await uploadPoleraPhoto(tempId, file);
        uploaded.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          storagePath,
          etiqueta: "Frente",
          esPortada: fotos.length === 0 && i === 0,
          orden: fotos.length + i,
        });
      }

      setFotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      console.error(err);
      const detail = err instanceof Error ? err.message : String(err);
      setError(`Error al comprimir o subir una de las imágenes: ${detail}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSetPortada = (id: string) => {
    setFotos((prev) =>
      prev.map((f) => ({ ...f, esPortada: f.id === id }))
    );
  };

  const handleChangeEtiqueta = (id: string, etiqueta: EtiquetaFoto) => {
    setFotos((prev) =>
      prev.map((f) => (f.id === id ? { ...f, etiqueta } : f))
    );
  };

  const handleMovePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= fotos.length) return;
    const copy = [...fotos];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setFotos(copy.map((f, idx) => ({ ...f, orden: idx })));
  };

  const handleRemovePhoto = async (foto: PoleraFoto) => {
    await deletePoleraPhoto(foto.storagePath);
    setFotos((prev) => {
      const remaining = prev
        .filter((f) => f.id !== foto.id)
        .map((f, idx) => ({ ...f, orden: idx }));
      if (foto.esPortada && remaining.length > 0) {
        remaining[0].esPortada = true;
      }
      return remaining;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!nombre.trim()) {
      setError("El nombre del modelo es obligatorio.");
      return;
    }
    if (tallas.length === 0) {
      setError("Selecciona al menos una talla disponible.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        sku: sku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
        nombre: nombre.trim(),
        marca: marca.trim() || "Puma",
        corte,
        precio: Number(precio) || 0,
        costo: Number(costo) || 0,
        stock: Math.max(0, Number(stock) || 0),
        tallas,
        descripcion: descripcion.trim(),
        disponible,
        fotos: fotos.map((f, idx) => ({ ...f, orden: idx })),
      };

      if (isEditing && polera) {
        await updatePolera(polera.id, payload);
      } else {
        await createPolera(payload);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError("No se pudo guardar la polera. Verifica tu conexión.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-3">
          <h2 className="text-lg font-bold text-zinc-900">
            {isEditing ? "Editar Polera" : "Nueva Polera"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Nombre / Modelo *
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Polera Negra Puma AC Milan"
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Ej: PUM-ACM-001"
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Marca
              </label>
              <select
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                {MARCAS_PREDEFINIDAS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Corte / Calce
              </label>
              <select
                value={corte}
                onChange={(e) => setCorte(e.target.value as Corte)}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-900"
              >
                {CORTES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Precio de Venta (Bs.)
              </label>
              <input
                type="number"
                min={0}
                value={precio}
                onChange={(e) => setPrecio(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Costo Interno (Bs.)
              </label>
              <input
                type="number"
                min={0}
                value={costo}
                onChange={(e) => setCosto(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Stock Disponible
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-zinc-800">
                <input
                  type="checkbox"
                  checked={disponible}
                  onChange={(e) => setDisponible(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-zinc-900"
                />
                Visible en catálogo público
              </label>
            </div>
          </div>

          {/* Tallas */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
              Tallas disponibles
            </label>
            <div className="flex flex-wrap gap-2">
              {TODAS_TALLAS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTalla(t)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    tallas.includes(t)
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Descripción
            </label>
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Detalles de tela, estampado, etc."
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
            />
          </div>

          {/* Subida múltiple de fotos */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
              Fotos del producto (se comprimen automáticamente a WebP)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFilesSelected(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                dragOver
                  ? "border-zinc-900 bg-zinc-100"
                  : "border-zinc-300 bg-zinc-50 hover:border-zinc-500"
              }`}
            >
              {uploading ? (
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Comprimiendo y subiendo fotos...
                </div>
              ) : (
                <>
                  <Upload className="mb-1.5 h-6 w-6 text-zinc-500" />
                  <p className="text-xs font-semibold text-zinc-700">
                    Arrastra varias fotos aquí o haz clic para seleccionar
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Formatos: .jpg, .png, .webp
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Lista de fotos subidas */}
            {fotos.length > 0 && (
              <div className="mt-3 space-y-2">
                {fotos.map((foto, idx) => (
                  <div
                    key={foto.id}
                    className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-2"
                  >
                    <img
                      src={foto.url}
                      alt={foto.etiqueta}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover"
                    />

                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <select
                        value={foto.etiqueta}
                        onChange={(e) =>
                          handleChangeEtiqueta(
                            foto.id,
                            e.target.value as EtiquetaFoto
                          )
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-medium"
                      >
                        {ETIQUETAS_FOTO.map((et) => (
                          <option key={et} value={et}>
                            {et}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => handleSetPortada(foto.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                          foto.esPortada
                            ? "bg-amber-100 text-amber-800"
                            : "bg-white text-zinc-600 ring-1 ring-zinc-300 hover:bg-zinc-100"
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            foto.esPortada ? "fill-amber-500 text-amber-500" : ""
                          }`}
                        />
                        {foto.esPortada ? "Portada" : "Hacer portada"}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMovePhoto(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-zinc-600 hover:bg-zinc-200 disabled:opacity-30"
                        title="Subir"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMovePhoto(idx, 1)}
                        disabled={idx === fotos.length - 1}
                        className="rounded p-1 text-zinc-600 hover:bg-zinc-200 disabled:opacity-30"
                        title="Bajar"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(foto)}
                        className="rounded p-1 text-red-600 hover:bg-red-100"
                        title="Eliminar foto"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Guardar Cambios" : "Crear Polera"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
