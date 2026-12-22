import sharp from 'sharp'; import fs from 'fs';
const P=process.env.ART_CACHE,O=process.env.REPO+'/assets/art/tex/';
const find=(d)=>{const f=fs.readdirSync(d).find(f=>/(^diff|Color)\S*\.(jpg|png)$/i.test(f));if(!f)throw Error(d+': '+fs.readdirSync(d));return d+'/'+f;};
const L={teak:['tex/wood_table_worn',{brightness:.95}],stone:['tex/marble_rock_01',{brightness:1}],block:['tex/sandstone_blocks_05',{brightness:.95}],bark:['tex/dark_wood',{brightness:1.15}],sand:['tex/coast_sand_01',{brightness:1.45,saturation:1.35,hue:-4}],grass:['amb/Moss002',{brightness:.85,saturation:.85}],ice:['amb/Ice003',{brightness:2.3,saturation:1.1}],lava:['amb/Lava004',{brightness:1.6,saturation:1.4}],water:['amb/Ice003',{brightness:.75,saturation:1.6,hue:-12}]};
await Promise.all(Object.entries(L).map(async([n,[d,m]])=>sharp(find(P+'/'+d)).resize(384,384).modulate(m).webp({quality:74}).toFile(O+n+'.webp')));
