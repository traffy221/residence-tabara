-- Généré par scripts/generate-seed.ts — ne pas modifier à la main.
insert into properties (id, slug, name, city, address, postal_code, country_code, lat, lng, whatsapp, email, check_in_from, check_in_until, check_out_from, check_out_until, content, amenities, is_published, sort_order) values
  ('11111111-1111-4111-8111-111111111111', 'thies', 'Résidence Tabara', 'Thiès', '466 Route de Fandène, Cité Ouvrière Ballabey', '21002', 'SN', 14.7968926, -16.9082577, null, null, '15:00', '22:00', '08:00', '12:00', '{"fr":{"tagline":"Maison d''hôtes à Thiès — calme, sécurisée et chaleureuse","description":"Au cœur du quartier Thiès-Nord, la Résidence Tabara vous accueille dans une maison de quatre chambres, chacune équipée d''un grand lit king-size. Sur place, un salon commun, un coin cuisine équipé, un jardin et un parking gardé la nuit.\n\nAvec son accès facile à la ville, c''est une bonne adresse pour une étape comme pour un séjour plus long, en famille, entre amis ou pour le travail.","rules":"Non-fumeur · Animaux non admis · Pas de fêtes"},"en":{"tagline":"Guesthouse in Thiès — quiet, secure and welcoming","description":"In the heart of the Thiès-Nord neighbourhood, Résidence Tabara welcomes you to a four-bedroom house, each room with a king-size bed. On site you will find a shared lounge, an equipped kitchenette, a garden and parking guarded at night.\n\nWith easy access to the city, it works well for a stopover or a longer stay, with family, friends or for work.","rules":"No smoking · No pets · No parties"}}'::jsonb, array['wifi', 'air_conditioning', 'tv', 'workspace', 'kitchen', 'free_parking', 'night_guard', 'garden', 'self_check_in', 'room_lock', 'smoke_detector', 'outdoor_cameras']::text[], true, 1),
  ('22222222-2222-4222-8222-222222222222', 'saly', 'Villa Tabara', 'Saly', null, null, 'SN', 14.4426403, -17.0208702, null, null, '15:00', null, null, '12:00', '{"fr":{"tagline":"Villa avec piscine à Saly, à quelques pas de la plage","description":"La Villa Tabara se trouve dans une résidence pleine de verdure, à quelques pas de la plage et à 5 minutes du centre de Saly. Elle compte trois chambres, deux au rez-de-chaussée et une en mezzanine, un séjour, une cuisine équipée, une piscine et une terrasse.\n\nLouez une chambre, plusieurs, ou la villa entière à la semaine ou au mois.","rules":"Pas de fêtes · Calme de 21h à 10h · Un chien accepté, sur demande","extras":"électricité et climatisation, à régler en supplément","nearby":"Restaurant Can Sirere | 6 min à pied\nRestaurant Le Petit Zing | 8 min à pied\nGolf de Saly | 9 min à pied\nVillage artisanal | 11 min à pied\nRestaurant Le Bambou | 13 min à pied\nMusée Khelcom | 2 min en voiture"},"en":{"tagline":"Villa with pool in Saly, a few steps from the beach","description":"Villa Tabara sits in a leafy residence, a few steps from the beach and 5 minutes from the centre of Saly. It has three bedrooms, two on the ground floor and one on the mezzanine, a living room, an equipped kitchen, a pool and a terrace.\n\nBook one room, several, or the whole villa by the week or month.","rules":"No parties · Quiet from 9 pm to 10 am · One dog welcome, on request","extras":"electricity and air conditioning, charged separately","nearby":"Can Sirere restaurant | 6 min walk\nLe Petit Zing restaurant | 8 min walk\nSaly golf course | 9 min walk\nCraft village | 11 min walk\nLe Bambou restaurant | 13 min walk\nKhelcom museum | 2 min by car"}}'::jsonb, array['pool', 'sea_view', 'wifi', 'air_conditioning', 'full_kitchen', 'terrace', 'tv', 'free_parking', 'garden', 'balcony', 'washing_machine', 'fan', 'safety_detectors']::text[], true, 2)
on conflict (id) do nothing;

insert into units (id, property_id, slug, kind, name, description, bed_info, max_guests, is_active, sort_order) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'chambre-1', 'room', '{"fr":"Chambre 1","en":"Bedroom 1"}'::jsonb, '{"fr":"Climatisation, télévision connectée et grands placards","en":"Air conditioning, smart TV and large wardrobes"}'::jsonb, '{"fr":"1 lit king-size (matelas d''appoint possible)","en":"1 king-size bed (extra floor mattress possible)"}'::jsonb, 2, true, 1),
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'chambre-2', 'room', '{"fr":"Chambre 2","en":"Bedroom 2"}'::jsonb, '{"fr":"Climatisation, télévision connectée et grands placards","en":"Air conditioning, smart TV and large wardrobes"}'::jsonb, '{"fr":"1 lit king-size (matelas d''appoint possible)","en":"1 king-size bed (extra floor mattress possible)"}'::jsonb, 2, true, 2),
  ('aaaaaaaa-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111', 'chambre-3', 'room', '{"fr":"Chambre 3","en":"Bedroom 3"}'::jsonb, '{"fr":"Climatisation, télévision connectée et grands placards","en":"Air conditioning, smart TV and large wardrobes"}'::jsonb, '{"fr":"1 lit king-size (matelas d''appoint possible)","en":"1 king-size bed (extra floor mattress possible)"}'::jsonb, 2, true, 3),
  ('aaaaaaaa-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111', 'chambre-4', 'room', '{"fr":"Chambre 4","en":"Bedroom 4"}'::jsonb, '{"fr":"Climatisation, télévision connectée et grands placards","en":"Air conditioning, smart TV and large wardrobes"}'::jsonb, '{"fr":"1 lit king-size (matelas d''appoint possible)","en":"1 king-size bed (extra floor mattress possible)"}'::jsonb, 2, true, 4),
  ('aaaaaaaa-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'maison-entiere', 'bundle', '{"fr":"Maison entière (4 chambres)","en":"Whole house (4 bedrooms)"}'::jsonb, '{}'::jsonb, '{}'::jsonb, 8, false, 5),
  ('aaaaaaaa-0000-4000-8000-000000000011', '22222222-2222-4222-8222-222222222222', 'chambre-1', 'room', '{"fr":"Chambre 1 (rez-de-chaussée)","en":"Bedroom 1 (ground floor)"}'::jsonb, '{}'::jsonb, '{"fr":"1 grand lit","en":"1 large double bed"}'::jsonb, 2, true, 1),
  ('aaaaaaaa-0000-4000-8000-000000000012', '22222222-2222-4222-8222-222222222222', 'chambre-2', 'room', '{"fr":"Chambre 2 (rez-de-chaussée)","en":"Bedroom 2 (ground floor)"}'::jsonb, '{}'::jsonb, '{"fr":"1 grand lit","en":"1 large double bed"}'::jsonb, 2, true, 2),
  ('aaaaaaaa-0000-4000-8000-000000000013', '22222222-2222-4222-8222-222222222222', 'chambre-3', 'room', '{"fr":"Chambre 3 (mezzanine)","en":"Bedroom 3 (mezzanine)"}'::jsonb, '{}'::jsonb, '{"fr":"1 lit double","en":"1 double bed"}'::jsonb, 2, true, 3),
  ('aaaaaaaa-0000-4000-8000-000000000014', '22222222-2222-4222-8222-222222222222', 'chambres-1-2', 'bundle', '{"fr":"Chambres 1 + 2","en":"Bedrooms 1 + 2"}'::jsonb, '{}'::jsonb, '{}'::jsonb, 4, true, 4),
  ('aaaaaaaa-0000-4000-8000-000000000015', '22222222-2222-4222-8222-222222222222', 'trois-chambres', 'bundle', '{"fr":"Les 3 chambres","en":"All 3 bedrooms"}'::jsonb, '{}'::jsonb, '{}'::jsonb, 6, true, 5),
  ('aaaaaaaa-0000-4000-8000-000000000016', '22222222-2222-4222-8222-222222222222', 'villa-entiere', 'bundle', '{"fr":"Villa entière","en":"Whole villa"}'::jsonb, '{}'::jsonb, '{"fr":"3 lits doubles et 1 lit simple dans le séjour","en":"3 double beds and 1 single bed in the living room"}'::jsonb, 7, true, 6)
on conflict (id) do nothing;

insert into unit_combinations (bundle_id, room_id) values
  ('aaaaaaaa-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000001'),
  ('aaaaaaaa-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000002'),
  ('aaaaaaaa-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000003'),
  ('aaaaaaaa-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000004'),
  ('aaaaaaaa-0000-4000-8000-000000000014', 'aaaaaaaa-0000-4000-8000-000000000011'),
  ('aaaaaaaa-0000-4000-8000-000000000014', 'aaaaaaaa-0000-4000-8000-000000000012'),
  ('aaaaaaaa-0000-4000-8000-000000000015', 'aaaaaaaa-0000-4000-8000-000000000011'),
  ('aaaaaaaa-0000-4000-8000-000000000015', 'aaaaaaaa-0000-4000-8000-000000000012'),
  ('aaaaaaaa-0000-4000-8000-000000000015', 'aaaaaaaa-0000-4000-8000-000000000013'),
  ('aaaaaaaa-0000-4000-8000-000000000016', 'aaaaaaaa-0000-4000-8000-000000000011'),
  ('aaaaaaaa-0000-4000-8000-000000000016', 'aaaaaaaa-0000-4000-8000-000000000012'),
  ('aaaaaaaa-0000-4000-8000-000000000016', 'aaaaaaaa-0000-4000-8000-000000000013')
on conflict (bundle_id, room_id) do nothing;

insert into rates (id, unit_id, label, amount, period, min_nights, max_nights, valid_from, valid_to, priority, is_active) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'Nuit', 18000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000001', 'Dès 3 nuits', 15000, 'night', 3, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000002', 'Nuit', 18000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000002', 'Dès 3 nuits', 15000, 'night', 3, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000003', 'Nuit', 18000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000006', 'aaaaaaaa-0000-4000-8000-000000000003', 'Dès 3 nuits', 15000, 'night', 3, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000004', 'Nuit', 18000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000008', 'aaaaaaaa-0000-4000-8000-000000000004', 'Dès 3 nuits', 15000, 'night', 3, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000009', 'aaaaaaaa-0000-4000-8000-000000000011', 'Nuit', 30000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000010', 'aaaaaaaa-0000-4000-8000-000000000012', 'Nuit', 30000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000011', 'aaaaaaaa-0000-4000-8000-000000000013', 'Nuit', 35000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000012', 'aaaaaaaa-0000-4000-8000-000000000014', 'Nuit', 50000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000013', 'aaaaaaaa-0000-4000-8000-000000000015', 'Nuit', 75000, 'night', 1, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000014', 'aaaaaaaa-0000-4000-8000-000000000016', 'Semaine', 350000, 'week', 7, null, null, null, 0, true),
  ('bbbbbbbb-0000-4000-8000-000000000015', 'aaaaaaaa-0000-4000-8000-000000000016', 'Mois (30 nuits)', 850000, 'month', 30, null, null, null, 0, true)
on conflict (id) do nothing;

insert into site_settings (key, value, is_public) values
  ('pending_expiry_hours', '48'::jsonb, false),
  ('bank_details', '{"holder":null,"bank":null,"iban":null,"rib":null,"bic":null,"note":null}'::jsonb, false),
  ('whatsapp', 'null'::jsonb, true)
on conflict (key) do nothing;
