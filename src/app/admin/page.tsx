"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  subscribeToPoleras,
  seedInitialPolerasIfEmpty,
  updatePolera,
  deletePolera,
} from "@/lib/polerasService";
import { Polera } from "@/types/polera";
import PoleraFormModal from "@/components/PoleraFormModal";
import {
  Plus,
  Minus,
  Edit,
  Trash2,
  Download,
  LogOut,
  Eye,
  EyeOff,
  Store,
  Loader2,
  Shirt,
} from "lucide-react";

const ADMIN_SESSION_KEY = "catalogo_urbano_admin_logged_in";
const ADMIN_EMAIL = "admin@urbanosport.com";
const ADMIN_PASS = "admin123";

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [poleras, setPoleras] = useState<Polera[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPolera, setEditingPolera] = useState<Polera | null>(null);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        const logged = Boolean(session?.user?.email);
        setIsLoggedIn(logged);
        setAuthLoading(false);
        if (logged) {
          seedInitialPolerasIfEmpty();
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        const logged = Boolean(session?.user?.email);
        setIsLoggedIn(logged);
        setAuthLoading(false);
        if (logged) {
          seedInitialPolerasIfEmpty();
        }
      });

      return () => subscription.unsubscribe();
    }

    const saved = window.localStorage.getItem(ADMIN_SESSION_KEY) === "true";
    setIsLoggedIn(saved);
    setAuthLoading(false);
    if (saved) {
      seedInitialPolerasIfEmpty();
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    const unsub = subscribeToPoleras((items) => setPoleras(items));
    return () => unsub();
  }, [isLoggedIn]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(`Error de inicio de sesión: ${error.message}`);
      }
      return;
    }

    if (email.trim() === ADMIN_EMAIL && password === ADMIN_PASS) {
      window.localStorage.setItem(ADMIN_SESSION_KEY, "true");
      setIsLoggedIn(true);
      seedInitialPolerasIfEmpty();
    } else {
      setAuthError("Correo o contraseña incorrectos.");
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    setIsLoggedIn(false);
  };

  const handleStockChange = async (polera: Polera, delta: number) => {
    const newStock = Math.max(0, polera.stock + delta);
    setPoleras((prev) =>
      prev.map((p) => (p.id === polera.id ? { ...p, stock: newStock } : p))
    );
    await updatePolera(polera.id, { stock: newStock });
  };

  const handleToggleDisponible = async (polera: Polera) => {
    const nextDisponible = !polera.disponible;
    setPoleras((prev) =>
      prev.map((p) =>
        p.id === polera.id ? { ...p, disponible: nextDisponible } : p
      )
    );
    await updatePolera(polera.id, { disponible: nextDisponible });
  };

  const handleDelete = async (polera: Polera) => {
    if (
      !window.confirm(
        `¿Seguro que deseas eliminar "${polera.nombre}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    try {
      await deletePolera(polera);
      setPoleras((prev) => prev.filter((p) => p.id !== polera.id));
    } catch (err) {
      console.error("Error al eliminar polera:", err);
      alert(
        `No se pudo eliminar: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "SKU",
      "Marca",
      "Modelo",
      "Corte",
      "Tallas",
      "Stock",
      "Costo (Bs.)",
      "Precio (Bs.)",
      "Ganancia estimada (Bs.)",
    ];

    const rows = poleras.map((p) => {
      const gananciaUnit = p.precio - p.costo;
      return [
        `"${p.sku}"`,
        `"${p.marca}"`,
        `"${p.nombre.replace(/"/g, '""')}"`,
        `"${p.corte}"`,
        `"${p.tallas.join(", ")}"`,
        p.stock,
        p.costo,
        p.precio,
        gananciaUnit,
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `inventario-urbano-sport-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-700" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="mb-5 text-center">
            <h1 className="text-xl font-extrabold text-zinc-900">
              Mi Panel Administrador
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Catálogo Urbano &amp; Sport • Inicia sesión para gestionar
              inventario
            </p>
          </div>

          {authError && (
            <div className="mb-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 caret-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900"
                placeholder={ADMIN_EMAIL}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 caret-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              Ingresar al Panel
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-900"
            >
              ← Volver al catálogo público
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      {/* Header Admin */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <h1 className="text-lg font-extrabold text-zinc-900">
              Panel Administrador
            </h1>
            <p className="text-xs text-zinc-500">{ADMIN_EMAIL}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              <Store className="h-4 w-4" />
              Ver Catálogo
            </Link>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Download className="h-4 w-4" />
              Exportar Inventario a Excel (.csv)
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingPolera(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              Nueva Polera
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-red-50 hover:text-red-700"
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {poleras.map((polera) => {
            const portada =
              polera.fotos?.find((f) => f.esPortada) || polera.fotos?.[0];
            const ganancia = polera.precio - polera.costo;

            return (
              <div
                key={polera.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition ${
                  polera.disponible
                    ? "border-zinc-200"
                    : "border-zinc-200 bg-zinc-50/70 opacity-75"
                }`}
              >
                <div>
                  <div className="flex gap-3">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                      {portada ? (
                        <img
                          src={portada.url}
                          alt={polera.nombre}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-400">
                          <Shirt className="h-8 w-8" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase text-zinc-500">
                          {polera.marca} • {polera.sku}
                        </span>
                      </div>
                      <h3 className="truncate text-sm font-bold text-zinc-900">
                        {polera.nombre}
                      </h3>
                      <p className="text-xs text-zinc-500">{polera.corte}</p>
                      <p className="mt-1 text-xs font-semibold text-zinc-700">
                        Tallas: {polera.tallas.join(", ")}
                      </p>
                    </div>
                  </div>

                  {/* Precios y ganancia */}
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-zinc-50 p-2.5 text-center text-xs">
                    <div>
                      <span className="block text-[10px] text-zinc-500">
                        Costo
                      </span>
                      <span className="font-bold text-zinc-700">
                        {polera.costo} Bs.
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-zinc-500">
                        Precio
                      </span>
                      <span className="font-bold text-zinc-900">
                        {polera.precio} Bs.
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-zinc-500">
                        Ganancia
                      </span>
                      <span className="font-bold text-emerald-700">
                        +{ganancia} Bs.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Controles rápidos */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                  {/* Stock - / + */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-zinc-600">
                      Stock:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStockChange(polera, -1)}
                      className="rounded-lg border border-zinc-300 p-1 hover:bg-zinc-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[1.5rem] text-center text-sm font-bold">
                      {polera.stock}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStockChange(polera, 1)}
                      className="rounded-lg border border-zinc-300 p-1 hover:bg-zinc-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Acciones */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleDisponible(polera)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        polera.disponible
                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300"
                      }`}
                      title={
                        polera.disponible
                          ? "Ocultar del catálogo"
                          : "Mostrar en catálogo"
                      }
                    >
                      {polera.disponible ? (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Disponible
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Oculto
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingPolera(polera);
                        setModalOpen(true);
                      }}
                      className="rounded-lg border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-100"
                      title="Editar"
                    >
                      <Edit className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(polera)}
                      className="rounded-lg border border-zinc-200 p-1.5 text-red-600 hover:bg-red-50"
                      title="Eliminar"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {modalOpen && (
        <PoleraFormModal
          polera={editingPolera}
          onClose={() => {
            setModalOpen(false);
            setEditingPolera(null);
          }}
        />
      )}
    </div>
  );
}
