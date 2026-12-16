import { supabase, isSupabaseConfigured } from "./supabase";
import { INITIAL_POLERAS } from "./seedData";
import { Polera } from "@/types/polera";

const POLERAS_TABLE = "poleras";
const STORAGE_BUCKET = "poleras";
const STORAGE_KEY = "catalogo_urbano_sport_poleras_v1";
const CHANGE_EVENT = "catalogo_poleras_changed";

function readFromLocalStorage(): Polera[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const now = Date.now();
      const seeded: Polera[] = INITIAL_POLERAS.map((item, idx) => ({
        ...item,
        id: `polera-${idx + 1}-${now}`,
        creadoEn: now,
        actualizadoEn: now,
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as Polera[];
  } catch {
    return [];
  }
}

function writeToLocalStorage(items: Polera[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToPoleras(
  onData: (poleras: Polera[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (isSupabaseConfigured && supabase) {
    const client = supabase;
    let active = true;

    const fetchPoleras = async () => {
      const { data, error } = await client
        .from(POLERAS_TABLE)
        .select("*")
        .order("nombre", { ascending: true });

      if (!active) return;

      if (error) {
        console.error("Error leyendo poleras desde Supabase:", error);
        if (onError) onError(new Error(error.message));
        return;
      }
      onData((data || []) as Polera[]);
    };

    fetchPoleras();

    const onLocalChange = () => {
      fetchPoleras();
    };
    if (typeof window !== "undefined") {
      window.addEventListener(CHANGE_EVENT, onLocalChange);
    }

    const channel = client
      .channel("poleras-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: POLERAS_TABLE },
        () => {
          fetchPoleras();
        }
      )
      .subscribe();

    return () => {
      active = false;
      if (typeof window !== "undefined") {
        window.removeEventListener(CHANGE_EVENT, onLocalChange);
      }
      client.removeChannel(channel);
    };
  }

  const emit = () => {
    const items = readFromLocalStorage().sort((a, b) =>
      a.nombre.localeCompare(b.nombre)
    );
    onData(items);
  };

  emit();

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) emit();
  };

  window.addEventListener(CHANGE_EVENT, emit);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(CHANGE_EVENT, emit);
    window.removeEventListener("storage", onStorage);
  };
}

export async function seedInitialPolerasIfEmpty(): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    const { count, error } = await supabase
      .from(POLERAS_TABLE)
      .select("id", { count: "exact", head: true });

    if (error) {
      console.error("Error verificando poleras en Supabase:", error);
      return false;
    }

    if ((count ?? 0) > 0) return false;

    const now = Date.now();
    const rows = INITIAL_POLERAS.map((item, idx) => ({
      ...item,
      id: `polera-${idx + 1}-${now}`,
      creadoEn: now,
      actualizadoEn: now,
    }));

    const { error: insertError } = await supabase
      .from(POLERAS_TABLE)
      .insert(rows);

    if (insertError) {
      console.error("Error sembrando poleras iniciales:", insertError);
      return false;
    }
    return true;
  }

  readFromLocalStorage();
  return true;
}

export async function createPolera(
  data: Omit<Polera, "id" | "creadoEn" | "actualizadoEn">
): Promise<string> {
  const now = Date.now();
  const id = `polera-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const nueva: Polera = {
    ...data,
    id,
    creadoEn: now,
    actualizadoEn: now,
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from(POLERAS_TABLE).insert(nueva);
    if (error) throw new Error(error.message);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(CHANGE_EVENT));
    }
    return id;
  }

  const items = readFromLocalStorage();
  writeToLocalStorage([...items, nueva]);
  return id;
}

export async function updatePolera(
  id: string,
  data: Partial<Omit<Polera, "id">>
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from(POLERAS_TABLE)
      .update({
        ...data,
        actualizadoEn: Date.now(),
      })
      .eq("id", id);

    if (error) throw new Error(error.message);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(CHANGE_EVENT));
    }
    return;
  }

  const items = readFromLocalStorage();
  const updated = items.map((item) =>
    item.id === id ? { ...item, ...data, actualizadoEn: Date.now() } : item
  );
  writeToLocalStorage(updated);
}

export async function deletePolera(polera: Polera): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    if (polera.fotos?.length) {
      await Promise.allSettled(
        polera.fotos
          .filter((f) => f.storagePath)
          .map((f) => deletePoleraPhoto(f.storagePath))
      );
    }

    const { error } = await supabase
      .from(POLERAS_TABLE)
      .delete()
      .eq("id", polera.id);

    if (error) throw new Error(error.message);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(CHANGE_EVENT));
    }
    return;
  }

  const items = readFromLocalStorage();
  writeToLocalStorage(items.filter((item) => item.id !== polera.id));
}

async function compressImageToBlob(
  file: File,
  maxWidth = 1200,
  quality = 0.82
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("No se pudo inicializar el contexto de imagen"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("No se pudo comprimir la imagen"));
          }
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Error al leer la imagen"));
    };
    img.src = url;
  });
}

export async function compressImageFile(
  file: File,
  maxWidth = 900,
  quality = 0.78
): Promise<string> {
  const blob = await compressImageToBlob(file, maxWidth, quality);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Error al convertir imagen"));
    reader.readAsDataURL(blob);
  });
}

export async function uploadPoleraPhoto(
  poleraId: string,
  file: File
): Promise<{ url: string; storagePath: string }> {
  if (isSupabaseConfigured && supabase) {
    const compressedBlob = await compressImageToBlob(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${poleraId}/${Date.now()}-${safeName}.jpg`;

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, compressedBlob, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (error) throw new Error(error.message);

    const { data } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    return { url: data.publicUrl, storagePath };
  }

  const dataUrl = await compressImageFile(file);
  return {
    url: dataUrl,
    storagePath: `local/${poleraId}/${Date.now()}-${file.name}`,
  };
}

export async function deletePoleraPhoto(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  if (isSupabaseConfigured && supabase && !storagePath.startsWith("local/")) {
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([storagePath]);
    if (error) {
      console.error("Error eliminando foto de Supabase Storage:", error);
    }
  }
}
