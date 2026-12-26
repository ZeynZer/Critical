-- Badges spéciaux. À lancer sur une base neuve où schema.sql est collé.
do $$ declare z text := 'admin-secret-zzzzzzzzzzzzzzzzzzzzzzzz'; a text := 'player-secret-aaaaaaaaaaaaaaaaaaaaaaa'; r json;
begin
  perform register(z, 'Zeyn'); perform register(a, 'Assya'); update players set is_admin = true where name = 'Zeyn';
  assert json_array_length(get_profile('Assya')->'honors') = 0, 'aucun badge au départ';
  begin perform admin_honor(a, 'Assya', 'champion', 'Championne', '', true); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_honor(z, 'Personne', 'champion', 'Championne', '', true); assert false; exception when others then assert sqlerrm = 'not_found', sqlerrm; end;
  begin perform admin_honor(z, 'Assya', 'Bad Key', 'Championne', '', true); assert false; exception when others then assert sqlerrm = 'invalid_key', sqlerrm; end;
  begin perform admin_honor(z, 'Assya', 'champion', '<b>x</b>', '', true); assert false; exception when others then assert sqlerrm = 'invalid_label', sqlerrm; end;
  r := admin_honor(z, ' assya ', 'champion', 'Championne', 'Record mondial', true); assert r->>'name' = 'Assya', r::text;
  r := admin_honor(z, 'Assya', 'champion', 'Championne', 'Record mondial · 2,3 M', true); -- remplace, ne double pas
  r := get_profile('Assya'); assert json_array_length(r->'honors') = 1 and r->'honors'->0->>'d' = 'Record mondial · 2,3 M', r::text;
  assert json_array_length(admin_honors(z)) = 1, 'liste admin';
  r := submit_score(a, 'all', 4000, 2, 3, 1, '[1,5000,60,5000]'::jsonb, 400);
  assert (select l.honors->0->>'n' from leaderboard('all', 0, 10) l where l.name = 'Assya') = 'Championne', 'badge dans le classement';
  r := admin_honor(z, 'Assya', 'champion', '', '', false); assert json_array_length(get_profile('Assya')->'honors') = 0, 'retiré';
  raise notice 'honors OK';
end $$;
