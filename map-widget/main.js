/**
 * @file main.js
 * @description Point d'entrée principal de l'application de carte mondiale interactive.
 *
 *              Ce fichier est le chef d'orchestre de l'application :
 *               1. Importe les styles CSS et la bibliothèque Leaflet.
 *               2. Initialise la carte Leaflet avec la configuration centralisée.
 *               3. Ajoute la couche de tuiles (fond de carte Google Maps Hybrid).
 *               4. Charge le fichier GeoJSON des pays (pré-traité par `scripts/prepare-map.js`).
 *               5. Crée et ajoute la couche des pays interactifs sur la carte.
 *
 * @requires    leaflet         - Bibliothèque de cartographie interactive.
 * @requires    ./src/config/map.config.js      - Paramètres centralisés de la carte.
 * @requires    ./src/layers/countryLayer.js    - Module de création de la couche des pays.
 * @requires    ./src/styles/map.css            - Styles CSS de l'application.
 *
 * @author      Équipe MAPPERSONEL
 * @version     1.0.0
 *
 * @example
 *   // Pour intégrer cette carte dans un projet existant :
 *   // 1. Copiez le dossier MAPPERSONEL dans votre projet.
 *   // 2. Assurez-vous que `public/world.geojson` existe (exécuter `node scripts/prepare-map.js`).
 *   // 3. Importez ce fichier ou intégrez le composant dans votre framework.
 */

// ── Imports CSS ─────────────────────────────────────────────────────────────
import 'leaflet/dist/leaflet.css';          // Styles obligatoires de Leaflet
import './src/styles/map.css';              // Styles personnalisés de la carte

// ── Imports JS ──────────────────────────────────────────────────────────────
import L from 'leaflet';
import { MAP_CONFIG, TILE_CONFIG, GEOJSON_PATH } from './src/config/map.config.js';
import { createCountryLayer } from './src/layers/countryLayer.js';

// ════════════════════════════════════════════════════════════════════════════
// ÉTAPE 1 : Initialisation de la carte Leaflet
// ════════════════════════════════════════════════════════════════════════════

/**
 * @type {L.Map} Instance principale de la carte Leaflet.
 * Utilise les paramètres de `MAP_CONFIG` (centre, zoom, limites géographiques).
 */
const map = L.map('map', {
  center:    MAP_CONFIG.center,
  zoom:      MAP_CONFIG.zoom,
  minZoom:   MAP_CONFIG.minZoom,
  maxZoom:   MAP_CONFIG.maxZoom,
  maxBounds: MAP_CONFIG.maxBounds,
});

// ════════════════════════════════════════════════════════════════════════════
// ÉTAPE 2 : Ajout de la couche de tuiles (fond de carte)
// ════════════════════════════════════════════════════════════════════════════

/**
 * Couche de tuiles Google Maps Hybrid avec étiquettes en Arabe et
 * localisation géographique Maroc (`gl=MA`).
 *
 * ⚙️  Pour changer le fond de carte, modifiez `TILE_CONFIG.url` dans `map.config.js`.
 */
L.tileLayer(TILE_CONFIG.url, {
  maxZoom:     MAP_CONFIG.maxZoom,
  attribution: TILE_CONFIG.attribution,
}).addTo(map);

// ════════════════════════════════════════════════════════════════════════════
// ÉTAPE 3 : Chargement du GeoJSON et ajout de la couche des pays
// ════════════════════════════════════════════════════════════════════════════

/**
 * Charge le fichier GeoJSON depuis le serveur statique, puis crée et ajoute
 * la couche interactive des pays sur la carte.
 *
 * Le fichier `world.geojson` est une version modifiée des données mondiales où
 * la géométrie du Maroc et du Sahara Occidental ont été fusionnées en un seul pays.
 * Ce fichier est généré par `scripts/prepare-map.js`.
 *
 * @see scripts/prepare-map.js
 */
fetch(GEOJSON_PATH)
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Impossible de charger le GeoJSON : ${response.status} ${response.statusText}`);
    }
    return response.json();
  })
  .then((geojsonData) => {
    // Création de la couche interactive des pays
    const countryLayer = createCountryLayer(geojsonData);
    countryLayer.addTo(map);
  })
  .catch((error) => {
    console.error('[MAPPERSONEL] Erreur de chargement du GeoJSON :', error);
  });
