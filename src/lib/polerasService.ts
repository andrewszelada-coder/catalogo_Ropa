import { INITIAL_POLERAS } from "./seedData";
import { Polera } from "@/types/polera";

const STORAGE_KEY = "catalogo_urbano_sport_poleras_v1";
const CHANGE_EVENT = "catalogo_poleras_changed";

function readFromStorage(): Polera[] {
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

function writeToStorage(items: Polera[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToPoleras(
  onData: (poleras: Polera[]) => void,
  _onError?: (err: Error) => void
): () => void {
  const emit = () => {
    const items = readFromStorage().sort((a, b) =>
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
  readFromStorage();
  return true;
}

export async function createPolera(
  data: Omit<Polera, "id" | "creadoEn" | "actualizadoEn">
): Promise<string> {
  const items = readFromStorage();
  const now = Date.now();
  const id = `polera-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const nueva: Polera = {
    ...data,
    id,
    creadoEn: now,
    actualizadoEn: now,
  };
  writeToStorage([...items, nueva]);
  return id;
}

export async function updatePolera(
  id: string,
  data: Partial<Omit<Polera, "id">>
): Promise<void> {
  const items = readFromStorage();
  const updated = items.map((item) =>
    item.id === id ? { ...item, ...data, actualizadoEn: Date.now() } : item
  );
  writeToStorage(updated);
}

export async function deletePolera(polera: Polera): Promise<void> {
  const items = readFromStorage();
  writeToStorage(items.filter((item) => item.id !== polera.id));
}

export async function compressImageFile(
  file: File,
  maxWidth = 900,
  quality = 0.78
): Promise<string> {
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
      resolve(canvas.toDataURL("image/webp", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer el archivo de imagen"));
    };
    img.src = url;
  });
}

export async function uploadPoleraPhoto(
  _poleraId: string,
  file: File
): Promise<{ url: string; storagePath: string }> {
  const dataUrl = await compressImageFile(file);
  return { url: dataUrl, storagePath: "" };
}

export async function deletePoleraPhoto(_storagePath?: string): Promise<void> {
  // No-op en modo local
}
