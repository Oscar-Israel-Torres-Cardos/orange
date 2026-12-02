-- Orange · Taller de celulares — esquema de base de datos (Neon / Postgres 17). Base: Titanes Fitness.
-- Contenido editable en JSONB (lo que el panel cambia sin tocar código) + pedidos y ventas en tablas.
-- Reglas del servidor: el total del pedido se calcula aquí con precios de la base; el stock se
-- descuenta una sola vez al pasar a «entregado» (y se devuelve si se revierte).

create table if not exists settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Colecciones editables: posts, plans, products, facilities, trainers.
create table if not exists items (
  col text not null check (col in ('posts', 'plans', 'products', 'facilities', 'trainers')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  sort int not null default 0,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

create sequence if not exists order_num_seq;

create table if not exists orders (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  num int not null unique default nextval('order_num_seq'),
  customer text not null,
  note text not null default '',
  items jsonb not null,
  total numeric(10, 2) not null,
  status text not null default 'nuevo' check (status in ('nuevo', 'confirmado', 'entregado', 'cancelado')),
  stock_done boolean not null default false,
  channel text not null default 'web',
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);
create index if not exists orders_created_idx on orders (created_at desc);
alter table orders add column if not exists ip_hash text;
create index if not exists orders_ip_idx on orders (ip_hash, created_at);

create table if not exists sales (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  concept text not null check (length(concept) between 1 and 120),
  amount numeric(10, 2) not null check (amount > 0),
  method text not null default 'efectivo',
  created_at timestamptz not null default now()
);

-- Fotos subidas desde el panel (ya comprimidas en el navegador, ≤ ~600 KB).
create table if not exists images (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  data bytea not null check (octet_length(data) <= 1500000),
  created_at timestamptz not null default now()
);

-- Crea un pedido calculando precios y total en el servidor.
drop function if exists create_order(text, text, jsonb);
create or replace function create_order(p_customer text, p_note text, p_items jsonb, p_ip text default null)
returns jsonb language plpgsql as $$
declare
  it jsonb; prod jsonb; q int; lines jsonb := '[]'::jsonb; tot numeric := 0; o orders;
begin
  perform order_gate(p_ip);
  p_customer := btrim(coalesce(p_customer, ''));
  p_note := btrim(coalesce(p_note, ''));
  if length(p_customer) < 1 or length(p_customer) > 60 then raise exception 'NOMBRE'; end if;
  if length(p_note) > 300 then raise exception 'NOTAS'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'ARTICULOS';
  end if;
  for it in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(it -> 'q') <> 'number' or (it ->> 'q')::numeric not between 1 and 99 then raise exception 'CANTIDAD'; end if;
    q := (it ->> 'q')::int;
    if q is null or q < 1 or q > 99 then raise exception 'CANTIDAD'; end if;
    select data into prod from items where col = 'products' and id = it ->> 'id';
    if prod is null or not coalesce((prod ->> 'active')::boolean, false)
       or coalesce((prod ->> 'price')::numeric, 0) <= 0
       or coalesce((prod ->> 'stock')::int, 0) < q then
      raise exception 'NO_DISPONIBLE:%', coalesce(prod ->> 'name', it ->> 'id');
    end if;
    lines := lines || jsonb_build_object('id', it ->> 'id', 'name', prod ->> 'name', 'price', (prod ->> 'price')::numeric, 'q', q);
    tot := tot + (prod ->> 'price')::numeric * q;
  end loop;
  insert into orders (customer, note, items, total, ip_hash) values (p_customer, p_note, lines, tot, p_ip) returning * into o;
  return jsonb_build_object('id', o.id, 'num', o.num, 'total', o.total, 'items', o.items);
end $$;

-- Cambia el estado; descuenta stock una sola vez al entregar y lo devuelve si se revierte.
create or replace function set_order_status(p_id text, p_status text)
returns jsonb language plpgsql as $$
declare
  o orders; it jsonb; newitems jsonb := '[]'::jsonb; st int; taken int;
begin
  if p_status not in ('nuevo', 'confirmado', 'entregado', 'cancelado') then raise exception 'ESTADO'; end if;
  select * into o from orders where id = p_id for update;
  if not found then raise exception 'NO_EXISTE'; end if;
  if o.status = p_status then return to_jsonb(o); end if;
  if p_status = 'entregado' and not o.stock_done then
    for it in select * from jsonb_array_elements(o.items) loop
      select (data ->> 'stock')::int into st from items where col = 'products' and id = it ->> 'id' for update;
      if st is null then
        taken := 0;
      else
        taken := least(greatest(st, 0), (it ->> 'q')::int);
        update items set data = jsonb_set(data, '{stock}', to_jsonb(st - taken)), updated_at = now()
          where col = 'products' and id = it ->> 'id';
      end if;
      newitems := newitems || (it || jsonb_build_object('taken', taken));
    end loop;
    update orders set items = newitems, stock_done = true, delivered_at = now(), status = p_status where id = p_id returning * into o;
  elsif o.status = 'entregado' and o.stock_done then
    for it in select * from jsonb_array_elements(o.items) loop
      update items set data = jsonb_set(data, '{stock}', to_jsonb(coalesce((data ->> 'stock')::int, 0) + coalesce((it ->> 'taken')::int, (it ->> 'q')::int))), updated_at = now()
        where col = 'products' and id = it ->> 'id';
      newitems := newitems || (it - 'taken');
    end loop;
    update orders set items = newitems, stock_done = false, delivered_at = null, status = p_status where id = p_id returning * into o;
  else
    update orders set status = p_status where id = p_id returning * into o;
  end if;
  return to_jsonb(o);
end $$;

-- ===== Datos de ejemplo y pedidos de prueba (ajustes 24-nov-2026) =====
-- Pedido de prueba: se ve con etiqueta «Prueba», no cuenta en ventas y se quita con «Quitar ejemplos».
alter table orders add column if not exists demo boolean not null default false;

-- Borra un pedido. Si estaba entregado, primero devuelve sus existencias (pasa a cancelado).
-- La numeración no se reutiliza: el siguiente pedido sigue con el número que tocaba.
create or replace function delete_order(p_id text)
returns void language plpgsql as $$
declare o orders;
begin
  select * into o from orders where id = p_id for update;
  if not found then raise exception 'NO_EXISTE'; end if;
  if o.status = 'entregado' and o.stock_done then perform set_order_status(p_id, 'cancelado'); end if;
  delete from orders where id = p_id;
end $$;

-- Quita todo lo marcado como ejemplo (pedidos de prueba y elementos con "demo": true).
-- Las fotos subidas no se borran: un respaldo restaurado puede volver a usarlas.
create or replace function clear_demo()
returns void language plpgsql as $$
declare r record;
begin
  for r in select id from orders where demo loop perform delete_order(r.id); end loop;
  delete from items where data ->> 'demo' = 'true';
  if to_regclass('repairs') is not null then execute 'delete from repairs where demo'; end if;
  -- si solo había pedidos de prueba, los pedidos reales empiezan en #0001
  if not exists (select 1 from orders) then perform setval('order_num_seq', 1, false); end if;
end $$;

-- ===== Estadísticas (24-nov-2026): solo totales por día, sin datos personales ni cookies =====
-- day se calcula en hora de Mérida (America/Mexico_City); kind: visit, view, wa, prod, goal, ref
create table if not exists stats_daily (
  day date not null,
  kind text not null,
  key text not null,
  n int not null default 0 check (n >= 0),
  primary key (day, kind, key)
);

-- ===== Límites anti-abuso (26-nov-2026) =====
-- Intentos de entrada al panel: máximo 5 por conexión cada 15 minutos. Se cuenta ANTES de revisar la
-- contraseña y con candado por conexión, así que mandar muchas solicitudes a la vez no lo salta.
create table if not exists login_attempts (
  ip_hash text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts (ip_hash, at);

create or replace function login_attempt(p_ip text)
returns int language plpgsql as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext('login:' || coalesce(p_ip, '')));
  delete from login_attempts where at < now() - interval '1 day';
  insert into login_attempts (ip_hash) values (coalesce(p_ip, ''));
  select count(*) into n from login_attempts where ip_hash = coalesce(p_ip, '') and at > now() - interval '15 minutes';
  return n;
end $$;

-- Pedidos: el límite por conexión (8 cada 10 min) se revisa dentro de la misma transacción que crea el pedido,
-- con candado por conexión. Sin tope global: permitiría bloquear la tienda a todos.
create or replace function order_gate(p_ip text)
returns void language plpgsql as $$
begin
  if p_ip is not null then
    perform pg_advisory_xact_lock(hashtext('order:' || p_ip));
    if (select count(*) from orders where ip_hash = p_ip and created_at > now() - interval '10 minutes') >= 8 then
      raise exception 'LIMITE';
    end if;
  end if;
end $$;

-- ===== Taller: folios de reparación, rastreo y avisos (28-nov-2026) =====
-- Un folio nace en el asistente (o en el mostrador, desde el panel) y avanza por etapas que el técnico marca.
-- El cliente lo rastrea con folio + últimos 4 dígitos de su teléfono, o con su enlace privado (token).
create sequence if not exists repair_num_seq;
create table if not exists repairs (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  num int not null unique default nextval('repair_num_seq'),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  customer text not null check (length(customer) between 1 and 60),
  phone text not null check (phone ~ '^\d{10}$'),
  device jsonb not null default '{}'::jsonb,      -- {type, brand, model}
  issue text not null default '' check (length(issue) <= 600),
  ai jsonb,                                       -- diagnóstico base del asistente
  appt timestamptz,                               -- cita propuesta para llevar el equipo
  appt_ok boolean not null default false,         -- el taller confirmó la cita
  status text not null default 'agendado' check (status in
    ('agendado', 'recibido', 'diagnostico', 'autorizacion', 'refaccion', 'reparacion', 'listo', 'entregado', 'cancelado')),
  history jsonb not null default '[]'::jsonb,     -- [{s, at, note}] nota visible para el cliente
  final_diag text not null default '' check (length(final_diag) <= 1000),
  quote numeric(10, 2),
  quote_note text not null default '' check (length(quote_note) <= 300),
  eta timestamptz,
  notes text not null default '' check (length(notes) <= 2000),   -- privadas del técnico
  channel text not null default 'asistente',
  demo boolean not null default false,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists repairs_status_idx on repairs (status, created_at desc);
create index if not exists repairs_ip_idx on repairs (ip_hash, created_at);

-- Fotos que el cliente manda desde el asistente (máx. 3 por folio, ya reducidas en su teléfono a ~1024 px).
-- Privadas: solo el panel las ve (GET /api/admin?photo=<id>, con sesión). Se borran al marcar el folio «entregado»
-- (el técnico ya las guardó en su computadora si las necesita) y al borrar el folio (on delete cascade).
create table if not exists repair_photos (
  id text primary key default replace(gen_random_uuid()::text, '-', ''),
  repair_id text not null references repairs(id) on delete cascade,
  mime text not null check (mime in ('image/jpeg', 'image/webp')),
  data bytea not null check (octet_length(data) <= 400000),
  created_at timestamptz not null default now()
);
create index if not exists repair_photos_repair_idx on repair_photos (repair_id);

-- Ajustes privados (nunca salen en /api/site): números y claves de avisos.
create table if not exists private_kv (
  k text primary key,
  v jsonb not null,
  updated_at timestamptz not null default now()
);

-- Límite genérico por conexión (asistente, folios, rastreo) con candado para que muchas solicitudes a la vez no lo salten.
create table if not exists rate_hits (
  kind text not null,
  ip_hash text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_idx on rate_hits (kind, ip_hash, at);
create index if not exists rate_hits_at_idx on rate_hits (at);
create or replace function rate_hit(p_kind text, p_ip text, p_max int, p_minutes int)
returns boolean language plpgsql as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext('rate:' || p_kind || ':' || coalesce(p_ip, '')));
  delete from rate_hits where at < now() - interval '1 day';
  select count(*) into n from rate_hits where kind = p_kind and ip_hash = coalesce(p_ip, '') and at > now() - make_interval(mins => p_minutes);
  if n >= p_max then return false; end if;
  insert into rate_hits (kind, ip_hash) values (p_kind, coalesce(p_ip, ''));
  return true;
end $$;
