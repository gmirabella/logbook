const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

// Keep the offline browser preview and Expo Go on the same HTML source.
const root = __dirname;
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
fs.writeFileSync(path.join(root, 'generated.json'), JSON.stringify(source));
module.exports = getDefaultConfig(root);
