# Résidence Tabara — site de réservation

Site bilingue FR/EN (Thiès + Saly) avec réservation directe, paiement par virement,
dashboard gérant et synchronisation iCal Airbnb / Booking / Abritel.
Architecture et schéma : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Stack : Next.js 16 (App Router) · TypeScript · Tailwind 4 · Supabase · next-intl · node-ical · Resend · Vitest.

## Démarrer en local (mode démo)

```bash
npm install
npm run dev:demo   # http://localhost:3000 — tableau de bord : http://localhost:3000/admin
npm run dev        # avec la vraie base, si .env.local est rempli
npm test           # moteur de disponibilité/prix + iCal
```

En mode démo, le site tourne sur les données de `src/lib/data/fixtures.ts` et des réservations d'exemple
**en mémoire** (perdues au redémarrage) et le dashboard est ouvert sans connexion
(hors production uniquement). Les emails sont journalisés dans la console.

## Mise en production

1. **Supabase** (projet au nom du client) :
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push                     # applique supabase/migrations
   ```
   Puis exécuter `supabase/seed.sql` dans l'éditeur SQL du dashboard Supabase.
2. **Compte gérant** : créer l'utilisateur dans Supabase → Authentication → Users, puis :
   ```sql
   insert into admin_users (user_id) select id from auth.users where email = 'gerant@exemple.sn';
   ```
   Dans Authentication → Sign In / Providers, désactiver les inscriptions (« Allow new users to sign up »).
   Dans Authentication → URL configuration, ajouter `https://<domaine>/admin/auth/callback`.
3. **Variables d'environnement** : copier `.env.example` (Vercel → Settings → Environment Variables).
   `CRON_SECRET` est obligatoire en production (sinon les crons sont refusés).
4. **Resend** : **acheter le domaine avant le lancement**, le vérifier dans Resend (DNS SPF/DKIM),
   puis renseigner `RESEND_API_KEY` et `EMAIL_FROM` (ex. `reservations@<domaine>`). Avec l'adresse de test
   `onboarding@resend.dev`, Resend ne délivre qu'à l'email du propriétaire du compte : les clients ne
   recevraient rien (un avertissement est journalisé en production).
5. **Tableau de bord** → *Réglages* : RIB et numéro WhatsApp ; → *Maisons* : photos, textes, équipements, horaires.
6. **Tableau de bord** → *Plateformes* : coller les liens d'export de chaque annonce, et copier
   les liens d'export du site dans chaque plateforme.

Sécurité : en production sans Supabase, le dashboard, la prise de réservation et les crons sont **refusés**
(fail-closed). Les crons exigent `Authorization: Bearer $CRON_SECRET` ; sans `CRON_SECRET`, ils sont refusés.

Crons (`vercel.json`) : expiration des demandes non payées toutes les heures, import iCal toutes les 30 min.
Le plan Vercel Hobby n'autorise ni l'usage commercial ni les crons plus fréquents qu'une fois par jour : prévoir **Pro**.

### Netlify (site de test)

`netlify.toml` et `netlify/functions/` remplacent `vercel.json` : mêmes tâches, mêmes horaires. Variables à saisir dans
Netlify : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
L'adresse du site est lue automatiquement. Une adresse en `netlify.app` n'est pas indexée par Google.

## Modifier les données de départ

`src/lib/data/fixtures.ts` est la source unique ; régénérer le seed avec `npm run seed:generate`.
En production, tout se modifie depuis le dashboard (tarifs, textes, chambres, dates bloquées).

## Points ouverts (à confirmer avec le client)

- Thiès : location par chambre (actif) ou maison entière (unité `maison-entiere` créée, **inactive, sans tarif**).
- Saly : adresse, équipements, horaires, règles, capacités (2 pers. par chambre par défaut).
- Villa entière : séjour < 7 nuits non réservable. Dès 7 nuits : prix = min(prorata semaine, tarif mois) —
  le prix ne baisse jamais quand le séjour s'allonge (règle générale du moteur, testée).
- RIB, numéro WhatsApp, liens iCal, domaine, politique d'annulation / caution, textes légaux (`src/content/legal.ts`).
- Droits sur les photos.
