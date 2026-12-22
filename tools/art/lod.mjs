/* lod.mjs — light stage models from the full collection GLBs.
   node lod.mjs <repo root> [tris]   (needs @gltf-transform/*, meshoptimizer, sharp) */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dequantize, weld, simplify, textureCompress, reorder, quantize, prune, dedup } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'fs';
const root = process.argv[2], target = +(process.argv[3] || 42000);
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
for (const f of fs.readdirSync(`${root}/assets/3dModels`)) {
  const d = await io.read(`${root}/assets/3dModels/${f}`);
  const tris = () => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
  await d.transform(dequantize(), weld());
  const before = tris();
  await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, target / before), error: 0.004 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [768, 768], quality: 82 }), dedup(), prune(), reorder({ encoder: MeshoptEncoder }), quantize());
  d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const out = `${root}/assets/art/models/${f.replace('3d_', '')}`; await io.write(out, d);
  console.log(f, before | 0, '→', tris() | 0, (fs.statSync(out).size / 1024 | 0) + ' KB');
}
