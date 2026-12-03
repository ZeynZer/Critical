-- Labo IA : poste de contrôle. À lancer sur une base neuve où schema.sql est collé : psql -f supabase/tests/ai.sql
do $$ declare z text := 'admin-secret-zzzzzzzzzzzzzzzzzzzzzzzz'; a text := 'player-secret-aaaaaaaaaaaaaaaaaaaaaaa'; r json;
begin
  perform register(z, 'Zeyn'); perform register(a, 'Ann'); update players set is_admin = true where name = 'Zeyn';
  r := ai_control_get(); assert (r->'value')::text = '{}', 'vide au départ : ' || r::text;
  begin perform admin_ai_set(a, '{"pause":true}'); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_ai_set(z, '{"hack":1}'); assert false; exception when others then assert sqlerrm = 'invalid_key', sqlerrm; end;
  begin perform admin_ai_set(z, '{"eps":2}'); assert false; exception when others then assert sqlerrm = 'invalid_value', sqlerrm; end;
  begin perform admin_ai_set(z, '{"minutes":"x"}'); assert false; exception when others then assert sqlerrm = 'invalid_value', sqlerrm; end;
  begin perform admin_ai_set(z, '{"pause":"oui"}'); assert false; exception when others then assert sqlerrm = 'invalid_value', sqlerrm; end;
  begin perform admin_ai_set(z, '{"pro":{"side":99}}'); assert false; exception when others then assert sqlerrm = 'invalid_value', sqlerrm; end;
  begin perform admin_ai_set(z, '{"pro":{"x":1}}'); assert false; exception when others then assert sqlerrm = 'invalid_key', sqlerrm; end;
  r := admin_ai_set(z, '{"pause":true,"eps":0.1,"minutes":20,"depth":2,"pro":{"side":4,"hold":7},"note":"<b>essai</b>"}');
  r := ai_control_get();
  assert (r->'value'->>'pause')::boolean and (r->'value'->>'eps')::numeric = 0.1 and (r->'value'->>'minutes')::int = 20, 'réglages : ' || r::text;
  assert (r->'value'->'pro'->>'side')::numeric = 4 and r->'value'->>'note' = 'bessai/b', 'pro + note nettoyée : ' || r::text;
  assert not has_table_privilege('anon', 'public.ai_control', 'update'), 'table fermée';
  raise notice 'ai OK';
end $$;
