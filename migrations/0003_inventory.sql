alter table products add column if not exists cost_net integer not null default 0;
alter table products add column if not exists stock_real integer not null default 0;
alter table products add column if not exists iva_percent integer not null default 19;
alter table products add column if not exists price_locked boolean not null default false;
alter table products add column if not exists source text not null default 'catalogo';

alter table store_settings add column if not exists margin_percent numeric not null default 30;
alter table store_settings add column if not exists inventory_rev integer not null default 0;

alter table orders add column if not exists stock_restored boolean not null default false;

create index if not exists products_source_idx on products (source);
create index if not exists products_price_idx on products (price);
