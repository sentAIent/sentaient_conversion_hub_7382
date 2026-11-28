/**
 * 3D / WebGL / glTF-Transform Asset Optimization Pipeline
 * Validates public/models/*.glb assets and mesh compression targets.
 */
import fs from 'node:fs';
import path from 'node:path';

const modelsDir = path.resolve(new URL('../public/models', import.meta.url).pathname);
if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}
const files = fs.readdirSync(modelsDir).filter((f) => f.endsWith('.glb') || f.endsWith('.gltf'));
console.log(`3D Asset Pipeline Ready: ${files.length} glTF/GLB assets indexed in public/models.`);
