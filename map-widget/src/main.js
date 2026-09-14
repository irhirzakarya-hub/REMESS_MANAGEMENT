/**
 * @file main.js
 * @description Point d'entrée de la démonstration standalone du widget carte.
 */

import { initMap } from './map-widget.js';

// Initialisation de la carte dans le conteneur #map de index.html
const map = initMap('#map');

// Exemple basique pour prouver que ça marche :
map.addMarker(33.9716, -6.8498, { title: 'Rabat (Capitale)', color: '#e74c3c' });
