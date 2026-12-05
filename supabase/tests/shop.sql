-- Boutique : catalogue. À lancer sur une base neuve où schema.sql est collé : psql -f supabase/tests/shop.sql
do $$ declare z text := 'admin-secret-zzzzzzzzzzzzzzzzzzzzzzzz'; a text := 'player-secret-aaaaaaaaaaaaaaaaaaaaaaa'; r json; c integer;
begin
  perform register(z, 'Zeyn'); perform register(a, 'Ann'); update players set is_admin = true where name = 'Zeyn';
  r := shop_list(); assert r::text = '[]', 'vide : ' || r::text;
  begin perform admin_shop_set(a, '[]'); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_shop_set(z, '{"a":1}'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  begin perform admin_shop_set(z, '[{"id":"A B","def":{},"price":10}]'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  begin perform admin_shop_set(z, '[{"id":"a","def":{},"price":0}]'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  begin perform admin_shop_set(z, '[{"id":"a","def":{},"price":"x"}]'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  begin perform admin_shop_set(z, '[{"id":"a","def":[],"price":5}]'); assert false; exception when others then assert sqlerrm = 'invalid_items', sqlerrm; end;
  c := admin_shop_set(z, '[{"id":"a","def":{"name":"A"},"price":300,"tag":"<b>Neuf</b>"},{"id":"b","def":{"name":"B"},"price":900,"featured":true},{"id":"c","def":{},"price":5,"enabled":false}]');
  assert c = 3, 'insérés : ' || c;
  r := shop_list(); assert json_array_length(r) = 2 and r->0->>'id' = 'b' and r->1->>'tag' = 'bNeuf/b', 'liste : ' || r::text;
  c := admin_shop_set(z, '[{"id":"a","def":{},"price":1}]'); assert c = 1, 'remplacé : ' || c;
  assert not has_table_privilege('anon', 'public.shop_items', 'select'), 'table fermée';
  raise notice 'shop OK';
end $$;
