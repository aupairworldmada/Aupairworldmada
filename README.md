# AuPairworld-Mada · Connexion

Page de connexion responsive centrée sur l’image de référence jointe (`public/images/aupairworld-mada-login.webp`), utilisée comme background intégral `cover / center center / no-repeat`. Le dépôt de départ ne contenait que ce README : il n’y avait ni application, ni routes, ni schéma de données, ni fournisseur d’authentification à intégrer. Cette livraison ajoute donc une page autonome plutôt que de supposer ou remplacer une architecture existante.

## Démarrer

```sh
npm install
cp .env.example .env.local
# renseigner les variables Supabase (aucune clé service_role)
npm run dev
```

Build production : `npm run build`.

## Déployer sur Render

Le fichier `render.yaml` configure le site statique, la commande de build, la publication de `dist` et les réécritures SPA nécessaires aux liens `/reset-password` et `/auth/callback`.

1. Poussez cette branche vers le dépôt GitHub connecté à Render.
2. Dans Render, choisissez **New → Blueprint**, sélectionnez le dépôt et la branche `arena/959e7ce4-aupairworldmada`, puis appliquez `render.yaml`.
3. Dans les variables d’environnement du service, renseignez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` avec l’URL HTTPS et la clé publique du projet Supabase. N’utilisez jamais la clé `service_role`.
4. Après le déploiement, ajoutez le domaine `*.onrender.com` attribué par Render dans Supabase Auth → URL Configuration (Site URL et Redirect URLs), avec `/auth/callback` et `/reset-password`.
5. Si l’application cible dispose d’une vraie page privée, remplacez `VITE_AUTHENTICATED_PATH=/app` par sa route réelle avant de rebuilder. Les inscriptions publiques sont activées (`VITE_PUBLIC_SIGNUP=true`) à la demande; vérifiez la confirmation par e-mail et les protections anti-abus dans Supabase avant d’ouvrir le site au public. Google/Facebook restent masqués tant qu’ils ne sont pas configurés.

Je ne peux pas lancer la création du service Render depuis cette session : l’intégration Render n’est pas disponible. Le Blueprint ci-dessus permet de le créer depuis le tableau de bord Render.

### Configuration Supabase Auth

- Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` / publishable key. Ce sont les identifiants publics destinés au client; ne jamais utiliser une clé `service_role` dans une variable `VITE_*`.
- Utiliser l’URL HTTPS du projet et servir ce site en HTTPS (localhost est toléré pour le développement). Auth utilise le flux PKCE, la persistance de session et le rafraîchissement de token gérés par Supabase Auth. Supabase gère le stockage sécurisé des mots de passe, le hachage, la validation des identifiants, l’envoi de reset et les limites/règles configurées sur le projet; aucun mot de passe n’est stocké par cette interface.
- Dans Supabase Auth → URL Configuration, définir l’URL du site et autoriser les redirections `/auth/callback` et `/reset-password` sur vos domaines. Configurer aussi les modèles d’e-mail.
- Google/Facebook sont absents par défaut. Pour un fournisseur réellement activé dans Supabase **et** configuré chez son fournisseur OAuth, inscrire `google`, `facebook` ou les deux dans `VITE_OAUTH_PROVIDERS` (par exemple `google,facebook`). Les boutons ne s’affichent pas sinon.
- L’inscription réelle par e-mail est activée dans le Blueprint Render (`VITE_PUBLIC_SIGNUP=true`) conformément à la demande. Dans Supabase, imposez la confirmation d’adresse e-mail et configurez les limites de débit/anti-abus avant d’exposer le service; remettez la variable à `false` si l’inscription publique n’est pas souhaitée.
- `VITE_AUTHENTICATED_PATH` définit une destination relative sûre à l’origine, avec `/app` par défaut. L’application cible doit ensuite vérifier côté serveur/session Supabase chaque accès et résoudre les permissions via ses sources d’autorité existantes. Cette page ne lit ni ne modifie des rôles et ne peut pas accorder d’accès.

## Sécurité et limites de portée

Les erreurs de connexion/récupération restent génériques. Le chemin `next` est limité aux URL relatives afin d’éviter les redirections externes. L’authentification et les appels au changement du mot de passe passent par Supabase Auth; aucune logique de validation côté client n’est utilisée comme contrôle d’autorisation. HTTPS est exigé hors localhost. La protection XSS/CSRF, la limitation des tentatives, les sessions et l’authentification multifacteur restent à garantir par la configuration Supabase et par toute application/backend protégé; il n’existe aucun backend ni schéma à administrer dans ce dépôt.

Aucune donnée, table, clé, relation ou utilisateur n’a été modifié. Le repo de départ était un commit initial sans fichiers applicatifs ou base de données, il n’était donc pas possible de tester des comptes réels, la déconnexion, une redirection spécifique aux rôles, ou des parcours protégés. `/app` est un point de sortie de connexion configurable, pas une page privée créée ici.
