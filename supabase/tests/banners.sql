-- Bannières. À lancer sur une base neuve où schema.sql est collé.
do $$ declare z text := 'admin-secret-zzzzzzzzzzzzzzzzzzzzzzzz'; a text := 'player-secret-aaaaaaaaaaaaaaaaaaaaaaa'; r json;
begin
  perform register(z, 'Zeyn'); perform register(a, 'Assya'); update players set is_admin = true where name = 'Zeyn';
  begin perform admin_banner_set(a, 'abcd', '{}', null, null); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_banners(a); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_banner_give(a, 'abcd', 'Assya', true); assert false; exception when others then assert sqlerrm = 'forbidden', sqlerrm; end;
  begin perform admin_banner_set(z, 'A b', '{}', null, null); assert false; exception when others then assert sqlerrm = 'invalid_key', sqlerrm; end;
  begin perform admin_banner_set(z, 'abcd', '[]', null, null); assert false; exception when others then assert sqlerrm = 'invalid_def', sqlerrm; end;
  begin perform admin_banner_set(z, 'abcd', jsonb_build_object('t', repeat('x', 9000)), null, null); assert false; exception when others then assert sqlerrm = 'invalid_def', sqlerrm; end;
  begin perform admin_banner_set(z, 'abcd', '{}', '{nulle}', null); assert false; exception when others then assert sqlerrm = 'invalid_page', sqlerrm; end;
  perform admin_banner_set(z, 'abcd', '{"title":"Reine"}', null, null); assert json_array_length(banners_get()) = 0, 'sans page : pas publique';
  perform admin_banner_set(z, 'abcd', '{"title":"Reine"}', '{social,play}', 24); r := banners_get(); assert json_array_length(r) = 1 and r->0->'def'->>'title' = 'Reine', r::text;
  update banners set until = now() - interval '1 minute'; assert json_array_length(banners_get()) = 0, 'expirée';
  begin perform admin_banner_give(z, 'abcd', 'Personne', true); assert false; exception when others then assert sqlerrm = 'not_found', sqlerrm; end;
  r := admin_banner_give(z, 'abcd', ' assya ', true); assert r->>'name' = 'Assya';
  assert get_profile('Assya')->'banner'->>'title' = 'Reine', 'profil';
  r := submit_score(a, 'all', 4000, 2, 3, 1, '[1,5000,60,5000]'::jsonb, 400);
  assert (select l.banner->>'title' from leaderboard('all', 0, 10) l where l.name = 'Assya') = 'Reine', 'podium';
  assert admin_banners(z)->0->'who'->>0 = 'Assya', 'porteurs';
  perform admin_banner_give(z, 'abcd', 'Assya', false); assert get_profile('Assya')->>'banner' is null, 'retirée';
  perform admin_banner_give(z, 'abcd', 'Assya', true); perform admin_banner_set(z, 'abcd', null, null, null);
  assert get_profile('Assya')->>'banner' is null and json_array_length(admin_banners(z)) = 0, 'supprimée';
  raise notice 'banners OK';
end $$;
