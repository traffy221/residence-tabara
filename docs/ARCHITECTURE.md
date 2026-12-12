# Résidence Tabara — Architecture

> Proposition technique issue de `Contexte site Residence Tabara.md`. Les points ⚠️ du contexte
> restent **configurables** (base de données ou variables d'environnement), jamais codés en dur.

## 1. Schéma de base de données (Supabase / Postgres)

Migration : `supabase/migrations/20261212170747_init.sql` · Données de départ : `supabase/seed.sql`.

### Idée centrale : chambres physiques + offres

Une **unité** (`units`) est ce que le client réserve. Elle est soit une **chambre** (`kind = 'room'`),
soit un **ensemble** (`kind = 'bundle'` : « 1+2 », « 3 chambres », « villa entière », « maison entière »).
La table `unit_combinations` dit de quelles chambres un ensemble est composé.

**Règle de conflit unique** : deux unités sont en conflit si leurs ensembles de chambres se recoupent.
Une chambre « se contient elle-même ». Donc :

- réserver la chambre 1 bloque « 1+2 », « 3 chambres », « villa entière » (ils contiennent la chambre 1) ;
- réserver la villa bloque tout (elle contient toutes les chambres) ;
- réserver la chambre 3 ne bloque **pas** « 1+2 ».

Thiès est couvert dans les deux hypothèses : 4 chambres actives + un ensemble « maison entière »
(désactivé tant que le client n'a pas tranché ; il suffit de l'activer et de lui donner un tarif).

```
properties ─┬─< units ─┬─< rates
            │          ├─< unit_combinations (bundle → room)
            │          ├─< bookings
            │          ├─< blocks
            │          └─< external_calendars ─< external_events
            └─< media
site_settings (clé/valeur : RIB, WhatsApp, email gérant, délai d'expiration…)
admin_users   (user_id → auth.users)
```

| Table | Colonnes principales | Notes |
|---|---|---|
| `properties` | `id`, `slug` (`thies`, `saly`), `name`, `city`, `address`, `postal_code`, `lat`, `lng`, `whatsapp`, `email`, `check_in_from/until`, `check_out_from/until`, `content jsonb {fr,en}` (accroche, description, règles), `amenities text[]`, `house_rules text[]`, `is_published`, `sort_order` | Textes bilingues en JSON, éditables depuis le dashboard |
| `units` | `id`, `property_id`, `slug`, `kind` (`room`/`bundle`), `name jsonb`, `description jsonb`, `max_guests`, `bed_info jsonb`, `is_active`, `sort_order`, `ical_token` (secret de l'export iCal) | |
| `unit_combinations` | `bundle_id`, `room_id` (PK composite) | Trigger : même propriété, `bundle` → `room` |
| `rates` | `id`, `unit_id`, `label`, `amount` (FCFA entier), `period` (`night`/`week`/`month`), `min_nights`, `max_nights`, `valid_from`, `valid_to`, `priority`, `is_active` | « 15 000 dès 3 nuits » = 2e ligne avec `min_nights = 3` |
| `bookings` | `id`, `reference` (`TAB-XXXXXX`), `access_token`, `property_id`, `unit_id`, `check_in`, `check_out`, `nights` (généré), `guests`, `guest_name/email/phone`, `message`, `locale`, `status`, `total_amount`, `currency`, `price_breakdown jsonb`, `payment_method` (`bank_transfer`, extensible), `expires_at`, `paid_at`, `cancelled_at`, `cancel_reason`, `admin_notes` | Statuts : `pending_payment` (en attente de paiement) → `confirmed` / `cancelled` / `expired` |
| `blocks` | `id`, `unit_id`, `start_date`, `end_date` (exclusive), `reason` | Blocage manuel par le gérant |
| `external_calendars` | `id`, `unit_id`, `source` (`airbnb`/`booking`/`abritel`/`other`), `url`, `is_active`, `last_synced_at`, `last_status`, `last_error` | **Seulement les liens iCal**, aucun mot de passe |
| `external_events` | `id`, `calendar_id`, `unit_id`, `uid`, `start_date`, `end_date`, `summary` | Remplacés à chaque synchro (unique `calendar_id, uid`) |
| `media` | `id`, `property_id`, `unit_id?`, `storage_path`, `alt jsonb`, `sort_order` | Bucket Storage `media` (public en lecture) |
| `site_settings` | `key`, `value jsonb`, `is_public` | `bank_details` (privé, affiché seulement sur la page de confirmation), `whatsapp`, `admin_email`, `pending_expiry_hours` (48) |
| `admin_users` | `user_id` | Fonction `is_admin()` utilisée par la RLS |

**Toutes les dates de séjour sont des `date` (pas d'heure)**, intervalles semi-ouverts `[check_in, check_out)` :
un départ le 10 et une arrivée le 10 ne se chevauchent pas.

### Sécurité (RLS activée partout)

- Public (anon) : lecture des propriétés publiées, unités actives, combinaisons, tarifs actifs, médias,
  réglages `is_public`. **Aucun accès** aux réservations, blocages, calendriers externes.
- Occupation publique : fonction `public_occupancy(property_id, from, to)` (`security definer`) qui ne
  renvoie que `unit_id, start_date, end_date` — aucune donnée personnelle.
- Création de réservation : fonction `create_booking(...)` (`security definer`, appelée côté serveur) qui
  prend un **verrou par propriété** (`pg_advisory_xact_lock`), revérifie les conflits (réservations
  actives non expirées, blocages, événements iCal, en tenant compte des combinaisons) puis insère.
  C'est le garde-fou contre la double réservation simultanée sur le site.
- Gérant : `is_admin()` → lecture/écriture complète. Auth Supabase (email + mot de passe ou magic link).
- La clé `service_role` n'est utilisée que côté serveur (crons, création de réservation, emails).

### Prix

Moteur pur TypeScript (`src/lib/engine/pricing.ts`), testé :

1. Pour chaque nuit du séjour, on retient les tarifs actifs de l'unité valides à cette date et dont
   `min_nights ≤ durée totale ≤ max_nights`.
2. Parmi eux : `priority` la plus haute, puis `min_nights` le plus grand (le tarif dégressif l'emporte).
3. Coût de la nuit = `amount / (1 | 7 | 30)` selon `period`. Total arrondi au FCFA.

Exemples : Thiès 2 nuits = 36 000 ; 3 nuits = 45 000. Villa entière : tarif semaine
(`min_nights = 7`) et mois (`min_nights = 30`) ; 10 nuits = 350 000 × 10/7 = 500 000 (prorata, plafonné :
un séjour ne coûte jamais plus cher qu'un séjour plus long, donc 29 nuits = 850 000). Si aucun tarif ne s'applique (ex. villa < 7 nuits), l'unité
n'est pas réservable pour cette durée.

## 2. Arborescence Next.js

```
.
├── docs/ARCHITECTURE.md
├── messages/               fr.json, en.json (textes d'interface)
├── supabase/
│   ├── migrations/         SQL versionné
│   └── seed.sql            propriétés, unités, combinaisons, tarifs
├── src/
│   ├── proxy.ts            next-intl (FR sans préfixe, /en/...) + rafraîchissement session admin
│   ├── i18n/               routing.ts (chemins localisés), navigation.ts, request.ts
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx              en-tête, pied, bouton WhatsApp flottant
│   │   │   ├── page.tsx                accueil
│   │   │   ├── [property]/page.tsx     /thies, /saly (galerie, unités, tarifs, calendrier)
│   │   │   ├── reserver/page.tsx       /reserver · /en/book  (tunnel)
│   │   │   ├── reservation/[reference]/page.tsx  confirmation + RIB + référence
│   │   │   ├── contact/ · mentions-legales/ · conditions/ · confidentialite/
│   │   ├── admin/                      dashboard (FR, hors i18n, protégé)
│   │   │   ├── login/ · page.tsx (calendrier unifié + conflits)
│   │   │   ├── calendrier/ · reservations/ · revenus/ · tarifs/ · maisons/ · plateformes/ · reglages/
│   │   ├── api/
│   │   │   ├── cron/expire-bookings/route.ts
│   │   │   ├── cron/sync-ical/route.ts
│   │   │   └── ical/[token]/route.ts   export .ics par unité
│   │   ├── sitemap.ts · robots.ts
│   ├── components/         ui/ (boutons, champs), site/ (vitrine), booking/, admin/
│   └── lib/
│       ├── engine/         dates, availability, pricing (+ *.test.ts) — cœur métier pur
│       ├── data/           accès données (Supabase, ou démo en mémoire sans Supabase)
│       ├── supabase/       clients server / browser / service
│       ├── email/          Resend + gabarits FR/EN
│       ├── ical/           parse (node-ical) + export
│       └── seo/            JSON-LD, métadonnées, hreflang
└── vercel.json             crons
```

### URLs (FR par défaut, sans préfixe)

| Page | FR | EN |
|---|---|---|
| Accueil | `/` | `/en` |
| Thiès | `/thies` | `/en/thies` |
| Saly | `/saly` | `/en/saly` |
| Réserver | `/reserver` | `/en/book` |
| Confirmation | `/reservation/TAB-…?t=…` | `/en/booking/TAB-…?t=…` |
| Contact | `/contact` | `/en/contact` |
| Mentions légales | `/mentions-legales` | `/en/legal-notice` |
| CGV / annulation | `/conditions` | `/en/terms` |
| Confidentialité | `/confidentialite` | `/en/privacy` |

## 3. Choix et hypothèses

- **Mode démo** : sans variables Supabase, le site tourne avec les données du seed en mémoire
  (pratique pour développer et montrer la maquette au client). En production, Supabase est requis.
- `cacheComponents` désactivé (rendu classique + `revalidate`) : plus simple avec next-intl et des
  données éditées depuis le dashboard.
- Paiement : `payment_method` et `paid_at` sur `bookings` ; un futur paiement en ligne ajoutera un
  fournisseur sans toucher au moteur de disponibilité.
- Expiration : `expires_at = created_at + pending_expiry_hours`. Le moteur ignore déjà une demande
  expirée même si le cron n'est pas encore passé ; le cron passe le statut à `expired` et prévient.
- iCal : les événements importés bloquent l'unité. Si un événement importé chevauche une réservation
  du site, le dashboard affiche un **conflit**.
