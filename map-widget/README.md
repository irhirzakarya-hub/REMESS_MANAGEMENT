# MAPPERSONEL — Carte Mondiale Interactive

Carte mondiale interactive affichant le Maroc dans ses frontières complètes (Sahara Occidental inclus), basée sur Leaflet.js.

## Utilisation en tant que Widget

Vous pouvez initialiser la carte très facilement dans n'importe quel conteneur HTML.

```js
import { initMap } from './map-widget/src/map-widget.js';

const map = initMap('#map');

// Ajouter un marqueur
map.addMarker(33.97, -6.84, { title: 'Rabat' });

// Colorer un pays
map.colorRegion('FR', '#3498db');
```
