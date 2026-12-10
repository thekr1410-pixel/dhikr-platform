import fs from 'fs';
import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json','utf8'));
const land = feature(topo, topo.objects.land);
// flat map: lon -180..180 -> 0..1000 ; lat 84..-58 -> 0..H
const W=1000, LAT_T=84, LAT_B=-58, H=W*(LAT_T-LAT_B)/360;
const step=2.05; const dots=[];
let row=0;
for(let lat=LAT_T-1; lat>LAT_B; lat-=step*0.9, row++){
  const off = (row%2)*step/2;
  for(let lon=-180+off; lon<180; lon+=step){
    if(geoContains(land,[lon,lat])){
      const x=(lon+180)/360*W, y=(LAT_T-lat)/(LAT_T-LAT_B)*H;
      dots.push(Math.round(x*10), Math.round(y*10));
    }
  }
}
// globe: fibonacci sphere land flags
const N=3600; let bits='';
for(let i=0;i<N;i++){
  const y=1-(i/(N-1))*2, r=Math.sqrt(1-y*y), th=Math.PI*(3-Math.sqrt(5))*i;
  const x=Math.cos(th)*r, z=Math.sin(th)*r;
  const lat=Math.asin(y)*180/Math.PI, lon=Math.atan2(x,z)*180/Math.PI;
  bits += geoContains(land,[lon,lat])?'1':'0';
}
fs.writeFileSync('src/mapdata.js', `export const MAP={w:${W},h:${H.toFixed(2)},t:${LAT_T},b:${LAT_B},d:"${dots.join(',')}"};\nexport const GLOBE_N=${N};\nexport const GLOBE_LAND="${bits}";\n`);
console.log('dots', dots.length/2, 'H', H, 'land on globe', bits.split('').filter(c=>c==='1').length);
