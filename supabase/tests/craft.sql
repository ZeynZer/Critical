-- Atelier partagé. À lancer sur une base neuve où schema.sql est collé : psql -f supabase/tests/craft.sql
do $$ declare z text := 'admin-secret-zzzzzzzzzzzzzzzzzzzzzzzz'; a text := 'player-secret-aaaaaaaaaaaaaaaaaaaaaaa'; b text := 'player-secret-bbbbbbbbbbbbbbbbbbbbbbb'; r json;
begin
  perform register(z, 'Zeyn'); perform register(a, 'Ann'); perform register(b, 'Bob'); update players set is_admin = true where name = 'Zeyn';
  r := pulse(a); assert (r->>'craft')::boolean = false, 'pas d''accès : ' || r::text;
  begin perform craft_sync(a, '[]'); assert false; exception when others then assert sqlerrm = 'not_allowed', sqlerrm; end;
  begin perform admin_craft_grant(a, 'Bob', true); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_craft_grant(z, 'Personne', true); assert false; exception when others then assert sqlerrm = 'not_found', sqlerrm; end;
  r := admin_craft_grant(z, ' ann ', true); assert r->>'name' = 'Ann', 'accordé : ' || r::text;
  r := pulse(a); assert (r->>'craft')::boolean, 'accès : ' || r::text;
  r := pulse(z); assert (r->>'craft')::boolean, 'admin : ' || r::text;
  begin perform craft_sync(a, '{"a":1}'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  begin perform craft_sync(a, '[{"id":"A B","def":{}}]'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  begin perform craft_sync(a, '[{"id":"x","def":[]}]'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  r := craft_sync(a, '[{"id":"m1","def":{"name":"Un"}},{"id":"m2","def":{"name":"Deux"}}]'); assert (r->>'n')::int = 2, 'sync : ' || r::text;
  r := craft_sync(a, '[{"id":"m2","def":{"name":"Deux bis"}}]'); assert (r->>'n')::int = 1, 'suppression : ' || r::text;
  perform craft_sync(z, '[{"id":"z1","def":{"name":"Moi"}}]');
  r := admin_crafted(z); assert json_array_length(r) = 1 and r->0->>'name' = 'Ann' and r->0->'def'->>'name' = 'Deux bis', 'créés : ' || r::text;
  r := admin_crafters(z); assert json_array_length(r) = 1 and (r->0->>'n')::int = 1, 'créateurs : ' || r::text;
  begin perform admin_crafted(a); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  perform admin_craft_grant(z, 'Ann', false);
  begin perform craft_sync(a, '[]'); assert false; exception when others then assert sqlerrm = 'not_allowed', sqlerrm; end;
  assert not has_table_privilege('anon', 'public.crafted', 'select'), 'table fermée';
  raise notice 'craft OK';
end $$;
