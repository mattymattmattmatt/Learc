/* props.mjs — props.glb from Blender → the light file the duels load.
   ART_OUT=… REPO=… node props.mjs [props|props2] */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { textureCompress, reorder, quantize, prune, dedup, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const set = process.argv[2] || 'props', d = await io.read(`${process.env.ART_OUT}/${set}.glb`), out = `${process.env.REPO}/assets/art/models/${set}.glb`;
await d.transform(weld(), dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 88 }), reorder({ encoder: MeshoptEncoder }), quantize({ quantizeTexcoord: 14 }));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(out, d); console.log(out, (fs.statSync(out).size / 1024 | 0) + ' KB');
