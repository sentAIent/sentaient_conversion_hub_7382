const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.projectRoot = __dirname;
config.watchFolders = [__dirname];
config.resolver.sourceExts.push('cjs');
config.resolver.sourceExts.push('mjs');
config.resolver.assetExts.push('glb');
config.resolver.assetExts.push('gltf');
module.exports = config;
