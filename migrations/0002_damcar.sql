create table if not exists products (
  id          serial primary key,
  slug        text unique not null,
  code        text not null,
  alt_code    text,
  name        text not null,
  category    text not null,
  brand       text,
  model       text,
  years       text,
  description text,
  image_url   text,
  price       integer not null default 0,
  compare_at  integer,
  stock       integer not null default 0,
  track_stock boolean not null default false,
  active      boolean not null default true,
  featured    boolean not null default false,
  offer       boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists products_category_idx on products (category);
create index if not exists products_brand_idx on products (brand);
create index if not exists products_code_idx on products (code);

create table if not exists discounts (
  id         serial primary key,
  min_amount integer not null,
  percent    numeric not null,
  active     boolean not null default true
);

create table if not exists orders (
  id               serial primary key,
  customer_name    text not null,
  phone            text not null,
  city             text,
  address          text,
  email            text,
  payment_method   text not null,
  notes            text,
  items            jsonb not null,
  subtotal         integer not null,
  discount         integer not null default 0,
  discount_percent numeric not null default 0,
  total            integer not null,
  shipping_note    text,
  status           text not null default 'nuevo',
  created_at       timestamptz not null default now()
);

create table if not exists store_admins (
  user_id text primary key
);

create table if not exists store_settings (
  id              integer primary key,
  owner_name      text not null,
  city            text not null,
  email           text not null,
  whatsapp        text not null,
  bank_name       text not null default '',
  account_type    text not null default '',
  account_number  text not null default '',
  account_holder  text not null default '',
  llave           text not null default '',
  pickup_note     text not null default ''
);

insert into store_settings (
  id, owner_name, city, email, whatsapp, account_holder, pickup_note
) values (
  1,
  'Breyder Damian Villadiego Duarte',
  'Bogotá',
  'breidam002651@gmail.com',
  '573219485863',
  'Breyder Damian Villadiego Duarte',
  'El pago en punto de venta se agenda por WhatsApp. La dirección se confirma al coordinar la entrega.'
) on conflict (id) do nothing;

insert into discounts (min_amount, percent)
select 1000000, 3
where not exists (select 1 from discounts);

insert into discounts (min_amount, percent)
select 2000000, 5
where (select count(*) from discounts) = 1;
