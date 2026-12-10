import fs from 'fs';
import * as esbuild from 'esbuild';
const r = await esbuild.build({ entryPoints:['src/main.js'], bundle:true, minify:true, format:'iife', target:['es2019'], write:false, legalComments:'none' });
let js = r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const font = (sub,w) => fs.readFileSync(`node_modules/@fontsource/tajawal/files/tajawal-${sub}-${w}-normal.woff2`).toString('base64');
const AR='U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC';
const LA='U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
let ff='';
for (const w of [400,500,700,800]) for (const [sub,range] of [['arabic',AR],['latin',LA]])
  ff += `@font-face{font-family:"Tajawal";font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${font(sub,w)}) format("woff2");unicode-range:${range}}\n`;
const b64 = f => fs.readFileSync(f).toString('base64');
const logos = `:root{--logo-l:url(data:image/webp;base64,${b64('brand/full-l.webp')});--logo-d:url(data:image/webp;base64,${b64('brand/full-d.webp')});--emb-l:url(data:image/webp;base64,${b64('brand/emb-l.webp')});--emb-d:url(data:image/webp;base64,${b64('brand/emb-d.webp')})}`;
const css = logos + '\n' + fs.readFileSync('src/style.css','utf8');
const body = fs.readFileSync('src/body.html','utf8');
const cfg = fs.readFileSync('src/config.js','utf8');
const head = `(function(){var d=document.documentElement,s=null;try{s=localStorage.getItem('qn-theme')}catch(e){}var m=window.matchMedia;var t=s||(m&&m('(prefers-color-scheme: light)').matches?'light':'dark');d.setAttribute('data-theme',t);d.classList.add('js');if(m&&m('(prefers-reduced-motion: reduce)').matches)d.classList.add('rm','no-intro');if('scrollRestoration' in history)history.scrollRestoration='manual';setTimeout(function(){if(!window.__ready){d.classList.remove('js');var i=document.getElementById('intro');if(i)i.remove();}},4000);})();`;
const html = `<!DOCTYPE html>
<!--
  موقع عرض للجهات الداعمة — ملف واحد يعمل مباشرة في المتصفح.
  أين أعدّل؟
  • النصوص والأرقام الظاهرة في الأقسام: داخل <body> مباشرة (كل قسم معلَّم بتعليق 5.x).
  • الشعار: مدمج كصورة في متغيرات CSS ‎(--logo-l / --logo-d / --emb-l / --emb-d) أول قسم <style>.
  • مؤشرات الخريطة، تكاليف الحاسبة، المحادثات، الشريط المتحرك: كائن SITE_CONFIG قبل نهاية الملف.
  • الألوان (هوية الجمعية: الذهبي والفحمي): متغيرات CSS أعلى قسم <style> (‎--navy / --orange / --sky).
  • المحتوى من التقرير السنوي 2025م؛ ما عليه شارة «مثال» (تكاليف الحاسبة) بيانات مؤقتة تُستبدل بالمعتمدة.
-->
<html lang="ar" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>جمعية تحفيظ القرآن الكريم بالنماص | التقرير السنوي 2025م</title>
<meta name="description" content="جمعية تحفيظ القرآن الكريم بالنماص (ترخيص 3368): أبرز منجزات ومؤشرات عام 2025م، ومسارات التعليم، وطرق الدعم.">
<meta name="theme-color" content="#222527">
<link rel="icon" type="image/png" href="data:image/png;base64,${b64('brand/fav.png')}">
<script>${head}</script>
<style>
${ff}
${css}
</style>
</head>
<body>
${body}
<!-- ① إعدادات المحتوى (مؤشرات الخريطة، الحاسبة، المحادثة، الشريط المتحرك) — عدّلها هنا -->
<script>
${cfg}
</script>
<!-- ② كود الموقع مع المكتبات المدمجة: GSAP + ScrollTrigger + Lenis + Three.js — لا يحتاج تعديل -->
<script>
${js}
</script>
</body>
</html>
`;
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('../index.html', html);
fs.writeFileSync('dist/index.html', html);
console.log('index.html', (html.length/1024).toFixed(0)+'KB', 'js', (js.length/1024).toFixed(0)+'KB');
