/**
 * @file countryLayer.js
 * @description Module responsable de la couche GeoJSON des pays.
 *
 *   Nouveautes v2 :
 *    - Retourne { layer, registry } au lieu de la couche seule.
 *    - registry = Map<isoCode, {layer, feature}> pour acces direct par ISO.
 *    - Support du callback externe onCountryClick.
 *
 * @module  layers/countryLayer
 * @version 2.0.0
 */

import L from 'leaflet';
import { getCountryStyle, getHoverStyle, getResetStyle } from './countryStyle.js';
import { getArabicName } from '../utils/nameTranslator.js';

/**
 * Cree la couche GeoJSON interactive des pays du monde.
 *
 * @param {Object}   geojsonData              - Donnees GeoJSON (de prepare-map.js).
 * @param {Object}   [options={}]             - Options de configuration.
 * @param {Function} [options.onCountryClick] - Callback au clic sur un pays.
 *   Recoit : { name, iso2, iso3, originalName, latlng, feature }
 *
 * @returns {{ layer: L.GeoJSON, registry: Map<string, {layer, feature}> }}
 *   layer    — Couche Leaflet prete a etre ajoutee a la carte.
 *   registry — Registre des pays par ISO2/ISO3 pour colorRegion() etc.
 *
 * @example
 * const { layer, registry } = createCountryLayer(data, {
 *   onCountryClick: (c) => console.log(c.name, c.iso2),
 * });
 * layer.addTo(map);
 */
export function createCountryLayer(geojsonData, options = {}) {
  const { onCountryClick } = options;

  /**
   * Registre interne — cle : ISO2 ou ISO3 en majuscules, valeur : { layer, feature }.
   * Peuple lors du parcours de chaque feature GeoJSON.
   * @type {Map<string, {layer: L.Layer, feature: Object}>}
   */
  const registry = new Map();

  const geoJsonLayer = L.geoJson(geojsonData, {

    /**
     * Calcule le style initial de chaque polygone.
     * Delegue a countryStyle.js (Maroc = rouge, autres = transparent).
     */
    style: (feature) => getCountryStyle(feature),

    /**
     * Appele pour chaque feature au chargement du GeoJSON.
     * Effectue 3 operations :
     *   1. Enregistre la couche dans le registry par ISO2 et ISO3.
     *   2. Attache les evenements hover/clic.
     *   3. Lie un popup avec le nom du pays.
     */
    onEachFeature: (feature, layer) => {
      const iso3 = feature.properties['ISO3166-1-Alpha-3'];
      const iso2 = feature.properties['ISO3166-1-Alpha-2'];

      // ── 1. Enregistrement dans le registry ──────────────────────────────
      // Double entree (ISO2 + ISO3) pour recherche flexible.
      // Ex: registry.get('MA') et registry.get('MAR') pointent le meme objet.
      if (iso3 && iso3 !== '-99') registry.set(iso3.toUpperCase(), { layer, feature });
      if (iso2 && iso2 !== '-99') registry.set(iso2.toUpperCase(), { layer, feature });

      // ── 2. Evenements d'interaction ─────────────────────────────────────
      layer.on({

        /**
         * @event mouseover
         * Surbrillance du pays survole + monte au premier plan.
         */
        mouseover: (e) => {
          e.target.setStyle(getHoverStyle(feature));
          if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            e.target.bringToFront();
          }
        },

        /**
         * @event mouseout
         * Retour au style par defaut apres le survol.
         */
        mouseout: (e) => {
          e.target.setStyle(getResetStyle(feature));
        },

        /**
         * @event click
         * Appelle le callback externe avec les donnees du pays.
         * Le callback est defini via options.onCountryClick ou map.onCountryClick(fn).
         */
        click: (e) => {
          if (typeof onCountryClick === 'function') {
            onCountryClick({
              /** Nom traduit (Francais via Intl.DisplayNames) */
              name:         getArabicName(feature),
              /** Code ISO 3166-1 alpha-2 — ex: 'MA' */
              iso2:         iso2 || null,
              /** Code ISO 3166-1 alpha-3 — ex: 'MAR' */
              iso3:         iso3 || null,
              /** Nom anglais original du dataset */
              originalName: feature.properties.name || null,
              /** Coordonnees du point clique sur la carte */
              latlng:       e.latlng,
              /** Feature GeoJSON brut (usage avance : Turf.js, calculs...) */
              feature,
            });
          }
        },
      });

      // ── 3. Popup d'information ───────────────────────────────────────────
      const countryName = getArabicName(feature);
      layer.bindPopup(
        `<div class="map-popup">
          <strong>${countryName}</strong>
        </div>`
      );
    },
  });

  // Retourne la couche ET le registre — les deux sont utilises dans map-widget.js
  return { layer: geoJsonLayer, registry };
}
