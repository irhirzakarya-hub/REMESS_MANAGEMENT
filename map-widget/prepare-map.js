import fs from 'fs';
import * as turf from '@turf/turf';

async function prepareMap() {
    console.log("Fetching World GeoJSON...");
    const res = await fetch("https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson");
    const world = await res.json();

    console.log("Processing GeoJSON to merge Morocco and Western Sahara...");
    
    let morocco = null;
    let westernSahara = null;
    const newFeatures = [];

    for (const feature of world.features) {
        const name = feature.properties.name;
        if (name === 'Morocco') {
            morocco = feature;
        } else if (name === 'Western Sahara') {
            westernSahara = feature;
        } else {
            newFeatures.push(feature);
        }
    }

    if (!morocco || !westernSahara) {
        console.error("Could not find Morocco or Western Sahara in the GeoJSON!");
        process.exit(1);
    }

    const mergedGeometry = turf.union(turf.featureCollection([morocco, westernSahara]));
    
    const newMorocco = {
        type: "Feature",
        properties: {
            ...morocco.properties,
            name: "Morocco",
            "ISO3166-1-Alpha-3": "MAR"
        },
        geometry: mergedGeometry.geometry
    };

    newFeatures.push(newMorocco);

    const newWorld = {
        type: "FeatureCollection",
        features: newFeatures
    };

    if (!fs.existsSync('./public')) {
        fs.mkdirSync('./public');
    }

    fs.writeFileSync('./public/world.geojson', JSON.stringify(newWorld));
    console.log("Saved processed GeoJSON to ./public/world.geojson");
}

prepareMap().catch(err => console.error(err));
