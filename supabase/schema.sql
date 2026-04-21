create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  goal text not null,
  level text not null,
  location text not null,
  schedule text not null,
  equipment_available text,
  height_cm numeric,
  weight_kg numeric,
  height_unit text,
  weight_unit text,
  onboarding_completed boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists equipment_available text;
alter table public.profiles add column if not exists height_cm numeric;
alter table public.profiles add column if not exists weight_kg numeric;
alter table public.profiles add column if not exists height_unit text;
alter table public.profiles add column if not exists weight_unit text;

alter table public.profiles enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_own'
  ) then
    create policy profiles_select_own
      on public.profiles
      for select
      using (auth.uid() = id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_posts'
      and policyname = 'community_posts_select_all'
  ) then
    create policy community_posts_select_all
      on public.community_posts
      for select
      using (true);
  end if;
end $$;

create table if not exists public.community_friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_name text not null,
  friend_email text not null,
  weekly_workouts int not null default 0,
  added_at timestamptz not null default now()
);

create unique index if not exists community_friends_user_email_idx
  on public.community_friends(user_id, friend_email);

alter table public.community_friends enable row level security;

create table if not exists public.community_friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null,
  requester_email text not null,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null,
  recipient_email text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint community_friend_requests_not_self check (requester_id <> recipient_id)
);

create unique index if not exists community_friend_requests_requester_recipient_idx
  on public.community_friend_requests(requester_id, recipient_id);

create index if not exists community_friend_requests_recipient_status_idx
  on public.community_friend_requests(recipient_id, status);

create index if not exists community_friend_requests_requester_status_idx
  on public.community_friend_requests(requester_id, status);

alter table public.community_friend_requests enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friends'
      and policyname = 'community_friends_select_own'
  ) then
    create policy community_friends_select_own
      on public.community_friends
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_likes'
      and policyname = 'community_post_likes_select_all'
  ) then
    create policy community_post_likes_select_all
      on public.community_post_likes
      for select
      using (true);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friends'
      and policyname = 'community_friends_insert_own'
  ) then
    create policy community_friends_insert_own
      on public.community_friends
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_comments'
      and policyname = 'community_post_comments_select_all'
  ) then
    create policy community_post_comments_select_all
      on public.community_post_comments
      for select
      using (true);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friends'
      and policyname = 'community_friends_update_own'
  ) then
    create policy community_friends_update_own
      on public.community_friends
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friends'
      and policyname = 'community_friends_delete_own'
  ) then
    create policy community_friends_delete_own
      on public.community_friends
      for delete
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friend_requests'
      and policyname = 'community_friend_requests_select_participants'
  ) then
    create policy community_friend_requests_select_participants
      on public.community_friend_requests
      for select
      using (auth.uid() = requester_id or auth.uid() = recipient_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friend_requests'
      and policyname = 'community_friend_requests_insert_requester'
  ) then
    create policy community_friend_requests_insert_requester
      on public.community_friend_requests
      for insert
      with check (auth.uid() = requester_id and status = 'pending');
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friend_requests'
      and policyname = 'community_friend_requests_update_recipient'
  ) then
    create policy community_friend_requests_update_recipient
      on public.community_friend_requests
      for update
      using (auth.uid() = recipient_id)
      with check (auth.uid() = recipient_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_friend_requests'
      and policyname = 'community_friend_requests_delete_requester'
  ) then
    create policy community_friend_requests_delete_requester
      on public.community_friend_requests
      for delete
      using (auth.uid() = requester_id and status = 'pending');
  end if;
end $$;

create or replace function public.search_app_user_by_email(search_email text)
returns table (
  user_id uuid,
  full_name text,
  email text
)
language sql
security definer
set search_path = public, auth
as $$
  select
    u.id as user_id,
    coalesce(nullif(p.full_name, ''), split_part(u.email, '@', 1)) as full_name,
    lower(u.email) as email
  from auth.users u
  left join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(search_email))
    and u.deleted_at is null
  limit 1;
$$;

revoke all on function public.search_app_user_by_email(text) from public;
grant execute on function public.search_app_user_by_email(text) to authenticated;

create or replace function public.get_weekly_leaderboard_for_user(target_user_id uuid)
returns table (
  user_id uuid,
  user_name text,
  workouts_this_week int
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null or auth.uid() <> target_user_id then
    raise exception 'Not allowed';
  end if;

  return query
  with connected_emails as (
    select lower(cf.friend_email) as friend_email
    from public.community_friends cf
    where cf.user_id = target_user_id
  ),
  connected_users as (
    select u.id as user_id
    from auth.users u
    join connected_emails ce on lower(u.email) = ce.friend_email
    where u.deleted_at is null
  ),
  participants as (
    select target_user_id as user_id
    union
    select cu.user_id from connected_users cu
  ),
  workout_counts as (
    select
      p.user_id,
      count(ws.id)::int as workouts_this_week
    from participants p
    left join public.workout_sessions ws
      on ws.user_id = p.user_id
      and ws.completed_at >= (now() - interval '7 days')
    group by p.user_id
  )
  select
    wc.user_id,
    coalesce(nullif(pr.full_name, ''), split_part(au.email, '@', 1))::text as user_name,
    wc.workouts_this_week
  from workout_counts wc
  join auth.users au on au.id = wc.user_id
  left join public.profiles pr on pr.id = wc.user_id
  order by wc.workouts_this_week desc, user_name asc
  limit 15;
end;
$$;

revoke all on function public.get_weekly_leaderboard_for_user(uuid) from public;
grant execute on function public.get_weekly_leaderboard_for_user(uuid) to authenticated;

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id text not null,
  actor_name text not null,
  text text not null,
  workout_session_id text,
  created_at timestamptz not null default now()
);

alter table public.community_posts enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_posts'
      and policyname = 'community_posts_select_own'
  ) then
    create policy community_posts_select_own
      on public.community_posts
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_posts'
      and policyname = 'community_posts_insert_own'
  ) then
    create policy community_posts_insert_own
      on public.community_posts
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.community_post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists community_post_likes_post_user_idx
  on public.community_post_likes(post_id, user_id);

alter table public.community_post_likes enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_likes'
      and policyname = 'community_post_likes_select_own_posts'
  ) then
    create policy community_post_likes_select_own_posts
      on public.community_post_likes
      for select
      using (
        exists (
          select 1
          from public.community_posts p
          where p.id = post_id and p.user_id = auth.uid()
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_likes'
      and policyname = 'community_post_likes_insert_own'
  ) then
    create policy community_post_likes_insert_own
      on public.community_post_likes
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_likes'
      and policyname = 'community_post_likes_delete_own'
  ) then
    create policy community_post_likes_delete_own
      on public.community_post_likes
      for delete
      using (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.community_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  text text not null,
  created_at timestamptz not null default now()
);

alter table public.community_post_comments enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_comments'
      and policyname = 'community_post_comments_select_own_posts'
  ) then
    create policy community_post_comments_select_own_posts
      on public.community_post_comments
      for select
      using (
        exists (
          select 1
          from public.community_posts p
          where p.id = post_id and p.user_id = auth.uid()
        )
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_post_comments'
      and policyname = 'community_post_comments_insert_own'
  ) then
    create policy community_post_comments_insert_own
      on public.community_post_comments
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.community_challenges (
  id text primary key,
  title text not null,
  description text not null,
  target_workouts int not null,
  starts_on timestamptz not null,
  ends_on timestamptz not null
);

alter table public.community_challenges enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_challenges'
      and policyname = 'community_challenges_select_all'
  ) then
    create policy community_challenges_select_all
      on public.community_challenges
      for select
      using (true);
  end if;
end $$;

create table if not exists public.community_challenge_progress (
  id uuid primary key default gen_random_uuid(),
  challenge_id text not null references public.community_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  completed_workouts int not null default 0,
  updated_at timestamptz not null default now()
);

create unique index if not exists community_challenge_progress_user_challenge_idx
  on public.community_challenge_progress(user_id, challenge_id);

alter table public.community_challenge_progress enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_challenge_progress'
      and policyname = 'community_challenge_progress_select_own'
  ) then
    create policy community_challenge_progress_select_own
      on public.community_challenge_progress
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.community_challenge_logs (
  id uuid primary key default gen_random_uuid(),
  challenge_id text not null references public.community_challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  date_key date not null,
  workout_session_id text,
  created_at timestamptz not null default now()
);

create unique index if not exists community_challenge_logs_user_challenge_day_idx
  on public.community_challenge_logs(user_id, challenge_id, date_key);

alter table public.community_challenge_logs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_challenge_logs'
      and policyname = 'community_challenge_logs_select_own'
  ) then
    create policy community_challenge_logs_select_own
      on public.community_challenge_logs
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_challenge_logs'
      and policyname = 'community_challenge_logs_insert_own'
  ) then
    create policy community_challenge_logs_insert_own
      on public.community_challenge_logs
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_challenge_progress'
      and policyname = 'community_challenge_progress_insert_own'
  ) then
    create policy community_challenge_progress_insert_own
      on public.community_challenge_progress
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'community_challenge_progress'
      and policyname = 'community_challenge_progress_update_own'
  ) then
    create policy community_challenge_progress_update_own
      on public.community_challenge_progress
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null,
  completed_at timestamptz not null,
  synced_at timestamptz not null default now(),
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists workout_sessions_user_session_idx
  on public.workout_sessions(user_id, session_id);

alter table public.workout_sessions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'workout_sessions'
      and policyname = 'workout_sessions_select_own'
  ) then
    create policy workout_sessions_select_own
      on public.workout_sessions
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'workout_sessions'
      and policyname = 'workout_sessions_insert_own'
  ) then
    create policy workout_sessions_insert_own
      on public.workout_sessions
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'workout_sessions'
      and policyname = 'workout_sessions_update_own'
  ) then
    create policy workout_sessions_update_own
      on public.workout_sessions
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.nutrition_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  meal_type text not null,
  description text not null default '',
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists nutrition_meals_user_day_type_idx
  on public.nutrition_meals(user_id, date_key, meal_type);

alter table public.nutrition_meals enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'nutrition_meals'
      and policyname = 'nutrition_meals_select_own'
  ) then
    create policy nutrition_meals_select_own
      on public.nutrition_meals
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'nutrition_meals'
      and policyname = 'nutrition_meals_insert_own'
  ) then
    create policy nutrition_meals_insert_own
      on public.nutrition_meals
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'nutrition_meals'
      and policyname = 'nutrition_meals_update_own'
  ) then
    create policy nutrition_meals_update_own
      on public.nutrition_meals
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'nutrition_meals'
      and policyname = 'nutrition_meals_delete_own'
  ) then
    create policy nutrition_meals_delete_own
      on public.nutrition_meals
      for delete
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_insert_own'
  ) then
    create policy profiles_insert_own
      on public.profiles
      for insert
      with check (auth.uid() = id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_update_own'
  ) then
    create policy profiles_update_own
      on public.profiles
      for update
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;
end $$;

-- ============ Health Data Table (Phase 7) ============

create table if not exists public.health_data (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key text not null,
  steps int not null default 0,
  average_heart_rate int not null default 0,
  peak_heart_rate int not null default 0,
  calories_burned int not null default 0,
  active_minutes int not null default 0,
  distance int not null default 0,
  provider text not null,
  last_synced_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists health_data_user_date_idx
  on public.health_data(user_id, date_key);

alter table public.health_data enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'health_data'
      and policyname = 'health_data_select_own'
  ) then
    create policy health_data_select_own
      on public.health_data
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

create table if not exists public.user_badges (
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null,
  badge_title text not null,
  unlocked boolean not null default false,
  unlocked_at timestamptz,
  progress_text text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

alter table public.user_badges enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'user_badges'
      and policyname = 'user_badges_select_own'
  ) then
    create policy user_badges_select_own
      on public.user_badges
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'user_badges'
      and policyname = 'user_badges_insert_own'
  ) then
    create policy user_badges_insert_own
      on public.user_badges
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'user_badges'
      and policyname = 'user_badges_update_own'
  ) then
    create policy user_badges_update_own
      on public.user_badges
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'health_data'
      and policyname = 'health_data_insert_own'
  ) then
    create policy health_data_insert_own
      on public.health_data
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'health_data'
      and policyname = 'health_data_update_own'
  ) then
    create policy health_data_update_own
      on public.health_data
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;
