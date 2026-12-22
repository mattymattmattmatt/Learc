// convert whatever renders exist into the game's assets; map json → mapdata.js
import sharp from 'sharp'; import fs from 'fs';
const O=process.env.ART_OUT,S=process.env.ART_PREV||process.env.S,A=process.env.REPO+'/assets/art';
const one=async(src,dst,w,q,fn)=>{if(!fs.existsSync(src))return false;if(fs.existsSync(dst)&&fs.statSync(dst).mtimeMs>fs.statSync(src).mtimeMs&&!process.env.FORCE)return true;let i=sharp(src);if(fn)i=await fn(i);if(w)i=i.resize({width:w,withoutEnlargement:true});await i.webp({quality:q,alphaQuality:92,effort:5}).toFile(dst);return true;};
const miss=[];
for(const f of fs.readdirSync(O+'/icons'))await one(`${O}/icons/${f}`,`${A}/icons/${f.replace('.png','.webp')}`,144,84);
const teal=(w,h,x,r)=>async i=>sharp(await i.ensureAlpha().composite([{input:Buffer.from(`<svg width="${w}" height="${h}"><rect x="${x}" y="${x}" width="${w-2*x}" height="${h-2*x}" rx="${r}" fill="#1c6a6a" fill-opacity=".62"/></svg>`),blend:'overlay'}]).png().toBuffer());
const uiN='panel-paper panel-dark card card-on card-paper btn-red btn-red-down btn-teal btn-teal-down btn-gold btn-gold-down btn-round ring-gold ring-iron ring-king ribbon bar divider logo'.split(' ');
for(const n of uiN){let s=`${O}/ui/${n}.png`;if(!fs.existsSync(s)){miss.push('ui/'+n);s=`${S}/prev/ui/${n}.png`;}
  await one(s,`${A}/ui/${n}.webp`,0,90,n==='card'?teal(360,360,33,20):n==='panel-dark'?teal(480,480,36,14):null);}
for(const n of ['title','land','sea','sky','king','captured','win','map-land','map-sea','map-sky'])for(const a of ['p','l']){
  if((n==='captured'||n==='win')&&a==='p')continue;let s=`${O}/plates/${n}_${a}.png`;if(!fs.existsSync(s)){miss.push(`${n}_${a}`);s=[`${S}/prev/plates/${n}_${a}.png`,`${O}/plates/${n}_p.png`,`${O}/plates/king_p.png`].find(x=>fs.existsSync(x));}
  await one(s,`${A}/plates/${n}_${a}.webp`,0,80);
  if(['land','sea','sky','king'].includes(n)){ // the soft version behind every duel
    const d=`${A}/plates/arena-${n}_${a}.webp`;if(!fs.existsSync(d)||fs.statSync(d).mtimeMs<fs.statSync(s).mtimeMs)await sharp(s).resize({width:a==='p'?360:640}).blur(5).modulate({brightness:.62}).webp({quality:70}).toFile(d);}
}
const m={};for(const n of ['land','sea','sky']){m[n]={};for(const a of ['p','l']){let s=[`${O}/maps/${n}_${a}.json`,`${S}/prev/maps/${n}_${a}.json`,`${S}/prev/maps/${n}_p.json`].find(x=>fs.existsSync(x));m[n][a]=JSON.parse(fs.readFileSync(s));}}
fs.writeFileSync(''+process.env.REPO+'/scripts/battle/mapdata.js','/* mapdata.js — where the podiums stand on each region map, as % of the picture.\n   Written by tools/art (projected through the render camera): eight champion\n   podiums in walking order, then the henchman\'s gate. p = portrait, l = landscape. */\nexport const MAP_SPOTS = '+JSON.stringify(m).replace(/"(\w+)":/g,'$1: ').replace(/\},\{/g,'},\n  {')+';\n');
console.log('missing (placeholder used):',miss.join(' ')||'none');
