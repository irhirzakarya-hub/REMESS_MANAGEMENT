/**
 * @file map-widget.js
 * @description API publique complete du widget carte mondiale interactive.
 *
 *   Ce fichier est le SEUL a importer dans votre projet.
 *   Il expose initMap() qui retourne un objet MapWidget avec 8 methodes.
 *
 * @module  map-widget
 * @version 3.0.0
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * GUIDE DE DEMARRAGE RAPIDE
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * 1. INITIALISATION
 *    import { initMap } from './map-widget/src/map-widget.js';
 *    const map = initMap('#map');
 *
 * 2. AJOUTER UN MARQUEUR (pin)
 *    map.addMarker(33.97, -6.84, { title: 'Rabat', color: '#3498db' });
 *
 * 3. AJOUTER PLUSIEURS POINTS D'UN COUP
 *    map.addPoints([
 *      { lat: 33.97, lng: -6.84, title: 'Rabat',      color: '#3498db' },
 *      { lat: 33.57, lng: -7.59, title: 'Casablanca', color: '#e74c3c' },
 *      { lat: 31.63, lng: -7.98, title: 'Marrakech',  color: '#f39c12' },
 *    ]);
 *
 * 4. COLORER UN PAYS
 *    map.colorRegion('FR', '#3498db');        // France en bleu
 *    map.colorRegion('MA', '#e74c3c', 0.6);   // Maroc en rouge, opacite 60%
 *
 * 5. ECOUTER LES CLICS SUR LES PAYS
 *    map.onCountryClick((country) => {
 *      console.log(country.name);  // "Maroc", "France"...
 *      console.log(country.iso2);  // "MA", "FR"...
 *      console.log(country.iso3);  // "MAR", "FRA"...
 *    });
 *
 * 6. REINITIALISER
 *    map.reset();          // Supprime marqueurs + couleurs + recentre
 *    map.resetRegion('FR'); // Reinitialise UN seul pays
 *    map.resetAllRegions(); // Reinitialise tous les pays colores
 *
 * 7. NETTOYAGE (React / composants)
 *    return () => map.remove(); // Dans useEffect cleanup
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * INTEGRATION REACT
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *   import { useEffect, useRef } from 'react';
 *   import { initMap } from './map-widget/src/map-widget.js';
 *
 *   export default function MapComponent() {
 *     const ref = useRef(null);
 *
 *     useEffect(() => {
 *       const map = initMap(ref.current);
 *       map.onCountryClick((c) => console.log(c.name));
 *       return () => map.remove(); // cleanup au demontage
 *     }, []);
 *
 *     return <div ref={ref} style={{ width: '100%', height: '500px' }} />;
 *   }
 */

import 'leaflet/dist/leaflet.css';
import './styles/map.css';

import L from 'leaflet';
import { MAP_CONFIG, TILE_CONFIG, GEOJSON_PATH } from './config/map.config.js';
import { createCountryLayer } from './layers/countryLayer.js';

/**
 * Initialise la carte mondiale dans un conteneur HTML.
 *
 * @param {string | HTMLElement} container
 *   Selecteur CSS (ex: '#map') ou element HTML (ex: ref.current).
 *
 * @param {Object}   [options={}]                Options — toutes facultatives.
 * @param {number[]} [options.center]            Centre [lat, lng]. Defaut: [28, -5] (Maroc).
 * @param {number}   [options.zoom]              Zoom initial. Defaut: 3.
 * @param {number}   [options.minZoom]           Zoom minimum. Defaut: 2.
 * @param {number}   [options.maxZoom]           Zoom maximum. Defaut: 20.
 * @param {string}   [options.geojsonPath]       Chemin vers world.geojson. Defaut: '/world.geojson'.
 * @param {Function} [options.onCountryClick]    Raccourci : callback clic pays au demarrage.
 *
 * @returns {MapWidget} Objet avec l'API complete (voir methodes ci-dessous).
 *
 * @throws {Error} Si le conteneur est introuvable dans le DOM.
 */
export function initMap(container, options = {}) {

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 1 — Resolution du conteneur DOM
  // ══════════════════════════════════════════════════════════════════════════

  let el;

  if (typeof container === 'string') {
    // Cas 1 : selecteur CSS — ex: '#map', '.my-container', '[data-map]'
    el = document.querySelector(container);
    if (!el) {
      throw new Error(
        `[map-widget] Element introuvable : "${container}". ` +
        "Verifiez que l'element existe dans le DOM avant d'appeler initMap()."
      );
    }
  } else if (container instanceof HTMLElement) {
    // Cas 2 : element HTML direct — ex: document.getElementById('map') ou ref.current
    el = container;
  } else {
    throw new Error(
      '[map-widget] Le parametre "container" doit etre un selecteur CSS ' +
      "(string) ou un HTMLElement. Exemple : initMap('#map') ou initMap(ref.current)"
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 2 — Fusion options + valeurs par defaut
  // ══════════════════════════════════════════════════════════════════════════

  const config = {
    /** Centre initial de la carte [latitude, longitude] */
    center:      options.center      ?? MAP_CONFIG.center,
    /** Niveau de zoom au chargement */
    zoom:        options.zoom        ?? MAP_CONFIG.zoom,
    /** Zoom minimum (empeche de trop dezoomer) */
    minZoom:     options.minZoom     ?? MAP_CONFIG.minZoom,
    /** Zoom maximum */
    maxZoom:     options.maxZoom     ?? MAP_CONFIG.maxZoom,
    /** Limites globales — empeche de sortir du globe */
    maxBounds:   MAP_CONFIG.maxBounds,
    /** Chemin vers le fichier GeoJSON des pays */
    geojsonPath: options.geojsonPath ?? GEOJSON_PATH,
  };

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 3 — Etat interne du widget (prive)
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Registre des couches GeoJSON par code ISO.
   * Peuple apres le chargement asynchrone du GeoJSON.
   * Cle : ISO2 ou ISO3 | Valeur : { layer: L.Layer, feature: Object }
   * @type {Map<string, {layer: L.Layer, feature: Object}>}
   */
  let layerRegistry = new Map();

  /**
   * Tableau de tous les marqueurs ajoutes via addMarker() / addPoints().
   * Utilise par reset() pour les supprimer.
   * @type {L.Marker[]}
   */
  const markers = [];

  /**
   * Couleurs personnalisees appliquees via colorRegion().
   * Cle : code ISO | Valeur : { color: string, opacity: number }
   * Utilise par resetRegion() et resetAllRegions().
   * @type {Map<string, {color: string, opacity: number}>}
   */
  const customColors = new Map();

  /**
   * Callback actif pour les clics sur les pays.
   * Modifiable apres initialisation via map.onCountryClick(fn).
   * On utilise un proxy dans createCountryLayer() pour que le changement
   * soit pris en compte sans reconstruire la couche GeoJSON.
   * @type {Function|null}
   */
  let clickCallback = options.onCountryClick || null;

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 4 — Creation de la carte Leaflet
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Instance Leaflet principale.
   * Exposee publiquement via mapWidget.leaflet pour acces avance.
   * @type {L.Map}
   */
  const leafletMap = L.map(el, {
    center:             config.center,
    zoom:               config.zoom,
    minZoom:            config.minZoom,
    maxZoom:            config.maxZoom,
    maxBounds:          config.maxBounds,
    /** Viscosity = 1 : empeche totalement de sortir des maxBounds */
    maxBoundsViscosity: 1.0,
    zoomControl:        true,
  });

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 5 — Fond de carte (Tile Layer)
  // ══════════════════════════════════════════════════════════════════════════

  /**
   * Couche Google Maps Hybrid configuree pour le Maroc.
   * Parametres importants de l'URL :
   *   lyrs=y : mode Hybride (satellite + labels)
   *   hl=fr  : etiquettes en Francais
   *   gl=MA  : contexte geographique Maroc (supprime les frontieres du Sahara Occ.)
   */
  L.tileLayer(TILE_CONFIG.url, {
    attribution: TILE_CONFIG.attribution,
    maxZoom:     config.maxZoom,
  }).addTo(leafletMap);

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 6 — Chargement GeoJSON et creation de la couche des pays
  // ══════════════════════════════════════════════════════════════════════════

  fetch(config.geojsonPath)
    .then(res => {
      if (!res.ok) {
        throw new Error(
          `[map-widget] Echec du chargement GeoJSON : ${config.geojsonPath} (HTTP ${res.status})`
        );
      }
      return res.json();
    })
    .then(data => {

      // createCountryLayer() retourne { layer, registry }
      const { layer, registry } = createCountryLayer(data, {
        /**
         * Proxy callback — appelle clickCallback dynamiquement.
         * Pourquoi un proxy ? Pour permettre de changer le callback APRES
         * l'initialisation via map.onCountryClick(fn) sans reconstruire
         * toute la couche GeoJSON (operation couteuse).
         */
        onCountryClick: (countryData) => {
          if (typeof clickCallback === 'function') {
            clickCallback(countryData);
          }
        },
      });

      // Stockage du registre pour les methodes colorRegion, resetRegion, etc.
      layerRegistry = registry;

      // Ajout de la couche a la carte
      layer.addTo(leafletMap);
    })
    .catch(err => {
      console.error('[map-widget] Erreur chargement donnees geographiques :', err);
    });

  // ══════════════════════════════════════════════════════════════════════════
  // ETAPE 7 — API PUBLIQUE DU WIDGET (MapWidget)
  // ══════════════════════════════════════════════════════════════════════════

  const mapWidget = {

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Instance Leaflet brute.
     * Acces direct a toute l'API Leaflet si les methodes du widget ne suffisent pas.
     * @type {L.Map}
     *
     * @example
     * map.leaflet.setView([31.79, -7.09], 6);           // Zoom sur le Maroc
     * map.leaflet.fitBounds([[27, -14], [36, -1]]);      // Adapter la vue
     * map.leaflet.on('moveend', () => console.log('vue changee'));
     */
    leaflet: leafletMap,

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Ajoute un marqueur (pin) a des coordonnees precisees.
     *
     * @param {number} lat - Latitude.
     * @param {number} lng - Longitude.
     * @param {Object} [opts={}]               - Options d'affichage.
     * @param {string} [opts.title]            - Titre dans le popup.
     * @param {string} [opts.description]      - Description dans le popup.
     * @param {string} [opts.color='#e74c3c']  - Couleur du pin (CSS).
     * @param {boolean}[opts.openPopup=false]  - Ouvrir le popup immediatement.
     *
     * @returns {L.Marker} Instance du marqueur (pour manipulation avancee).
     *
     * @example Marqueur simple
     * map.addMarker(33.97, -6.84, { title: 'Rabat' });
     *
     * @example Marqueur complet
     * map.addMarker(33.57, -7.59, {
     *   title: 'Casablanca',
     *   description: 'Capitale economique',
     *   color: '#2ecc71',
     *   openPopup: true,
     * });
     */
    addMarker(lat, lng, opts = {}) {
      const {
        title       = '',
        description = '',
        color       = '#e74c3c',
        openPopup   = false,
      } = opts;

      /**
       * Icone personnalisee : cercle colore avec bordure blanche.
       * On utilise L.divIcon (HTML/CSS) plutot que L.icon (image)
       * pour eviter les dependances d'images et permettre la colorisation dynamique.
       */
      const icon = L.divIcon({
        className: '', // Classe vide pour eviter les styles Leaflet par defaut
        html: `<div style="
          width: 14px;
          height: 14px;
          background: ${color};
          border: 2px solid #fff;
          border-radius: 50%;
          box-shadow: 0 2px 6px rgba(0,0,0,0.5);
          cursor: pointer;
          transition: transform 0.15s ease;
        "></div>`,
        iconSize:   [14, 14], // Taille totale de l'icone
        iconAnchor: [7, 7],   // Point d'ancrage = centre du cercle
      });

      // Creation du marqueur Leaflet avec l'icone personnalisee
      const marker = L.marker([lat, lng], { icon });

      // Ajout du popup si au moins un texte est fourni
      if (title || description) {
        marker.bindPopup(`
          <div class="map-popup">
            ${title       ? `<strong>${title}</strong>` : ''}
            ${description ? `<p style="margin:4px 0 0;font-size:12px;opacity:0.8">${description}</p>` : ''}
          </div>
        `);
      }

      // Ajout a la carte
      marker.addTo(leafletMap);

      // Ouverture immediate du popup si demandee
      if (openPopup && (title || description)) marker.openPopup();

      // Stockage interne pour suppression lors de reset()
      markers.push(marker);

      return marker;
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Ajoute plusieurs marqueurs d'un seul appel.
     * Raccourci pour appeler addMarker() en boucle.
     *
     * @param {Array<Object>} points - Tableau de points.
     * @param {number}  points[].lat         - Latitude. (obligatoire)
     * @param {number}  points[].lng         - Longitude. (obligatoire)
     * @param {string}  [points[].title]     - Titre popup.
     * @param {string}  [points[].description] - Description popup.
     * @param {string}  [points[].color]     - Couleur du pin.
     * @param {boolean} [points[].openPopup] - Ouvrir popup immediatement.
     *
     * @returns {L.Marker[]} Tableau des marqueurs crees (les invalides sont ignores).
     *
     * @example Villes du Maroc
     * map.addPoints([
     *   { lat: 33.97, lng: -6.84,  title: 'Rabat',     color: '#3498db' },
     *   { lat: 33.57, lng: -7.59,  title: 'Casablanca',color: '#e74c3c' },
     *   { lat: 31.63, lng: -7.98,  title: 'Marrakech', color: '#f39c12' },
     *   { lat: 34.02, lng: -5.00,  title: 'Fes',       color: '#9b59b6' },
     *   { lat: 35.17, lng: -5.27,  title: 'Tanger',    color: '#1abc9c' },
     * ]);
     *
     * @example Depuis une API
     * fetch('/api/locations')
     *   .then(r => r.json())
     *   .then(data => map.addPoints(data));
     */
    addPoints(points = []) {
      if (!Array.isArray(points)) {
        console.warn('[map-widget] addPoints() attend un tableau. Exemple : addPoints([{lat, lng, title}])');
        return [];
      }

      return points
        .map(({ lat, lng, ...rest }) => {
          // Validation : lat et lng sont obligatoires et doivent etre des nombres
          if (typeof lat !== 'number' || typeof lng !== 'number') {
            console.warn('[map-widget] Point ignore (lat/lng invalides) :', { lat, lng, ...rest });
            return null;
          }
          return this.addMarker(lat, lng, rest);
        })
        .filter(Boolean); // Supprime les null (points invalides ignores)
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Colore l'interieur d'un pays par son code ISO.
     * Supporte les codes ISO 3166-1 alpha-2 (2 lettres) et alpha-3 (3 lettres).
     * La couleur est memorisee pour pouvoir etre reinitlisee via resetRegion().
     *
     * @param {string} isoCode           - Code ISO du pays (ex: 'MA', 'MAR', 'FR', 'FRA').
     * @param {string} color             - Couleur CSS (ex: '#3498db', 'rgba(255,0,0,0.5)', 'red').
     * @param {number} [opacity=0.5]     - Opacite du remplissage : 0 (invisible) a 1 (plein).
     *
     * @returns {boolean} true = pays trouve et colore, false = pays introuvable.
     *
     * @example Couleurs simples
     * map.colorRegion('MA', '#e74c3c');           // Maroc en rouge
     * map.colorRegion('FR', '#3498db', 0.3);      // France en bleu semi-transparent
     * map.colorRegion('SEN', '#f39c12', 0.6);     // Senegal en orange (ISO3)
     *
     * @example Carte de chaleur manuelle
     * const data = { MA: 95, FR: 72, DE: 61, ES: 44 };
     * Object.entries(data).forEach(([iso, val]) => {
     *   map.colorRegion(iso, val > 80 ? '#e74c3c' : val > 60 ? '#f39c12' : '#2ecc71');
     * });
     */
    colorRegion(isoCode, color, opacity = 0.5) {
      if (!isoCode || !color) {
        console.warn('[map-widget] colorRegion(isoCode, color) : les deux parametres sont requis.');
        return false;
      }

      const key   = isoCode.toUpperCase();
      const entry = layerRegistry.get(key);

      if (!entry) {
        // Le GeoJSON est peut-etre encore en chargement (asynchrone)
        console.warn(
          `[map-widget] Pays introuvable : "${isoCode}". ` +
          "Si la carte vient de s'initialiser, attendez le chargement du GeoJSON."
        );
        return false;
      }

      // Application du style de couleur sur le polygone Leaflet
      entry.layer.setStyle({
        fillColor:   color,
        fillOpacity: opacity,
      });

      // Memorisation pour resetRegion() / resetAllRegions()
      customColors.set(key, { color, opacity });

      return true;
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Reinitialise la couleur d'UN pays specifique a son style par defaut.
     *
     * @param {string} isoCode - Code ISO2 ou ISO3 du pays.
     * @returns {boolean} true = reinitialise, false = pays introuvable.
     *
     * @example
     * map.colorRegion('FR', '#3498db'); // France en bleu
     * // ... plus tard ...
     * map.resetRegion('FR');            // France revient au style par defaut
     */
    resetRegion(isoCode) {
      if (!isoCode) return false;

      const key   = isoCode.toUpperCase();
      const entry = layerRegistry.get(key);

      if (!entry) {
        console.warn(`[map-widget] resetRegion : pays introuvable : "${isoCode}".`);
        return false;
      }

      // Retour au remplissage transparent (style par defaut pour les non-Maroc)
      entry.layer.setStyle({ fillColor: '', fillOpacity: 0 });

      // Suppression de la memorisation
      customColors.delete(key);

      return true;
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Reinitialise les couleurs de TOUS les pays colores via colorRegion().
     * N'affecte pas les marqueurs.
     *
     * @returns {void}
     *
     * @example
     * // Colorer plusieurs pays
     * map.colorRegion('FR', '#3498db');
     * map.colorRegion('ES', '#e74c3c');
     * map.colorRegion('DE', '#2ecc71');
     * // Tout reinitialiser
     * map.resetAllRegions();
     */
    resetAllRegions() {
      // Parcours de toutes les couleurs memorisees et reinitialisation
      for (const key of customColors.keys()) {
        const entry = layerRegistry.get(key);
        if (entry) {
          entry.layer.setStyle({ fillColor: '', fillOpacity: 0 });
        }
      }
      // Vidage du registre des couleurs
      customColors.clear();
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Definit (ou remplace) le callback declenche au clic sur un pays.
     *
     * Peut etre appele a tout moment, meme apres l'initialisation.
     * Le changement est immediat grace au proxy dans createCountryLayer().
     *
     * @param {Function} callback - Fonction recevant les donnees du pays clique.
     *
     * Proprietes de l'objet recu :
     * @param {string}  callback.name         - Nom traduit (Francais).
     * @param {string}  callback.iso2         - Code ISO 3166-1 alpha-2, ex: "MA".
     * @param {string}  callback.iso3         - Code ISO 3166-1 alpha-3, ex: "MAR".
     * @param {string}  callback.originalName - Nom anglais du dataset.
     * @param {Object}  callback.latlng       - Coordonnees du clic { lat, lng }.
     * @param {Object}  callback.feature      - Feature GeoJSON brut (usage avance).
     *
     * @returns {void}
     *
     * @example Affichage simple
     * map.onCountryClick((c) => {
     *   document.getElementById('pays').textContent = c.name + ' (' + c.iso2 + ')';
     * });
     *
     * @example Avec colorRegion
     * let lastClicked = null;
     * map.onCountryClick((c) => {
     *   if (lastClicked) map.resetRegion(lastClicked);  // Deselectionner l'ancien
     *   map.colorRegion(c.iso2, '#3498db', 0.4);        // Selectionner le nouveau
     *   lastClicked = c.iso2;
     * });
     *
     * @example React avec useState
     * map.onCountryClick((c) => setSelectedCountry(c));
     */
    onCountryClick(callback) {
      if (typeof callback !== 'function') {
        console.warn('[map-widget] onCountryClick() attend une fonction en parametre.');
        return;
      }
      // Mise a jour directe de la variable — active immediatement via le proxy
      clickCallback = callback;
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Reinitialisation complete de la carte.
     *
     * Effectue dans l'ordre :
     *  1. Supprime tous les marqueurs (addMarker / addPoints).
     *  2. Reinitialise toutes les couleurs (colorRegion).
     *  3. Recentre la carte sur la vue initiale (center + zoom de depart).
     *
     * NE reinitialise PAS : le callback onCountryClick.
     *
     * @returns {void}
     *
     * @example
     * document.getElementById('btn-reset').addEventListener('click', () => {
     *   map.reset();
     * });
     */
    reset() {
      // 1. Suppression de tous les marqueurs de la carte
      markers.forEach(marker => marker.remove());
      markers.length = 0; // Vide le tableau (conserve la reference)

      // 2. Reinitialisation de toutes les couleurs personnalisees
      this.resetAllRegions();

      // 3. Retour a la vue d'origine
      leafletMap.setView(config.center, config.zoom);
    },

    // ────────────────────────────────────────────────────────────────────────
    /**
     * Detruit completement la carte et libere toutes les ressources memoire.
     *
     * A appeler lors du demontage du composant pour eviter les fuites memoire.
     * Apres remove(), le widget n'est plus utilisable.
     *
     * @returns {void}
     *
     * @example React useEffect cleanup
     * useEffect(() => {
     *   const map = initMap(ref.current);
     *   return () => map.remove(); // Appele automatiquement au demontage
     * }, []);
     *
     * @example Vue.js onUnmounted
     * onUnmounted(() => map.remove());
     */
    remove() {
      leafletMap.remove();
    },

  }; // fin mapWidget

  return mapWidget;
}
