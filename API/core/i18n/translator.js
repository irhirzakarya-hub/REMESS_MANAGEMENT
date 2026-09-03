'use strict';

const fs = require('fs');
const path = require('path');

let dictionary = {}; // { en: { 'key': 'value' }, fr: { 'key': 'value' } }

const loadTranslations = () => {
  const modulesDir = path.join(__dirname, '../../modules');
  if (!fs.existsSync(modulesDir)) return;

  const modules = fs.readdirSync(modulesDir);
  const newDictionary = {};

  for (const mod of modules) {
    const i18nPath = path.join(modulesDir, mod, 'i18n');
    if (fs.existsSync(i18nPath)) {
      const files = fs.readdirSync(i18nPath);
      for (const file of files) {
        if (file.endsWith('.json')) {
          const lang = file.replace('.json', '');
          try {
            const content = JSON.parse(fs.readFileSync(path.join(i18nPath, file), 'utf8'));
            if (!newDictionary[lang]) newDictionary[lang] = {};
            
            // Merge directly, assuming keys are fully qualified like "finance.not_found"
            Object.assign(newDictionary[lang], content);
          } catch (err) {
            console.error(`[i18n] Error parsing ${file} in module ${mod}:`, err.message);
          }
        }
      }
    }
  }

  dictionary = newDictionary;
};

// Replace {{arg}} with values
const interpolate = (str, args) => {
  if (!args || !Array.isArray(args)) return str;
  return str.replace(/\{\{(\d+)\}\}/g, (match, index) => {
    return args[index] !== undefined ? args[index] : match;
  });
};

const translate = (key, lang = 'fr', args = []) => {
  // 1. Try requested language
  let text = dictionary[lang] && dictionary[lang][key];
  
  // 2. Fallback to 'fr'
  if (!text && lang !== 'fr') {
    text = dictionary['fr'] && dictionary['fr'][key];
  }
  
  // 3. Fallback to 'en'
  if (!text) {
    text = dictionary['en'] && dictionary['en'][key];
  }

  // 4. Fallback to key itself
  if (!text) return key;

  return interpolate(text, args);
};

// Load synchronously on boot
loadTranslations();

module.exports = {
  loadTranslations,
  translate,
  dictionary
};
