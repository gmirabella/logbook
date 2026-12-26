const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
fs.writeFileSync(path.join(__dirname, 'generated.json'), '{}', { mode: 0o600 });
module.exports = getDefaultConfig(__dirname);
