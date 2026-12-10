import fs from 'fs';
import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-50m.json','utf8'));
const land = feature(topo, topo.objects.land);
// منطقة شبه الجزيرة العربية
const L=28, R=64, T=33, B=12.5;
const kx=Math.cos(22.5*Math.PI/180);
const W=1000, H=Math.round(W*(T-B)/((R-L)*kx));
const step=0.34; const dots=[]; let row=0;
for(let lat=T-0.2; lat>B; lat-=step*0.9, row++){
  const off=(row%2)*step/2;
  for(let lon=L+off; lon<R; lon+=step){
    if(geoContains(land,[lon,lat])){
      const x=(lon-L)/(R-L)*W, y=(T-lat)/(T-B)*H;
      dots.push(Math.round(x*10),Math.round(y*10));
    }
  }
}
const src=fs.readFileSync('src/mapdata.js','utf8').replace(/export const MAP=\{[^\n]*\};\n/,'');
fs.writeFileSync('src/mapdata.js',`export const MAP={w:${W},h:${H},l:${L},r:${R},t:${T},b:${B},d:"${dots.join(',')}"};\n`+src);
console.log('dots',dots.length/2,'H',H);
