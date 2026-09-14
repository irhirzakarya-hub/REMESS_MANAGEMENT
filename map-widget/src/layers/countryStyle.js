/**
 * @file countryStyle.js
 * @description Module responsable du style visuel des couches GeoJSON (polygones des pays).
 *              Fournit des fonctions pures pour calculer le style d'un pays selon son état
 *              (par défaut, au survol, au départ du survol) en se basant sur la configuration
 *              centralisée dans `map.config.js`.
 *
 * @module      layers/countryStyle
 * @author      Équipe MAPPERSONEL
 * @version     1.0.0
 */

import { STYLE_CONFIG } from '../config/map.config.js';

/**
 * Vérifie si un GeoJSON feature correspond au Maroc.
 *
 * @param   {Object} feature - Feature GeoJSON d'un pays.
 * @returns {boolean} `true` si le pays est le Maroc (code ISO 3166-1 alpha-3 = "MAR").
 */
export function isMorocco(feature) {
  return feature.properties['ISO3166-1-Alpha-3'] === 'MAR';
}

/**
 * Calcule le style Leaflet par défaut d'un pays.
 * Le Maroc reçoit un style distinct (frontière rouge) pour le mettre en valeur.
 *
 * @param   {Object} feature - Feature GeoJSON d'un pays.
 * @returns {Object} Objet de style compatible avec Leaflet (weight, color, fillOpacity, etc.).
 *
 * @example
 * // Utilisé dans L.geoJson({ style: getCountryStyle })
 * L.geoJson(data, { style: getCountryStyle });
 */
export function getCountryStyle(feature) {
  if (isMorocco(feature)) {
    return { ...STYLE_CONFIG.default, ...STYLE_CONFIG.morocco };
  }
  return { ...STYLE_CONFIG.default };
}

/**
 * Calcule le style à appliquer lors du survol (mouseover) d'un pays.
 *
 * @param   {Object} feature - Feature GeoJSON du pays survolé.
 * @returns {Object} Objet de style de survol compatible Leaflet.
 */
export function getHoverStyle(feature) {
  if (isMorocco(feature)) {
    return { ...STYLE_CONFIG.moroccoHover };
  }
  return { ...STYLE_CONFIG.hover };
}

/**
 * Calcule le style de réinitialisation à appliquer lors du départ du survol (mouseout).
 * Identique à `getCountryStyle` — ramène le pays à son état visuel normal.
 *
 * @param   {Object} feature - Feature GeoJSON du pays.
 * @returns {Object} Objet de style par défaut compatible Leaflet.
 */
export function getResetStyle(feature) {
  return getCountryStyle(feature);
}
