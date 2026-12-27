const fs = require('node:fs');
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const preview = path.join(__dirname, 'generated.json');
if (!fs.existsSync(preview)) fs.writeFileSync(preview, '{}', { mode: 0o600 });
module.exports = getDefaultConfig(__dirname);
