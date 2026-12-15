export type Marca = "Puma" | "Calvin Klein Jeans" | string;

export type Corte = "Boxy / Oversize" | "Regular / Clásico";

export type Talla = "S" | "M" | "L" | "XL" | "XXL";

export type EtiquetaFoto = "Frente" | "Espalda" | "En modelo" | "Detalle logo";

export interface PoleraFoto {
  id: string;
  url: string;
  storagePath?: string;
  etiqueta: EtiquetaFoto;
  esPortada: boolean;
  orden: number;
}

export interface Polera {
  id: string;
  sku: string;
  nombre: string;
  marca: Marca;
  corte: Corte;
  precio: number;
  costo: number;
  stock: number;
  tallas: Talla[];
  descripcion: string;
  disponible: boolean;
  fotos: PoleraFoto[];
  creadoEn?: number;
  actualizadoEn?: number;
}

export const TODAS_TALLAS: Talla[] = ["S", "M", "L", "XL", "XXL"];
export const ETIQUETAS_FOTO: EtiquetaFoto[] = [
  "Frente",
  "Espalda",
  "En modelo",
  "Detalle logo",
];
export const CORTES: Corte[] = ["Boxy / Oversize", "Regular / Clásico"];
export const MARCAS_PREDEFINIDAS: string[] = ["Puma", "Calvin Klein Jeans"];
