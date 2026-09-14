/**
 * @file nameTranslator.js
 * @description Utilitaire de traduction des noms de pays en Français.
 *              Utilise l'API native du navigateur `Intl.DisplayNames` pour traduire
 *              automatiquement les codes ISO 3166-1 alpha-2 en noms français.
 *              Le Maroc est traité comme un cas spécial pour assurer son nom officiel correct.
 *
 * @module      utils/nameTranslator
 * @author      Équipe MAPPERSONEL
 * @version     1.0.0
 */

/**
 * Instance partagée de `Intl.DisplayNames` configurée pour la langue Française.
 * Créée une seule fois pour des raisons de performance.
 *
 * @type {Intl.DisplayNames}
 */
const frenchNames = new Intl.DisplayNames(['fr'], { type: 'region' });

/**
 * Nom officiel du Maroc en Français.
 * Défini manuellement pour garantir le nom officiel complet.
 *
 * @constant {string}
 */
const MOROCCO_OFFICIAL_NAME = 'Royaume du Maroc';

/**
 * Traduit le nom d'un pays (depuis un feature GeoJSON) en Français.
 *
 * Logique de traduction :
 *  1. Si le pays est le Maroc (ISO3 = "MAR") → retourne "Royaume du Maroc".
 *  2. Si le pays a un code ISO2 valide       → utilise `Intl.DisplayNames` pour traduire.
 *  3. Sinon                                  → retourne le nom anglais du dataset.
 *
 * @param   {Object} feature                           - Feature GeoJSON d'un pays.
 * @param   {Object} feature.properties                - Propriétés du pays.
 * @param   {string} feature.properties['ISO3166-1-Alpha-2'] - Code ISO 2 lettres.
 * @param   {string} feature.properties['ISO3166-1-Alpha-3'] - Code ISO 3 lettres.
 * @param   {string} feature.properties.name           - Nom anglais du pays.
 * @returns {string} Nom du pays en Français.
 *
 * @example
 * const name = getArabicName(moroccoFeature); // → "Royaume du Maroc"
 * const name = getArabicName(franceFeature);  // → "France"
 */
export function getArabicName(feature) {
  const { properties } = feature;

  // Cas spécial : le Maroc utilise son nom officiel complet
  if (properties['ISO3166-1-Alpha-3'] === 'MAR') {
    return MOROCCO_OFFICIAL_NAME;
  }

  // Traduction via l'API native du navigateur
  const iso2Code = properties['ISO3166-1-Alpha-2'];
  if (iso2Code && iso2Code !== '-99') {
    try {
      return frenchNames.of(iso2Code);
    } catch {
      // Si la traduction échoue, on retombe sur le nom anglais
    }
  }

  // Valeur de repli : nom anglais du dataset
  return properties.name || 'Inconnu';
}
