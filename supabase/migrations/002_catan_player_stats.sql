-- プレイヤー別戦績集計ビュー（完走試合ベース）
create or replace view public.catan_player_stats
with (security_invoker = true) as
select
  (p->>'name') as player_name,
  coalesce((p->>'isBot')::boolean, false) as is_bot,
  count(*)::integer as games,
  count(*) filter (where coalesce((p->>'isWinner')::boolean, false))::integer as wins,
  round(
    100.0 * count(*) filter (where coalesce((p->>'isWinner')::boolean, false)) / nullif(count(*), 0),
    1
  ) as win_rate_pct,
  round(avg((p->>'vp')::numeric), 2) as avg_vp,
  max((p->>'vp')::integer) as max_vp,
  round(avg(coalesce((p->>'luck')::numeric, 0)), 1) as avg_luck,
  count(*) filter (where m.mode = 'standard')::integer as standard_games,
  count(*) filter (where m.mode = 'ck')::integer as ck_games,
  max(coalesce(m.finished_at, m.started_at)) as last_played_at
from public.catan_matches m
cross join lateral jsonb_array_elements(m.players) as p
where m.status = 'finished'
  and (p->>'name') is not null
  and (p->>'name') <> ''
group by (p->>'name'), coalesce((p->>'isBot')::boolean, false)
order by wins desc, win_rate_pct desc, games desc;

grant select on public.catan_player_stats to anon, authenticated;
