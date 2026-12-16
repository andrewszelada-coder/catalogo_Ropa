import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  query,
  orderBy,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { db, storage, isFirebaseConfigured } from "./firebase";
import { INITIAL_POLERAS } from "./seedData";
import { Polera } from "@/types/polera";

const POLERAS_COLLECTION = "poleras";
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
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, POLERAS_COLLECTION),
      orderBy("nombre", "asc")
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items: Polera[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<Polera, "id">),
          id: d.id,
        }));
        onData(items);
      },
      (err) => {
        console.error("Error suscribiendo a Firestore:", err);
        if (onError) onError(err);
      }
    );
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
  if (isFirebaseConfigured && db) {
    const snap = await getDocs(collection(db, POLERAS_COLLECTION));
    if (!snap.empty) return false;
    const now = Date.now();
    for (const item of INITIAL_POLERAS) {
      await addDoc(collection(db, POLERAS_COLLECTION), {
        ...item,
        creadoEn: now,
        actualizadoEn: now,
      });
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

  if (isFirebaseConfigured && db) {
    const docRef = await addDoc(collection(db, POLERAS_COLLECTION), {
      ...data,
      creadoEn: now,
      actualizadoEn: now,
    });
    return docRef.id;
  }

  const items = readFromLocalStorage();
  const id = `polera-${now}-${Math.random().toString(36).slice(2, 6)}`;
  const nueva: Polera = {
    ...data,
    id,
    creadoEn: now,
    actualizadoEn: now,
  };
  writeToLocalStorage([...items, nueva]);
  return id;
}

export async function updatePolera(
  id: string,
  data: Partial<Omit<Polera, "id">>
): Promise<void> {
  if (isFirebaseConfigured && db) {
    const docRef = doc(db, POLERAS_COLLECTION, id);
    await updateDoc(docRef, {
      ...data,
      actualizadoEn: Date.now(),
    });
    return;
  }

  const items = readFromLocalStorage();
  const updated = items.map((item) =>
    item.id === id ? { ...item, ...data, actualizadoEn: Date.now() } : item
  );
  writeToLocalStorage(updated);
}

export async function deletePolera(polera: Polera): Promise<void> {
  if (isFirebaseConfigured && db) {
    // Eliminar fotos asociadas en Storage si existen
    if (polera.fotos?.length) {
      await Promise.allSettled(
        polera.fotos
          .filter((f) => f.storagePath)
          .map((f) => deletePoleraPhoto(f.storagePath!))
      );
    }
    await deleteDoc(doc(db, POLERAS_COLLECTION, polera.id));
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
  if (isFirebaseConfigured && storage) {
    const compressedBlob = await compressImageToBlob(file);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `poleras/${poleraId}/${Date.now()}-${safeName}.jpg`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, compressedBlob, {
      contentType: "image/jpeg",
    });
    const url = await getDownloadURL(storageRef);
    return { url, storagePath };
  }

  const dataUrl = await compressImageFile(file);
  return {
    url: dataUrl,
    storagePath: `local/${poleraId}/${Date.now()}-${file.name}`,
  };
}

export async function deletePoleraPhoto(storagePath?: string): Promise<void> {
  if (!storagePath) return;
  if (isFirebaseConfigured && storage && !storagePath.startsWith("local/")) {
    const storageRef = ref(storage, storagePath);
    await deleteObject(storageRef);
  }
}
