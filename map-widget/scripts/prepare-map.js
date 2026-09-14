/**
 * @file scripts/prepare-map.js
 * @description Script de pré-traitement des données géographiques mondiales (GeoJSON).
 *
 *              Ce script doit être exécuté UNE SEULE FOIS (ou à chaque mise à jour
 *              des données sources) AVANT de démarrer le serveur de développement.
 *
 *              Opérations effectuées :
 *               1. Téléchargement des données GeoJSON mondiales depuis la source officielle.
 *               2. Extraction des géométries du Maroc et du Sahara Occidental.
 *               3. Fusion des deux géométries en un seul pays "Maroc" via Turf.js.
 *               4. Suppression du Sahara Occidental en tant qu'entité indépendante.
 *               5. Sauvegarde du résultat dans `public/world.geojson`.
 *
 *              ⚠️  Ce script s'exécute en environnement Node.js (pas dans le navigateur).
 *                  Il utilise des imports ES Modules (`import`), requiert Node.js v18+
 *                  et le champ `"type": "module"` dans `package.json`.
 *
 * @requires    fs          - Module Node.js natif pour la gestion des fichiers.
 * @requires    @turf/turf  - Bibliothèque de géotraitement spatial.
 *
 * @usage
 *   node scripts/prepare-map.js
 *
 * @author      Équipe MAPPERSONEL
 * @version     1.0.0
 */

import fs from 'fs';
import * as turf from '@turf/turf';

// ── Constantes de configuration ──────────────────────────────────────────────

/**
 * URL source des données GeoJSON mondiales (pays du monde).
 * Source : Natural Earth / datasets communautaires sur GitHub.
 * @constant {string}
 */
const SOURCE_URL = 'https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson';

/**
 * Chemin de sortie du fichier GeoJSON traité.
 * Ce fichier sera servi statiquement par Vite depuis le dossier `public/`.
 * @constant {string}
 */
const OUTPUT_PATH = './public/world.geojson';

/**
 * Nom exact du Maroc tel qu'il apparaît dans le dataset source.
 * @constant {string}
 */
const MOROCCO_NAME = 'Morocco';

/**
 * Nom exact du Sahara Occidental tel qu'il apparaît dans le dataset source.
 * @constant {string}
 */
const WESTERN_SAHARA_NAME = 'Western Sahara';

// ── Fonction principale ───────────────────────────────────────────────────────

/**
 * Télécharge, traite et sauvegarde le GeoJSON des pays du monde
 * avec la géométrie du Maroc fusionnée avec le Sahara Occidental.
 *
 * @async
 * @returns {Promise<void>}
 * @throws  {Error} Si le téléchargement échoue ou si les pays cibles sont introuvables.
 */
async function prepareMap() {
  // Étape 1 : Téléchargement des données sources
  console.log('[prepare-map] Téléchargement des données GeoJSON mondiales...');
  const response = await fetch(SOURCE_URL);
  if (!response.ok) {
    throw new Error(`Échec du téléchargement : ${response.status} ${response.statusText}`);
  }
  const world = await response.json();
  console.log(`[prepare-map] ${world.features.length} pays trouvés dans les données sources.`);

  // Étape 2 : Séparation des features
  let moroccoFeature     = null;
  let westernSaharaFeature = null;
  const otherFeatures    = [];

  for (const feature of world.features) {
    const name = feature.properties.name;
    if (name === MOROCCO_NAME) {
      moroccoFeature = feature;
    } else if (name === WESTERN_SAHARA_NAME) {
      westernSaharaFeature = feature;
    } else {
      otherFeatures.push(feature);
    }
  }

  // Validation : s'assurer que les deux pays ont été trouvés
  if (!moroccoFeature) {
    throw new Error(`[prepare-map] Pays introuvable dans le dataset : "${MOROCCO_NAME}"`);
  }
  if (!westernSaharaFeature) {
    throw new Error(`[prepare-map] Pays introuvable dans le dataset : "${WESTERN_SAHARA_NAME}"`);
  }

  console.log('[prepare-map] Fusion des géométries Maroc + Sahara Occidental...');

  // Étape 3 : Fusion géométrique via Turf.js (union de deux polygones)
  const mergedGeometry = turf.union(
    turf.featureCollection([moroccoFeature, westernSaharaFeature])
  );

  // Étape 4 : Construction de la nouvelle feature "Maroc" fusionnée
  const mergedMoroccoFeature = {
    type: 'Feature',
    properties: {
      ...moroccoFeature.properties,   // Conserve toutes les propriétés d'origine du Maroc
      name:                 'Morocco',
      'ISO3166-1-Alpha-3':  'MAR',
      'ISO3166-1-Alpha-2':  'MA',
    },
    geometry: mergedGeometry.geometry,
  };

  // Étape 5 : Reconstruction du GeoJSON complet avec le Maroc fusionné
  const processedWorld = {
    type: 'FeatureCollection',
    features: [...otherFeatures, mergedMoroccoFeature],
  };

  // Étape 6 : Sauvegarde du fichier traité
  if (!fs.existsSync('./public')) {
    fs.mkdirSync('./public', { recursive: true });
  }
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(processedWorld));

  const totalCountries = processedWorld.features.length;
  console.log(`[prepare-map] ✅ Traitement terminé. ${totalCountries} pays dans le fichier final.`);
  console.log(`[prepare-map] Fichier sauvegardé : ${OUTPUT_PATH}`);
}

// ── Exécution ────────────────────────────────────────────────────────────────
prepareMap().catch((error) => {
  console.error('[prepare-map] ❌ Erreur fatale :', error.message);
  process.exit(1);
});
