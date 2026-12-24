-- Run once in Supabase: SQL Editor > New query > paste > Run.

-- 1. Planners of people who choose to sign in with email. Each person sees only their own.
create table public.planner_docs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  check (octet_length(data::text) < 300000)
);
alter table public.planner_docs enable row level security;
create policy "own rows" on public.planner_docs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.planner_docs to authenticated;

-- 2. Friend groups. Nobody can read these tables directly; the functions below do the work.
create table public.circles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_at timestamptz not null default now()
);
create table public.circle_members (
  circle_id uuid not null references public.circles on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index on public.circle_members (user_id);
alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
revoke all on public.circles, public.circle_members from anon, authenticated;

create function public.my_friends() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct b.user_id
  from public.circle_members a join public.circle_members b using (circle_id)
  where a.user_id = (select auth.uid())
$$;

-- The code of my first group, made on the first invite
create function public.my_invite() returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.circles;
begin
  if me is null then raise exception 'not signed in'; end if;
  select x.* into c from public.circles x join public.circle_members m on m.circle_id = x.id
    where m.user_id = me order by m.joined_at limit 1;
  if c.id is null then
    insert into public.circles default values returning * into c;
    insert into public.circle_members (circle_id, user_id) values (c.id, me);
  end if;
  return c.code;
end $$;

create function public.join_circle(invite text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
  select id into c from public.circles where code = invite for update;
  if c is null then return false; end if;
  if (select count(*) from public.circle_members where circle_id = c and user_id <> me) >= 50 then return false; end if;
  insert into public.circle_members (circle_id, user_id) values (c, me) on conflict do nothing;
  return true;
end $$;

create function public.leave_circles() returns void
language sql security definer set search_path = '' as $$
  delete from public.circle_members where user_id = (select auth.uid())
$$;

revoke execute on function public.my_friends(), public.my_invite(), public.join_circle(text), public.leave_circles() from public, anon;
grant execute on function public.my_friends(), public.my_invite(), public.join_circle(text), public.leave_circles() to authenticated;

-- 3. Feed cards: name, hours, streak, captions, hearts. Only people in the same group can see them.
create table public.feed_cards (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (octet_length(data::text) < 40000),
  updated_at timestamptz not null default now()
);
alter table public.feed_cards enable row level security;
create policy "me and my friends can see" on public.feed_cards for select to authenticated
  using (user_id = (select auth.uid()) or user_id in (select public.my_friends()));
create policy "add my own" on public.feed_cards for insert to authenticated with check (user_id = (select auth.uid()));
create policy "change my own" on public.feed_cards for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "remove my own" on public.feed_cards for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.feed_cards from anon;
grant select, insert, update, delete on public.feed_cards to authenticated;

-- Live updates
alter publication supabase_realtime add table public.planner_docs, public.feed_cards;
