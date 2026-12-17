do $$ declare u text := 'user-secret-ssssssssssssssssssss'; v text := 'user-secret-tttttttttttttttttttt'; r json;
begin
  perform register(u, 'Sam'); perform register(v, 'Tia');
  r := submit_score(u, 'bowl', 4000, 2, 3, 1, '[1,5000,60,5000]'::jsonb, 400); assert (r->>'rank')::int = 1, 'soupe classée';
  r := submit_score(v, 'bowl', 6000, 2, 3, 1, '[1,5000,60,5000,120,5000]'::jsonb, 400); assert (r->>'rank')::int = 1 and (r->>'total')::int = 2, 'meilleur score en tête';
  assert (select count(*) from leaderboard('bowl', 0, 10)) = 2 and (select count(*) from leaderboard('all', 0, 10)) = 0 and (select count(*) from leaderboard('blitz', 0, 10)) = 0, 'tableaux séparés';
  assert (my_rank(u, 'bowl')->>'rank')::int = 2, 'rang personnel';
  begin perform submit_score(u, 'bowl', 999999, 2, 3, 1, '[1,5000]'::jsonb, 400); assert false; exception when others then assert sqlerrm = 'implausible', sqlerrm; end;
  raise notice 'SOUPE OK';
end $$;
