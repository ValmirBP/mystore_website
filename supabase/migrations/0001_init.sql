create extension if not exists "pgcrypto";

create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id) on delete cascade,
  slug text not null unique,
  name text not null,
  description text not null,
  price_cents integer not null check (price_cents > 0),
  image_url text not null,
  rating numeric(2, 1) not null default 0,
  rating_count integer not null default 0,
  stock integer not null default 0
);

create table cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  unique (user_id, product_id)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'placed',
  shipping_name text not null,
  shipping_address text not null,
  subtotal_cents integer not null,
  tax_cents integer not null,
  total_cents integer not null,
  created_at timestamptz not null default now()
);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null
);

alter table categories enable row level security;
alter table products enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "categories are publicly readable" on categories for select using (true);
create policy "products are publicly readable" on products for select using (true);

create policy "users manage their own cart" on cart_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users read their own orders" on orders
  for select using (auth.uid() = user_id);
create policy "users create their own orders" on orders
  for insert with check (auth.uid() = user_id);

create policy "users read their own order items" on order_items
  for select using (
    exists (select 1 from orders where orders.id = order_items.order_id and orders.user_id = auth.uid())
  );
create policy "users create their own order items" on order_items
  for insert with check (
    exists (select 1 from orders where orders.id = order_items.order_id and orders.user_id = auth.uid())
  );
