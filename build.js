// Builds docs/<id>/ for each plan. Run: node build.js
// Each plan is its own app: own folder (so own install), own saved log (APP) and own offline cache.
const APPS=[{id:'handstand',name:'Workout',about:'A 12-week handstand push-up plan with a daily tick-off log and timers.',color:'#ffd21f'},
 {id:'moves',name:'Moves',about:'A 12-week fitness plan with a daily tick-off log and timers.',color:'#3fd9c4'}];
const fs=require('fs'),crypto=require('crypto'),r=f=>fs.readFileSync(__dirname+'/src/'+f,'utf8'),D=__dirname+'/docs/';
fs.mkdirSync(D,{recursive:true});fs.writeFileSync(D+'.nojekyll','');
fs.writeFileSync(D+'index.html','<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Workout</title><p>Open the link you were sent for your own plan.</p></html>');
for(const A of APPS){
const dir=D+A.id+'/',w=(f,s)=>fs.writeFileSync(dir+f,s);
fs.cpSync(__dirname+'/static/shared',dir,{recursive:true});fs.cpSync(__dirname+'/static/'+A.id,dir,{recursive:true});
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${A.name}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="${A.color}"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><link rel="stylesheet" href="style.css"></head><body>
<button id="install" data-a="install" hidden>Install this app on your phone</button><div id="banner" role="status" hidden></div><main id="app"></main>
<div id="timer" role="dialog" aria-modal="true" aria-label="Exercise timer" hidden><p id="ttop"></p><p id="tbig"></p><p id="tsub"></p><div id="tbtn"></div></div>
<nav aria-label="Main"><div id="rest" role="group" aria-label="Rest timer" hidden><button id="shade" data-a="small" tabindex="-1" aria-hidden="true"></button><div id="restcard"><span id="restname">Rest</span><button id="left" data-a="big"></button><div id="restbar"><i></i></div><div id="next"><small id="nextlab">Next</small><b id="nextname"></b><span id="nextset"></span></div><button data-a="more">+15 sec</button><button class="go" id="restgo" data-a="stop">Skip rest</button><button id="shrink" data-a="small">Make small</button></div></div><p id="status" role="status"></p><div><button data-a="view" data-v="day">Workout</button><button data-a="view" data-v="progress">Progress</button><button data-a="view" data-v="plan">Plan</button></div></nav>
<script src="app.js"></script></body></html>`;
const js=`const APP='workout.${A.id}';\n`+['store.js',A.id+'/plan.js',A.id+'/guides.js','figure.js'].map(r).concat(fs.existsSync(__dirname+'/src/'+A.id+'/auto.js')?r(A.id+'/auto.js'):'// This plan uses fixed goals.\nconst autoGoal=null;').join('\n')+'\n'+r('app.js').replace('/*VIEW*/',()=>r(A.id+'/view.js')),css=r('style.css').replace('--sun:#ffd21f','--sun:'+A.color);
w('index.html',html);w('app.js',js);w('style.css',css);
w('manifest.webmanifest',JSON.stringify({id:'./',name:A.name,short_name:A.name,description:A.about,start_url:'./',scope:'./',display:'standalone',orientation:'portrait',background_color:A.color,theme_color:A.color,icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-mask.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},null,1));
const v=crypto.createHash('sha1').update(html+js+css).digest('hex').slice(0,10);
w('sw.js',`// Works offline: opens from the saved copy, and fetches a new version in the background for the next start.
const P='${A.id}-',V=P+'${v}',F=['./','app.js','style.css','archivo.woff2','manifest.webmanifest','icon-192.png','icon-512.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(P)&&n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(async c=>(await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true}))||fetch(e.request)))});
`);
}
