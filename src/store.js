// Saves on this phone. Same small interface the app expects: doc().set/update and collection().onSnapshot.
{
const K=APP+'.log',subs=[];
const read=()=>JSON.parse(localStorage.getItem(K)||'{}');
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const mix=(a,b)=>{const o={...a};for(const k in b)o[k]=plain(b[k])&&plain(o[k])?mix(o[k],b[k]):b[k];return o};
const put=(p,f)=>{const d=read();d[p]=f(d[p]);localStorage.setItem(K,JSON.stringify(d));subs.forEach(s=>s())};
const db={doc:p=>({set:async v=>put(p,o=>o?mix(o,v):v),update:async v=>put(p,o=>mix(o||{},v))}),
  collection:n=>({onSnapshot(f){const go=()=>f({docs:Object.entries(read()).filter(([k])=>k.startsWith(n+'/')).map(([k,v])=>({id:k.slice(n.length+1),exists:true,data:()=>v})),metadata:{fromCache:false}});subs.push(go);go()}})};
addEventListener('storage',e=>{if(e.key===K)subs.forEach(s=>s())});
window.claude={use:async()=>{read();localStorage.setItem(APP+'.ok','1');navigator.storage?.persist?.().catch(()=>{});return db}};
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
