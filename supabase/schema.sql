-- MoodMart Database Schema (exact match with PLAN.md Section 7)
-- Run once in the Supabase SQL Editor on a new project.
-- Money is stored as whole rupees.

-- 1. TABLES -------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price int not null check (price > 0),          -- whole rupees
  category text not null check (category in ('chocolates','stationery','accessories','candles')),
  image_url text,
  stock int not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.cart_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity int not null check (quantity between 1 and 10),
  primary key (user_id, product_id)
);

create table public.mood_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mood text not null check (mood in ('happy','stressed','sad','tired','excited','lonely')),
  message text not null check (char_length(message) between 10 and 300),
  budget int not null check (budget between 100 and 5000),
  preferences text[] not null default '{}',
  status text not null default 'open' check (status in ('open','purchased','closed','hidden')),
  created_at timestamptz not null default now()
);

create table public.recommendations (
  id uuid primary key default gen_random_uuid(),
  mood_post_id uuid not null references public.mood_posts(id) on delete cascade,
  recommender_id uuid not null references public.profiles(id) on delete cascade,
  note text not null check (char_length(note) between 1 and 300),
  status text not null default 'pending' check (status in ('pending','accepted','declined','hidden')),
  created_at timestamptz not null default now(),
  unique (mood_post_id, recommender_id)
);

create table public.recommendation_items (
  recommendation_id uuid not null references public.recommendations(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity int not null check (quantity between 1 and 5),
  primary key (recommendation_id, product_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  recommendation_id uuid references public.recommendations(id) on delete set null,
  total int not null check (total > 0),
  delivery_fee int not null default 100,
  full_name text not null,
  phone text not null,
  address text not null,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed')),
  order_status text not null default 'placed' check (order_status in ('placed','packed','shipped','delivered','cancelled')),
  transaction_uuid text not null unique,
  payment_ref text,
  created_at timestamptz not null default now()
);

create table public.order_items (
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity int not null check (quantity > 0),
  unit_price int not null,
  primary key (order_id, product_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  mood_post_id uuid references public.mood_posts(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 300),
  created_at timestamptz not null default now(),
  check (num_nonnulls(mood_post_id, recommendation_id) = 1)
);

-- 2. HELPERS ------------------------------------------------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data->>'display_name');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.owns_post(post uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mood_posts where id = post and user_id = auth.uid());
$$;

-- 3. FUNCTIONS ----------------------------------------------
-- items looks like: [{"product_id":"...","quantity":1}]
create function public.submit_recommendation(p_post uuid, p_note text, p_items jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_post public.mood_posts;
  v_id uuid;
  v_total int;
  v_found int;
begin
  if auth.uid() is null then raise exception 'Please log in'; end if;
  select * into v_post from public.mood_posts where id = p_post and status = 'open';
  if not found then raise exception 'This post is not open'; end if;
  if v_post.user_id = auth.uid() then raise exception 'You cannot recommend to yourself'; end if;
  if coalesce(jsonb_array_length(p_items), 0) not between 1 and 5 then
    raise exception 'Pick 1 to 5 products';
  end if;

  insert into public.recommendations (mood_post_id, recommender_id, note)
  values (p_post, auth.uid(), p_note) returning id into v_id;

  insert into public.recommendation_items (recommendation_id, product_id, quantity)
  select v_id, (i->>'product_id')::uuid, (i->>'quantity')::int
  from jsonb_array_elements(p_items) as i;

  select sum(p.price * ri.quantity), count(*) into v_total, v_found
  from public.recommendation_items ri
  join public.products p on p.id = ri.product_id and p.is_active and p.stock >= ri.quantity
  where ri.recommendation_id = v_id;

  if v_found <> jsonb_array_length(p_items) then raise exception 'A product is unavailable'; end if;
  if v_total > v_post.budget then raise exception 'Package is over budget'; end if;
  return v_id;
end $$;

create function public.decline_recommendation(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.recommendations set status = 'declined'
  where id = p_id and status = 'pending' and public.owns_post(mood_post_id);
$$;

-- Called only by the server after eSewa confirms payment. Safe to call twice.
create function public.mark_order_paid(p_txn text, p_ref text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  update public.orders set payment_status = 'paid', payment_ref = p_ref
  where transaction_uuid = p_txn and payment_status <> 'paid'
  returning * into v_order;
  if not found then return; end if;

  update public.products p set stock = greatest(p.stock - oi.quantity, 0)
  from public.order_items oi
  where oi.order_id = v_order.id and oi.product_id = p.id;

  delete from public.cart_items c using public.order_items oi
  where oi.order_id = v_order.id and c.user_id = v_order.user_id and c.product_id = oi.product_id
    and v_order.recommendation_id is null;

  if v_order.recommendation_id is not null then
    update public.recommendations set status = 'accepted' where id = v_order.recommendation_id;
    update public.mood_posts set status = 'purchased'
    where id = (select mood_post_id from public.recommendations where id = v_order.recommendation_id);
  end if;
end $$;

-- 4. ANONYMOUS MOOD BOARD (no user_id exposed) --------------
create view public.mood_board as
  select id, mood, message, budget, preferences, created_at,
         coalesce(user_id = auth.uid(), false) as is_mine
  from public.mood_posts
  where status = 'open';

-- 5. PERMISSIONS --------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select on public.products, public.mood_board to anon, authenticated;
grant select on public.profiles, public.mood_posts, public.recommendations,
  public.recommendation_items, public.orders, public.order_items, public.reports to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant insert, update, delete on public.products, public.cart_items to authenticated;
grant select on public.cart_items to authenticated;
grant insert (user_id, mood, message, budget, preferences) on public.mood_posts to authenticated;
grant update (status) on public.mood_posts, public.recommendations to authenticated;
grant update (order_status) on public.orders to authenticated;
grant insert (reporter_id, mood_post_id, recommendation_id, reason) on public.reports to authenticated;
grant execute on function public.is_admin(), public.owns_post(uuid),
  public.submit_recommendation(uuid, text, jsonb), public.decline_recommendation(uuid) to authenticated;
grant execute on function public.is_admin() to anon;

-- 6. ROW LEVEL SECURITY -------------------------------------
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.mood_posts enable row level security;
alter table public.recommendations enable row level security;
alter table public.recommendation_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reports enable row level security;

create policy "read own profile" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "edit own profile" on public.profiles for update using (id = auth.uid());

create policy "read products" on public.products for select using (is_active or public.is_admin());
create policy "admin manages products" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

create policy "own cart" on public.cart_items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "read own posts" on public.mood_posts for select
  using (user_id = auth.uid() or public.is_admin());
create policy "create own post" on public.mood_posts for insert with check (user_id = auth.uid());
create policy "close own post" on public.mood_posts for update
  using (user_id = auth.uid() and status = 'open') with check (status = 'closed');
create policy "admin moderates posts" on public.mood_posts for update
  using (public.is_admin()) with check (public.is_admin());

create policy "read related recommendations" on public.recommendations for select
  using (recommender_id = auth.uid() or public.is_admin()
         or (public.owns_post(mood_post_id) and status <> 'hidden'));
create policy "admin moderates recommendations" on public.recommendations for update
  using (public.is_admin()) with check (public.is_admin());

create policy "read related items" on public.recommendation_items for select
  using (exists (select 1 from public.recommendations r where r.id = recommendation_id));

create policy "read own orders" on public.orders for select
  using (user_id = auth.uid() or public.is_admin());
create policy "admin updates orders" on public.orders for update
  using (public.is_admin()) with check (public.is_admin());
create policy "read own order items" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id));

create policy "file report" on public.reports for insert with check (reporter_id = auth.uid());
create policy "admin reads reports" on public.reports for select using (public.is_admin());

-- 7. SAMPLE PRODUCTS ----------------------------------------
insert into public.products (slug, name, description, price, category, image_url, stock) values
  ('dark-chocolate','Dark Chocolate Bar','Smooth 70% single-origin dark chocolate wrapped in plum paper — an instant mood lifter after a long day of classes or work.',150,'chocolates','/products/dark-chocolate.png',30),
  ('truffle-box','Truffle Box','Six handcrafted chocolate truffles nestled in a ribbon-tied keepsake box. Sweet, comforting, and made for gifting.',350,'chocolates','/products/truffle-box.svg',20),
  ('mini-candle','Mini Scented Candle','Cozy vanilla and lavender soy-blend candle in frosted glass with a wooden lid. Burns softly for 18 calm hours.',200,'candles','/products/mini-candle.svg',25),
  ('gel-pen-set','Gel Pen Set','A cheerful set of 6 smooth pastel gel pens with fine 0.5mm tips. Turns boring notes and to-do lists into something lovely.',180,'stationery','/products/gel-pen-set.svg',40),
  ('mood-journal','Mood Journal','Linen hardcover dotted notebook with a gold moon emblem and ribbon bookmark — a quiet space to untangle your thoughts.',300,'stationery','/products/mood-journal.png',15),
  ('sticker-pack','Sticker Pack','20 waterproof kawaii vinyl stickers featuring tiny clouds, books, cups of tea, and sparkles to decorate laptops or journals.',80,'stationery','/products/sticker-pack.svg',50),
  ('cute-keychain','Cute Keychain','Soft plush pocket charm with a gold clasp and plum bead. A tiny friendly companion for your keys, tote, or backpack.',120,'accessories','/products/cute-keychain.svg',35),
  ('scrunchie-set','Scrunchie Set','Four gentle satin scrunchies in plum, dusty rose, champagne cream, and warm mauve. Soft on hair and cute on the wrist.',160,'accessories','/products/scrunchie-set.svg',30);

-- Make an admin (run after signing up):
-- update public.profiles set role = 'admin'
-- where id = (select id from auth.users where email = 'you@example.com');
