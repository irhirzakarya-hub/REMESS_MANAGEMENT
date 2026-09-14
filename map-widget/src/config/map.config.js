/**
 * @file map.config.js
 * @description Configuration centrale de la carte mondiale interactive.
 *              Ce fichier regroupe tous les paramètres configurables de la carte :
 *              vue initiale, limites géographiques, URLs des tuiles et styles visuels.
 *              Il suffit de modifier ce fichier pour adapter la carte au projet principal
 *              sans toucher à la logique métier.
 *
 * @author      Équipe MAPPERSONEL
 * @version     1.0.0
 */

/**
 * @constant MAP_CONFIG
 * @description Paramètres d'initialisation de la carte Leaflet.
 */
export const MAP_CONFIG = {
  /**
   * Coordonnées du centre initial de la carte [latitude, longitude].
   * Ici centré sur le Maroc et l'Afrique du Nord.
   */
  center: [28, -5],

  /** Niveau de zoom initial au chargement de la page. */
  zoom: 3,

  /** Niveau de zoom minimum autorisé (empêche de trop dézoomer). */
  minZoom: 2,

  /** Niveau de zoom maximum autorisé. */
  maxZoom: 20,

  /**
   * Limites géographiques de la carte.
   * L'utilisateur ne peut pas naviguer en dehors de ces coordonnées.
   * Format : [[lat_min, lon_min], [lat_max, lon_max]]
   */
  maxBounds: [
    [-90, -180],
    [90, 180]
  ],
};

/**
 * @constant TILE_CONFIG
 * @description Configuration de la couche de tuiles (fond de carte).
 *
 * Couche utilisée : Google Maps Hybrid (Satellite + Labels)
 *
 * Paramètres importants de l'URL :
 *  - lyrs=y  : mode "Hybrid" (satellite + noms de lieux)
 *  - hl=ar   : langue des étiquettes en Arabe
 *  - gl=MA   : contexte géographique = Maroc (supprime les frontières
 *              et noms liés à la "République Sahraouie" dans les tuiles Google)
 *
 * ⚠️  IMPORTANT : Ces tuiles Google sont non-officielles et gratuites pour
 *     un usage de développement/démonstration. Pour un usage en production,
 *     il est recommandé d'utiliser l'API Google Maps officielle avec une clé API.
 */
export const TILE_CONFIG = {
  url: 'https://mt1.google.com/vt/lyrs=y&hl=fr&gl=MA&x={x}&y={y}&z={z}',
  attribution: '&copy; Google Maps',
};

/**
 * @constant GEOJSON_PATH
 * @description Chemin vers le fichier GeoJSON personnalisé des pays du monde.
 * Ce fichier est généré par le script `scripts/prepare-map.js`
 * et est servi statiquement depuis le dossier `public/`.
 */
export const GEOJSON_PATH = '/world.geojson';

/**
 * @constant STYLE_CONFIG
 * @description Configuration des styles visuels des polygones (frontières des pays).
 */
export const STYLE_CONFIG = {
  /** Style par défaut pour tous les pays. */
  default: {
    weight: 1,
    color: 'rgba(255, 255, 255, 0.4)', // Frontière blanche semi-transparente
    fillOpacity: 0,                     // Remplissage transparent (laisse voir le terrain)
    opacity: 1,
  },

  /** Style appliqué au survol (hover) d'un pays. */
  hover: {
    weight: 2,
    color: '#ffffff', // Frontière blanche pleine au survol
  },

  /** Style spécifique pour le Maroc (frontières rouges bien visibles). */
  morocco: {
    weight: 3,
    color: '#e74c3c', // Rouge vif
    fillOpacity: 0,
  },

  /** Style appliqué au survol du Maroc. */
  moroccoHover: {
    weight: 3,
    color: '#ffffff',
  },
};
