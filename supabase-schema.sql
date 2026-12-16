-- 1. Tabla principal del catálogo
create table if not exists public.poleras (
  id text primary key,
  sku text not null,
  nombre text not null,
  marca text not null,
  corte text not null,
  precio numeric not null default 0,
  costo numeric not null default 0,
  stock integer not null default 0,
  tallas jsonb not null default '[]'::jsonb,
  descripcion text not null default '',
  disponible boolean not null default true,
  fotos jsonb not null default '[]'::jsonb,
  "creadoEn" bigint,
  "actualizadoEn" bigint
);

-- 2. Habilitar Row Level Security (RLS)
alter table public.poleras enable row level security;

-- Lectura pública para cualquier comprador
create policy "Lectura publica de poleras"
  on public.poleras for select
  using (true);

-- Escritura solo para administradores autenticados
create policy "Escritura para administradores autenticados"
  on public.poleras for all
  to authenticated
  using (true)
  with check (true);

-- 3. Bucket público para las fotos de poleras
insert into storage.buckets (id, name, public)
values ('poleras', 'poleras', true)
on conflict (id) do nothing;

-- Lectura pública de imágenes
create policy "Lectura publica de imagenes"
  on storage.objects for select
  using (bucket_id = 'poleras');

-- Subida, actualización y borrado de imágenes solo para administradores autenticados
create policy "Administradores gestionan imagenes"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'poleras')
  with check (bucket_id = 'poleras');
