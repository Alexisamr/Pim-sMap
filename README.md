# Pim'sMap

Application web mobile-first (PWA installable sur smartphone) permettant de recenser, comparer et cartographier en temps réel les prix des biscuits Pim's selon le magasin où ils sont vendus.

## Fonctionnalités

- **Synchronisation temps réel multi-téléphones (Firebase Firestore)** : chaque relevé enregistré sur un téléphone est sauvegardé en ligne et mis à jour instantanément sur tous les autres appareils.
- **Carte interactive (Leaflet + OpenStreetMap)** : affichage des magasins découverts par la communauté avec le meilleur prix visible sur chaque marqueur (vert = bas, orange = moyen, rouge = cher par rapport à la moyenne globale) et position GPS en temps réel.
- **Détection automatique du magasin en 4G (API Overpass)** : repérage des supermarchés, épiceries et boulangeries autour de l'utilisateur avec repli réseau 4G/Wi-Fi en intérieur et bouton « Saisir manuellement » accessible à tout moment.
- **Ajout rapide en rafale** : possibilité d'enregistrer plusieurs parfums à la suite dans un même magasin, avec alerte « Bon plan » lorsque le prix saisi est inférieur à la moyenne.
- **Catalogue des parfums** : prix moyen, prix minimum (et magasin associé) et prix maximum pour les 4 parfums officiels (Orange, Framboise, Fraise, Poire).
- **Classement** : Top 10 des magasins les moins chers, Top 10 des plus chers, moyenne globale et comparaison par enseigne.
- **Profil & Historique** : édition/suppression des relevés, statistiques personnelles, badges ludiques et mode sombre/clair.
- **PWA installable** : manifest complet, service worker (`vite-plugin-pwa`), icônes Android/iOS, fonctionnement hors ligne et bouton d'installation intégré.

## Lancer le projet en local

### Prérequis

- Node.js 18 ou supérieur
- npm

### Installation et démarrage

```bash
npm install
npm run dev
```

L'application est disponible sur `http://localhost:3000`.

### Compilation de production et prévisualisation

```bash
npm run build
npm run preview
```

Les fichiers compilés sont générés dans le dossier `dist/`.

## Variables d'environnement à configurer sur Vercel

Toutes les variables côté client doivent commencer par le préfixe `VITE_`. La configuration Firebase est incluse dans `firebase-applet-config.json` (et peut être surchargée via les variables `VITE_FIREBASE_*` ci-dessous), tandis qu'OpenStreetMap et Overpass sont gratuits sans clé.

Variables optionnelles (listées dans `.env.example`) :

| Variable | Obligatoire | Description |
| --- | --- | --- |
| `VITE_OVERPASS_API_URL` | Non | Instance Overpass personnalisée (par défaut `https://overpass-api.de/api/interpreter`). |
| `VITE_MAP_TILE_URL` | Non | Serveur de tuiles cartographiques personnalisé (par défaut OpenStreetMap). |
| `VITE_FIREBASE_API_KEY` | Non | Clé API web Firebase (surcharge optionnelle de `firebase-applet-config.json`). |
| `VITE_FIREBASE_PROJECT_ID` | Non | Identifiant du projet Firebase. |
| `VITE_FIREBASE_APP_ID` | Non | Identifiant de l'application web Firebase. |
| `VITE_FIREBASE_AUTH_DOMAIN` | Non | Domaine d'authentification Firebase. |
| `VITE_FIREBASE_FIRESTORE_DATABASE_ID` | Non | Identifiant de la base Firestore utilisée. |

## Déployer sur Vercel

1. Poussez ce dépôt sur GitHub (branche principale `main`).
2. Connectez le dépôt dans [Vercel](https://vercel.com) :
   - **Framework Preset** : `Vite`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`
3. Ajoutez si besoin vos variables `VITE_...` dans **Settings > Environment Variables**.
4. Déployez : Vercel fournit automatiquement le **HTTPS** (indispensable pour la géolocalisation et l'installation PWA). Le fichier `vercel.json` redirige toutes les routes SPA vers `index.html`.
5. Chaque nouveau commit sur la branche principale déclenche un déploiement automatique.

---

*Projet non officiel, Pim's est une marque de LU.*
