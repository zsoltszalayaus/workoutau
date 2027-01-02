{
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dateOf=(w,d)=>new Date(2026,11,28+(w-1)*7+d);
const nice=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const daysIn=()=>{const t=new Date();return Math.round((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(2026,11,28))/864e5)};
const todayPos=()=>{const n=Math.max(0,Math.min(83,daysIn()));return{w:Math.floor(n/7)+1,d:n%7}};
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const merge=(a,b)=>{const o={...(a||{})};for(const k in b)o[k]=obj(b[k])&&obj(o[k])?merge(o[k],b[k]):b[k];return o};
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

// ---------- saving: every change is kept on this device first, then sent as a small merge ----------
let server={}, pending=LS.get(APP+'.pending')||{}, db=null, ready=false, busy=false, dead=false, timer=0, wait=600, live={};
const docs=()=>{const o={...server};for(const p in pending)o[p]=merge(o[p],pending[p]);return o};
let all=docs();
const sess=k=>all['sessions/'+k]||{}, settings=()=>all['settings/main']||{};
function save(path,patch){pending[path]=merge(pending[path],patch);LS.set(APP+'.pending',pending);all=docs();status();clearTimeout(timer);timer=setTimeout(flush,600)}
async function flush(){
  if(busy||!ready||dead||!db)return status();
  const path=Object.keys(pending)[0]; if(!path){wait=600;return status()}
  busy=true;const sent=JSON.stringify(pending[path]),body=JSON.parse(sent);status();
  try{
    if(server[path])await db.doc(path).update(body); else await db.doc(path).set(body);
    server[path]=merge(server[path],body);
    if(JSON.stringify(pending[path])===sent)delete pending[path];
    LS.set(APP+'.pending',pending);all=docs();wait=300;
  }catch(e){ if(e&&(e.code==='revoked'||e.code==='not_granted'))dead=true; wait=Math.min(60000,wait*2+2000); }
  busy=false;status();
  if(Object.keys(pending).length&&!dead){clearTimeout(timer);timer=setTimeout(flush,wait)}
}
function status(){
  const n=Object.keys(pending).length;
  $('#status').textContent = dead?'Saving is blocked. Check that you are not in a private tab':!ready?(n?'Saving':'Loading your log'):n?(wait>1500?'Could not save. Check your storage':'Saving'):'Saved on this phone';
  $('#status').dataset.s=n||!ready||dead?'wait':'ok';
}
addEventListener('online',()=>{wait=600;flush()});
async function connect(){
  const slow=setTimeout(()=>{if(!ready){$('#banner').hidden=false;$('#banner').textContent='Your saved log has not loaded yet. You can keep logging, it will sync when the connection is back.'}},10000);
  try{db=await window.claude?.use?.('db')}catch{}
  if(!db){clearTimeout(slow);dead=true;status();$('#banner').hidden=false;$('#banner').textContent='Saving is not available in this view. Open it in normal Chrome, not a private tab.';return}
  const got={};
  const on=(name,ref)=>ref.onSnapshot(s=>{
    for(const p in server)if(p.startsWith(name+'/')&&!s.docs.some(x=>name+'/'+x.id===p)&&!s.metadata.fromCache)delete server[p];
    s.docs.forEach(x=>{server[name+'/'+x.id]=x.data()});
    if(!s.metadata.fromCache)got[name]=1;
    const was=JSON.stringify(all);all=docs();
    if(got.sessions&&got.settings&&!ready){ready=true;clearTimeout(slow);$('#banner').hidden=true;flush()}
    if(JSON.stringify(all)!==was)refresh();
    status();
  },()=>{dead=true;status()});
  on('sessions',db.collection('sessions'));on('settings',db.collection('settings'));
}
let stale=false;
const typing=()=>/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'');
function refresh(){if(typing()){stale=true;return}stale=false;render()}
document.addEventListener('focusout',()=>setTimeout(()=>{if(stale)refresh()},50));

/*VIEW*/
// ---------- plan lookups ----------
let ui={view:'day',...todayPos(),metric:HERO.m,open:{}};
const stepNow=()=>+settings().step||1, stageNow=()=>settings().stage||'A';
// Personal targets live only on this phone: settings.goals = {"week-day": {exerciseId: {lo, hi, kg}}}
// settings.sets = {exerciseId: {n: sets more or fewer than the plan, from: first day}}
const rawPlan=(w,d)=>{const k=key(dateOf(w,d)),s=sess(k),a=settings().sets||{};return sessionPlan(w,d,+s.step||stepNow(),s.stage||stageNow(),settings().swaps||{}).map(x=>{const q=a[x.id];if(autoGoal&&x.kg>0)x.kg=nearest(x.kg);return q?.n&&k>=q.from&&x.unit!=='tick'&&!(x.test&&x.sets<3)?{...x,sets:Math.max(1,Math.min(8,x.sets+q.n))}:x})};
const planAt=(w,d)=>{const g=settings().goals?.[w+'-'+d]||{},step=+sess(key(dateOf(w,d))).step||stepNow();
  return rawPlan(w,d).map(x=>{const o=g[x.id];if(!o||(o.step&&o.step!==step))return fromLog(x,w,d);const y={...x,fix:true};for(const k of['lo','hi','kg'])if(Number.isFinite(o[k]))y[k]=o[k];return y})};
// Goals worked out from earlier sessions (see auto.js). Only reads the log, never writes to it.
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
function fromLog(x,w,d){
  if(!autoGoal)return x;const k=key(dateOf(w,d)),P=past(k),num=q=>Number.isFinite(+q.v)&&q.v!=null;
  const runs=(id,name)=>P.map(p=>({p,e:sess(p).entries?.[id]})).filter(({e})=>e&&(!name||e.name===name)&&doneSets(e).some(num)).map(({p,e})=>({p,w:weekOf(p),e,sets:doneSets(e).filter(num).map(q=>({v:+q.v,kg:q.kg}))}));
  if(x.id==='int'){const t=runs('run12')[0];return t?{...x,tip:x.tip+' On flat ground, start near '+Math.round(t.sets[0].v*1000/12*x.work/60/10)*10+' m per hard block, your last test pace. On hills, a bike or a hot day, go by effort only.'}:x}
  let H=runs(x.id,x.name);const at=key(new Date()),seen=H[0]?.p; // a day still to come counts its gap from today
  if(x.test&&!(w===1)){ // test day: show the number to beat
    if(x.unit==='tick'||!H.length)return x;
    let q=H.flatMap(h=>h.sets);const w1=x.kg!=null&&H.filter(h=>h.w===1).pop();if(w1){const m=Math.max(...w1.sets.map(s=>+s.kg));q=q.filter(s=>+s.kg===m)}
    const b=Math[x.id==='reach'?'min':'max'](...q.map(s=>s.v));return{...x,why:'Best so far: '+b+(unitName[x.unit]?' '+unitName[x.unit]:'')+'. Beat it today.',beat:b};
  }
  const planOf=h=>rawPlan(h.w,daysBetween('2026-12-28',h.p)%7).find(q=>q.id===x.id);
  H=H.filter(h=>!isCheck(h.w)||!planOf(h)?.test).map(h=>({...h,aim:readTarget(h.e.target),test:h.w===1&&!!planOf(h)?.test,hard:sess(h.p).feel==='Too hard'}));
  const M=runs('pullmax')[0],pain=settings().pain,c={gap:seen?daysBetween(seen,k<at?k:at):0,pain:!!pain&&k>=pain,max:M?Math.max(...M.sets.map(s=>s.v)):0,newMax:!!(M&&H[0]&&M.p>H[0].p)};
  const g=autoGoal(x,H,c),A=AUTO[x.id];return g?{...x,...g,range:x.hi&&x.hi!==x.lo&&!A.add&&!A.friday?x.lo+' to '+Math.max(x.hi,A.hi||0):''}:x;
}
function painNote(k){
  const p=autoGoal&&settings().pain;if(!p||k<p)return'';const n=daysBetween(p,key(new Date()));
  return `<div class="note pain"><p><b>Sharp pain noted ${nice(new Date(p+'T12:00'))}.</b> Wrist and shoulder goals are frozen. Skip anything that hurts, and go one ladder step easier.${n>7?' It has been over a week, so see a physio.':' If it lasts over a week, see a physio.'}</p><button data-a="pain" data-n="">The pain is gone</button></div>`;
}
const unitName={reps:'reps',sec:'sec',km:'km',cm:'cm',tick:''};
const target=x=>x.optional&&x.work?'+'+x.work/60+' min':x.unit==='tick'?(x.sets>1?x.sets+' blocks':''):x.unit==='km'?'12 minutes':x.unit==='cm'?(x.sets>1?x.sets+' tries':''):x.goal?(x.goal.every(v=>v===x.goal[0])?x.sets+' x '+x.goal[0]:x.goal.join(', '))+' '+unitName[x.unit]+(x.kg!=null?' at '+x.kg+' kg':''):`${x.sets} x ${x.test&&!x.hi?'max':x.hi&&x.hi!==x.lo?x.lo+' to '+x.hi:x.lo} ${unitName[x.unit]}`;
const past=k=>Object.keys(all).filter(p=>p.startsWith('sessions/')&&p.slice(9)<k).map(p=>p.slice(9)).sort().reverse();
const doneSets=e=>(e?.sets||[]).filter(s=>s&&s.done);
function lastTime(x,k){for(const p of past(k)){const e=sess(p).entries?.[x.id];if(e&&e.name===x.name&&doneSets(e).length)return{k:p,e}}return null}
function rows(x,k){
  const e=sess(k).entries?.[x.id],same=e?.name===x.name||!e?.name, last=lastTime(x,k), n=Math.max(x.sets,same?(e?.sets||[]).length:0);
  const w1=x.test&&(x.id==='press'||x.id==='split')?past(k).filter(p=>weekOf(p)===1).map(p=>doneSets(sess(p).entries?.[x.id])).find(s=>s.length):null;
  const lk=w1?Math.max(...w1.map(q=>+q.kg)):last&&!x.fix&&!x.goal?doneSets(last.e).slice(-1)[0].kg:null;
  return Array.from({length:n},(_,i)=>{const s=(same&&e?.sets?.[i])||{};let kg=s.kg??null;
    if(kg==null&&x.kg!=null){for(let j=i-1;j>=0&&kg==null;j--)kg=e?.sets?.[j]?.kg??null;kg=kg??lk??x.kg}
    return{v:s.v??null,kg:x.kg!=null?kg:null,done:!!s.done,hint:x.goal?.[i]??(x.fix||x.goal?null:doneSets(last?.e)[i]?.v)??(x.lo||null)}});
}
const pct=(w,d)=>{const k=key(dateOf(w,d));let a=0,b=0;for(const x of rawPlan(w,d)){if(x.optional)continue;a+=x.sets;b+=Math.min(x.sets,doneSets(sess(k).entries?.[x.id]).length)}return a?b/a:0};
const isDone=(w,d)=>!!sess(key(dateOf(w,d))).finished||pct(w,d)>=1;
const fmt=(e,x)=>{const s=doneSets(e);if(!s.length)return'';if(s[0].v==null)return'done';const u=x?.unit||e.unit,kg=[...new Set(s.map(q=>q.kg).filter(q=>q!=null))];return kg.length>1?s.map(q=>q.kg+' kg x '+q.v).join(', '):(kg.length?kg[0]+' kg x ':'')+s.map(q=>q.v).join(', ')+(u&&u!=='reps'?' '+u:'')};

// ---------- day ----------
function guide(gk){
  const g=G[gk];if(!g)return'';const p=g.p||(g.like&&G[g.like].p);
  return `<div class="guide">${p?`<div class="figs">${p.map(q=>`<figure>${figure(q[1],q[2])}<figcaption>${q[0]}</figcaption></figure>`).join('')}</div>${g.cap?`<p class="cap">${g.cap}</p>`:''}`:''}
  <h4>How to do it</h4><ol>${g.s.map(t=>`<li>${t}</li>`).join('')}</ol>
  <h4>Common mistakes</h4><ul>${g.m.map(t=>`<li>${t}</li>`).join('')}</ul>
  ${g.f?`<h4>Film yourself</h4><p>${g.f}</p>`:''}
  ${g.q&&WORDS.videos?`<a class="yt" href="https://www.youtube.com/results?search_query=${encodeURIComponent(g.q)}" target="_blank" rel="noopener">Find a demo video on YouTube</a>`:''}</div>`;
}
function card(x,k){
  const R=rows(x,k),all_=R.slice(0,x.sets).every(r=>r.done),last=lastTime(x,k),tick=x.unit==='tick',sw=SWAPS[x.id];
  let up=x.why?`<p class="why${x.up?' rise':''}">${esc(x.why)}</p>`:'';if(!autoGoal&&last&&x.hi&&x.kg!=null){const s=doneSets(last.e);if(s.length>=x.sets&&s.every(q=>q.v>=x.hi))up=`<p class="up">You hit ${x.hi} on every set last time. Go up by your smallest step from ${esc(s[0].kg)} kg.</p>`}
  const set=(r,i)=>tick?`<button class="blk" data-a="tick" data-i="${i}" aria-pressed="${r.done}">${x.sets>1?i+1:r.done?'Done':'Mark done'}</button>`:
   `<div class="set${r.done?' on':''}"><span class="n">${i+1}</span>${x.kg!=null?num('kg',i,r.kg,'',1,'kg'):''}${num('v',i,r.v,r.hint,x.unit==='km'?.1:x.unit==='sec'?5:1,unitName[x.unit])}<button class="chk" data-a="tick" data-i="${i}" aria-pressed="${r.done}" aria-label="Set ${i+1} done"><svg viewBox="0 0 24 24"><path d="M5 13l5 5L19 7"/></svg></button></div>`;
  const num=(f,i,v,h,st,u)=>`<span class="num"><button data-a="dec" data-f="${f}" data-i="${i}" data-st="${st}" aria-label="Less ${u}">−</button><label><input id="${x.id}-${f}-${i}" data-f="${f}" data-i="${i}" inputmode="decimal" autocomplete="off" value="${esc(v??'')}" placeholder="${esc(h??'')}" aria-label="${u}, set ${i+1}"><i>${u}</i></label><button data-a="inc" data-f="${f}" data-i="${i}" data-st="${st}" aria-label="More ${u}">+</button></span>`;
  return `<article class="ex${all_?' done':''}" data-id="${x.id}"><header><h3>${esc(x.name)}</h3>${x.test?'<b class="test">Test</b>':x.optional&&!x.stretch?'<b class="opt">Optional</b>':''}</header>
  <p class="goal"><b>${target(x)}</b>${x.rest?`<span>Rest ${x.rest>=60?(x.rest/60)+' min':x.rest+' sec'}</span>`:noRest(x)}${x.range?`<span>Range ${x.range}</span>`:''}</p>
  ${x.tip?`<p class="tip">${esc(x.tip)}</p>`:''}${last?`<p class="last">Last time, ${nice(new Date(last.k+'T12:00'))}: ${esc(fmt(last.e,x))}</p>`:''}${up}
  <div class="${tick?'blks':'sets'}">${R.map(set).join('')}</div>
  ${(x.unit==='sec'||x.work)&&R.some(r=>!r.done)?`<button class="timeit" data-a="time">${x.unit==='sec'?'Time set '+(R.findIndex(r=>!r.done)+1):x.id==='int'?(R.some(r=>r.done)?'Carry on with intervals':'Start interval timer'):'Start '+x.work/60+' minute timer'}</button>`:''}
  ${x.goal&&x.kg>0&&R.length>1&&R[0].done&&R.some(r=>!r.done)&&+R[0].v<Math.min(x.lo,x.goal[0])?`<p class="why">Set 1 was under ${Math.min(x.lo,x.goal[0])}. Use ${lighter(+R[0].kg)} kg for the rest.</p>`:''}
  <div class="foot">${G[x.g]?`<button class="link" data-a="guide" aria-expanded="${!!ui.open[x.id]}">${ui.open[x.id]?'Hide guide':'How to do it'}</button>`:''}${tick?'':`<button class="link" data-a="add">Add a set</button>`}${R.length>x.sets?`<button class="link" data-a="drop">Remove last set</button>`:''}</div>
  ${ui.open[x.id]?guide(x.g)+(autoGoal&&AUTO[x.id]&&!x.test?`<div class="swap"><h4>Sets each time</h4><p>Only change this if a check-in tells you to.</p><div class="seg"><button data-a="sets" data-n="-1" aria-label="One set fewer">−</button><b>${x.sets}</b><button data-a="sets" data-n="1" aria-label="One set more">+</button></div></div>`:'')+(sw&&!x.test?`<div class="swap"><h4>Swap for variety</h4><p>Change every four weeks, not every week, so you can see progress.</p>${[sw.name,...sw.alt.map(a=>a[0])].map(n=>`<button data-a="swap" data-n="${esc(n)}" aria-pressed="${n===x.name}">${esc(n)}</button>`).join('')}</div>`:''):''}</article>`;
}
// "No rest" label for an exercise that alternates with the next one
function noRest(x){if(!WORDS.pairs||x.unit==='tick'||x.optional)return'';const P=rawPlan(ui.w,ui.d),n=P[P.findIndex(q=>q.id===x.id)+1];return n&&n.unit!=='tick'&&P.length>1&&x.sets>1?`<span>No rest, then ${esc(n.name[0].toLowerCase()+n.name.slice(1))}</span>`:''}
const EASE=['Easy','About right','Too hard'];
// Heading above the stretches, and above the tests that follow them
function group(x,prev,d){
  if(x.stretch&&!prev?.stretch)return`<section class="grp"><h2>Stretch, ${STRETCH[d].mins} minutes</h2><p>${d<5?'On top of the session. ':''}Skipping one does not count against you. Ease in, and stop at sharp pain.</p></section>`;
  return prev?.stretch&&!x.stretch?'<section class="grp"><h2>Tests</h2></section>':'';
}
function dayView(){
  const {w,d}=ui,k=key(dateOf(w,d)),s=sess(k),P=planAt(w,d),t=todayPos();
  const note=w<=2?WORDS.light:isCheck(w)?WORDS.check:'';
  return `<section class="hero"><div class="wrap"><p class="when">Week ${w} of 12, ${DAYNAMES[d]} ${nice(dateOf(w,d))}</p><h1>${dayTitle(w,d)}</h1><p class="min">${MINS[d]?dayMins(w,d)+' minutes'+(P.some(x=>x.optional&&!x.stretch)?', plus a 12-minute walk'+(P.some(x=>x.stretch)?' and '+STRETCH[d].mins+' minutes of stretching':''):''):WORDS.rest[0]}</p><div class="man">${figure(...HERO.fig)}</div>
  ${P.length?`<div class="bar" id="bar"><i style="width:${pct(w,d)*100}%"></i></div>`:''}</div></section>
  <div class="strip"><div class="wrap"><button data-a="wk" data-n="-1" ${w===1?'disabled':''} aria-label="Previous week">‹</button><div class="days">${DAYS.map((n,i)=>`<button data-a="go" data-w="${w}" data-d="${i}" class="${i===d?'cur':''}${isDone(w,i)&&i<6?' ok':''}${t.w===w&&t.d===i?' today':''}" ${i===d?'aria-current="date"':''}><span>${n}</span><b>${dateOf(w,i).getDate()}</b></button>`).join('')}</div><button data-a="wk" data-n="1" ${w===12?'disabled':''} aria-label="Next week">›</button></div></div>
  <div class="wrap main">${painNote(k)}${autoGoal&&P.length&&k>key(new Date())?'<p class="note">Still to come. These goals move as you log the days before it.</p>':''}${note?`<p class="note">${note}</p>`:''}${isCheck(w)&&d===6?'<p class="up">Check-in week done. ${WORDS.send}</p>':''}
  ${P.length?`<p class="howto">${WORDS.howto||'The grey number is your goal, or what you did last time. Tick to accept it, or type what you really did first.'}</p>`+P.map((x,i)=>group(x,P[i-1],d)+card(x,k)).join('')+
  `<section class="fin"><h2>How was it?</h2><div class="seg">${EASE.map(e=>`<button data-a="feel" data-n="${e}" aria-pressed="${s.feel===e}">${e}</button>`).join('')}</div>${autoGoal?`<button class="painb" data-a="pain" data-n="${k}" ${settings().pain?'hidden':''}>I felt sharp or pinching pain</button>`:''}<label for="note">Notes</label><textarea id="note" rows="3" placeholder="Machine used, pain, wins">${esc(s.note||'')}</textarea><button class="big" data-a="finish" aria-pressed="${!!s.finished}">${s.finished?'Session finished. Tap to reopen':'Finish session'}</button></section>`
  :`<section class="fin"><h2>Nothing to tick today</h2><p>${WORDS.rest[1]}</p><button class="big" data-a="go" data-w="${Math.min(12,w+1)}" data-d="0">See next Monday</button></section>`}</div>`;
}

// ---------- progress ----------
const weekOf=k=>{const[y,m,d]=k.split('-').map(Number);return Math.floor(Math.round((Date.UTC(y,m-1,d)-Date.UTC(2026,11,28))/864e5)/7)+1};
const sessions=()=>Object.keys(all).filter(p=>p.startsWith('sessions/')).map(p=>p.slice(9)).sort();
const best=(e,f=q=>+q.v)=>{const v=doneSets(e).filter(q=>q.v!=null).map(f);return v.length?Math.max(...v):null};
const inWeek=(w,f)=>{const v=sessions().filter(k=>weekOf(k)===w).map(k=>f(sess(k))).filter(v=>v!=null);return v.length?Math.max(...v):null};
function progressView(){
  let n=0,streak=0;const wk=[];for(let w=1;w<=12;w++){let c=0;for(let d=0;d<6;d++)if(isDone(w,d))c++;n+=c;wk.push(c)}
  const t=todayPos(),h=Math.max(0,...sessions().map(k=>METRICS[HERO.m].f(sess(k))||0)),M=METRICS[ui.metric];
  const pts=sessions().map(k=>[k,M.f(sess(k))]).filter(p=>p[1]!=null);
  return `<section class="hero"><div class="wrap"><p class="when">Week ${t.w} of 12</p><h1>${h?HERO.title(h):'Your progress starts here'}</h1><p class="min">${h>=HERO.goal?HERO.won:HERO.aim}</p><div class="man">${figure(...HERO.fig)}</div><div class="bar"><i style="width:${Math.min(100,h/HERO.goal*100)}%"></i></div></div></section>
  <div class="wrap main"><section><h2>${n} ${n===1?'session':'sessions'} done</h2><div class="wks">${wk.map((c,i)=>`<div class="${i+1===t.w?'now':''}"><span class="col"><i style="height:${c/6*100}%"></i></span><b>${c}</b><span>W${i+1}</span></div>`).join('')}</div><p class="tip">${WORDS.week}</p></section>
  <section><h2>${M.t}</h2><div class="chips">${Object.entries(METRICS).map(([k,m])=>`<button data-a="metric" data-n="${k}" aria-pressed="${k===ui.metric}">${m.n}</button>`).join('')}</div>
  <div id="chart"></div>${pts.length?`<details id="vals"><summary>All values</summary><ul>${pts.slice().reverse().map(p=>`<li><span>${nice(new Date(p[0]+'T12:00'))}</span><b>${esc(p[1])} ${M.u}</b></li>`).join('')}</ul></details>`:''}</section>
  <section><h2>Check-ins against target</h2><p class="tip">Fills itself in from your logged tests. Grey is the target.</p>${testRows().map(([name,v,g,b])=>`<div class="tr"><h3>${esc(name)}</h3>${b?`<p>${b}</p>`:''}<div>${TESTWEEKS.map((w,i)=>`<span class="${v[i]!=null?'has':''}"><small>Week ${w}</small><b>${v[i]!=null?esc(v[i]):'·'}</b><em>${v[i]!=null&&!g[i]?'':esc(g[i])||'test'}</em></span>`).join('')}</div></div>`).join('')}</section></div>`;
}
function chart(){
  const el=$('#chart');if(!el)return;const M=METRICS[ui.metric],goal=Object.entries(M.goal||{}).map(([w,v])=>[+w*7-3.5,v]);
  const pts=sessions().map(k=>[k,M.f(sess(k))]).filter(p=>p[1]!=null).map(([k,v])=>[Math.max(0,Math.round((new Date(k+'T12:00')-new Date(2026,11,28,12))/864e5)),v,k]);
  if(!pts.length&&!goal.length){el.innerHTML='<p class="empty">Nothing logged yet. This fills in after your first session with this exercise.</p>';return}
  const W=el.clientWidth||340,H=220,l=36,r=30,tp=18,b=28,vs=[...pts,...goal].map(p=>p[1]);let hi=Math.max(...vs)*1.15,lo=ui.metric==='press'||ui.metric==='run12'||ui.metric==='jump'?Math.min(...vs)*.8:0;
  const raw=(hi-lo)/4,mag=10**Math.floor(Math.log10(raw)),stp=[1,2,5,10].find(q=>q*mag>=raw)*mag;lo=Math.floor(lo/stp)*stp;hi=Math.ceil(hi/stp)*stp;
  const X=d=>l+(W-l-r)*d/84,Y=v=>tp+(H-tp-b)*(1-(v-lo)/(hi-lo));let g='';
  for(let v=lo;v<=hi+1e-9;v+=stp)g+=`<path class="grid" d="M${l} ${Y(v)}H${W-r}"/><text x="${l-7}" y="${Y(v)+4}" text-anchor="end">${+v.toFixed(2)}</text>`;
  for(const w of[1,4,8,12])g+=`<text x="${X(w*7-3.5)}" y="${H-8}" text-anchor="middle">${w===1?'Week 1':w}</text>`;
  g+=goal.map(([x,v])=>`<circle class="tg" cx="${X(x)}" cy="${Y(v)}" r="6"/><text class="tl" x="${X(x)}" y="${Y(v)-11}" text-anchor="middle">Goal ${v}</text>`).join('');
  g+=`<path class="ln" d="${pts.map((p,i)=>(i?'L':'M')+X(p[0])+' '+Y(p[1])).join('')}"/>`+pts.map(p=>`<circle class="pt" cx="${X(p[0])}" cy="${Y(p[1])}" r="5"/>`).join('');
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(M.t)} by week">${g}</svg><p class="read">${pts.length?`Latest: <b>${esc(pts.at(-1)[1])} ${M.u}</b> on ${nice(new Date(pts.at(-1)[2]+'T12:00'))}`:'No result yet, only goals'}</p>`;
  const sv=el.querySelector('svg');if(pts.length)sv.onpointermove=sv.onpointerdown=e=>{const x=e.clientX-sv.getBoundingClientRect().left,i=pts.reduce((a,p,j)=>Math.abs(X(p[0])-x)<Math.abs(X(pts[a][0])-x)?j:a,0),p=pts[i];sv.querySelectorAll('.pt').forEach((c,j)=>c.setAttribute('r',j===i?7:5));el.querySelector('.read').innerHTML=`${nice(new Date(p[2]+'T12:00'))}: <b>${esc(p[1])} ${M.u}</b>`};
}

// ---------- plan ----------
function planView(){
  const t=todayPos();
  return `<section class="hero"><div class="wrap"><p class="when">28 Dec 2026 to 21 Mar 2027</p><h1>The 12 weeks</h1><p class="min">Tap any day to open it</p><div class="man">${figure(...HERO.fig)}</div></div></section>
  <div class="wrap main"><section><div class="cal"><span></span>${DAYS.map(d=>`<span>${d}</span>`).join('')}${Array.from({length:12},(_,i)=>i+1).map(w=>`<b class="${isCheck(w)?'ck':''}">${w}</b>${DAYS.map((n,d)=>`<button data-a="go" data-w="${w}" data-d="${d}" class="${d===6?'rest':''}${isDone(w,d)&&d<6?' ok':pct(w,d)>0?' part':''}${t.w===w&&t.d===d?' today':''}" aria-label="Week ${w} ${DAYNAMES[d]}, ${TITLES[d]}${isDone(w,d)&&d<6?', done':''}">${dateOf(w,d).getDate()}</button>`).join('')}`).join('')}</div><p class="tip">Weeks 4, 8 and 12 (in red) are check-ins.</p></section>
  ${planSections()}
  <section><h2>Your log</h2><p>Your results are saved on this phone only. ${WORDS.log}</p>
  <div class="logbtn">${WORDS.videos?'<button class="big" data-a="copy">Copy my log</button><button data-a="share">Share</button>':'<button class="big" data-a="share">Share my log</button><button data-a="copy">Copy</button>'}<button data-a="backup">Save backup file</button><button data-a="restore">Restore</button></div><p id="logmsg" role="status">${esc(sentText())}</p>
  <div id="restore" hidden><label for="paste">Paste a copied log or backup here. Days already on this phone are kept as they are.</label><textarea id="paste" rows="4"></textarea><button class="big" data-a="doimport">Add to my log</button><label class="file">or choose a backup file<input id="file" type="file" accept=".json,.txt,application/json,text/plain"></label></div></section></div>`;
}

// ---------- render and events ----------
function render(){
  $('#app').innerHTML=ui.view==='day'?dayView():ui.view==='progress'?progressView():planView();
  document.querySelectorAll('nav [data-a=view]').forEach(b=>b.setAttribute('aria-current',b.dataset.v===ui.view?'page':'false'));
  if(ui.view==='progress')chart();
  if(ui.view==='day'&&pct(ui.w,ui.d)>0&&!sess(cur()).finished){const x=rest.on&&rest.next?rest.next.x:planAt(ui.w,ui.d).find(q=>(!q.optional||q.stretch)&&todo(q)>=0);if(x)markNext({x})}
}
// ---------- moving the log: copy, share, back up, restore ----------
const OLD='workout'===APP.split('.')[0]&&APP.endsWith('.handstand')?'workout':APP;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const sentText=()=>{const t=LS.get(APP+'.sent');return t?'Last copied or saved '+nice(new Date(t))+'.':sessions().length?'Not copied or saved yet.':''};
const logData=()=>({app:APP,v:1,settings:settings(),sessions:Object.fromEntries(sessions().map(k=>[k,sess(k)]))});
// Short readable lines for a person or Claude, then the exact data so it can be restored from the same text.
function logText(){
  const L=sessions().map(k=>{const s=sess(k),e=Object.entries(s.entries||{}).filter(([,q])=>doneSets(q).length).map(([id,q])=>(q.name||id)+': '+fmt(q));return`${k} (week ${weekOf(k)})${s.finished?', finished':''}${s.feel?', '+s.feel:''}\n  ${e.join('\n  ')}${s.note?'\n  Note: '+s.note:''}`});
  return`${WORDS.logName}, step ${stepNow()}\n\n${L.join('\n')}\n\nData:${JSON.stringify(logData())}`;
}
const sent=m=>{LS.set(APP+'.sent',Date.now());const e=$('#logmsg');if(e)e.textContent=m};
const num0=v=>v==null||v===''||!Number.isFinite(+v)?null:+v;
function cleanDay(k,s){
  const o={date:k,week:weekOf(k),day:num0(s.day)??0,entries:{}};if(LADDER[s.step])o.step=+s.step;if(STAGES[s.stage])o.stage=s.stage;
  if(s.finished)o.finished=true;if(EASE.includes(s.feel))o.feel=s.feel;if(s.note)o.note=String(s.note).slice(0,2000);
  for(const id in obj(s.entries)?s.entries:{}){const e=s.entries[id];if(/^\w{1,20}$/.test(id)&&obj(e)&&Array.isArray(e.sets))o.entries[id]={name:String(e.name||''),unit:String(e.unit||''),target:String(e.target||''),sets:e.sets.slice(0,30).map(q=>({v:num0(q?.v),kg:num0(q?.kg),done:!!q?.done}))}}
  return o;
}
function importLog(text){
  let d;try{const i=text.indexOf('Data:');d=JSON.parse(i>=0?text.slice(i+5):text)}catch{return'That does not look like a workout log. Nothing was changed.'}
  if(d?.app!==APP&&d?.app!==OLD||!obj(d.sessions))return'That does not look like a workout log. Nothing was changed.';
  let n=0,kept=0;for(const k in d.sessions){if(!DATE.test(k)||!obj(d.sessions[k]))continue;if(all['sessions/'+k]){kept++;continue}save('sessions/'+k,cleanDay(k,d.sessions[k]));n++}
  const s=d.settings||{},c=settings(),p={};if(!c.step&&LADDER[s.step])p.step=+s.step;if(!c.stage&&STAGES[s.stage])p.stage=s.stage;
  if(obj(s.swaps)){const w={};for(const k in s.swaps)if(SWAPS[k]&&!c.swaps?.[k])w[k]=String(s.swaps[k]);if(Object.keys(w).length)p.swaps=w}
  if(obj(s.goals)){const g={};for(const k in s.goals)if(/^\d{1,2}-[0-6]$/.test(k)&&obj(s.goals[k])){g[k]={};for(const id in s.goals[k]){const q=s.goals[k][id];if(/^\w{1,20}$/.test(id)&&obj(q)){g[k][id]={};for(const f of['lo','hi','kg','step'])if(num0(q[f])!=null)g[k][id][f]=num0(q[f])}}}p.goals=g}
  if(c.pain===undefined&&DATE.test(s.pain||''))p.pain=s.pain;
  if(obj(s.sets)&&!c.sets){p.sets={};for(const id in s.sets){const q=s.sets[id];if(/^\w{1,20}$/.test(id)&&obj(q)&&Math.abs(+q.n)<=4&&DATE.test(q.from||''))p.sets[id]={n:+q.n,from:q.from}}}
  if(Object.keys(p).length)save('settings/main',p);
  return`${n} ${n===1?'day':'days'} added${kept?`, ${kept} already here and left as ${kept===1?'it was':'they were'}`:''}.${p.goals?' Your personal targets are set.':''}`;
}
function toast(t){const b=$('#banner');b.textContent=t;b.hidden=false;b.classList.add('good');setTimeout(()=>{b.hidden=true;b.classList.remove('good')},8000)}
function fromLink(){
  const m=location.hash.match(/^#log=([\w-]+)$/);if(!m)return;history.replaceState(null,'',location.pathname);
  try{const s=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));toast(importLog(new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0)))));render()}catch{toast('That link did not work. Nothing was changed.')}
}
addEventListener('hashchange',fromLink);
document.addEventListener('change',async e=>{if(e.target.id==='file'&&e.target.files[0]){const m=importLog(await e.target.files[0].text());render();$('#logmsg').textContent=m}});
let installer=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;$('#install').hidden=false});addEventListener('appinstalled',()=>{$('#install').hidden=true});
const cur=()=>key(dateOf(ui.w,ui.d));
function writeSet(x,i,ch,drop){
  const k=cur(),s=sess(k),R=rows(x,k),old=s.entries?.[x.id],same=!old?.name||old.name===x.name;
  let sets=R.map((r,j)=>{const q=(same&&old?.sets?.[j])||{};return{v:q.v??null,kg:q.kg??null,done:!!q.done}});
  if(drop)sets.pop();else{while(sets.length<=i)sets.push({v:null,kg:null,done:false});sets[i]={...sets[i],...ch}}
  const patch={date:k,week:ui.w,day:ui.d,entries:{[x.id]:{name:x.name,unit:x.unit,target:target(x),sets}}};
  if(!s.step)patch.step=stepNow();if(!s.stage)patch.stage=stageNow();
  save('sessions/'+k,patch);
}
function redraw(id){const x=planAt(ui.w,ui.d).find(q=>q.id===id),el=document.querySelector(`.ex[data-id="${id}"]`);if(x&&el){const now=el.classList.contains('now');el.outerHTML=card(x,cur());if(now)document.querySelector(`.ex[data-id="${id}"]`).classList.add('now')}const b=$('#bar i');if(b)b.style.width=pct(ui.w,ui.d)*100+'%'}
const val=t=>{const n=parseFloat(String(t).replace(',','.'));return Number.isFinite(n)&&n>=0?n:null};
document.addEventListener('input',e=>{
  const t=e.target;if(t.id==='note'){save('sessions/'+cur(),{date:cur(),week:ui.w,day:ui.d,note:t.value});return}
  const c=t.closest('.ex');if(!c||!t.dataset.f)return;const x=planAt(ui.w,ui.d).find(q=>q.id===c.dataset.id);writeSet(x,+t.dataset.i,{[t.dataset.f]:val(t.value)});
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.ex input'))e.target.blur()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,n=b.dataset.n,c=b.closest('.ex');
  if(c){
    const x=planAt(ui.w,ui.d).find(q=>q.id===c.dataset.id),i=+b.dataset.i,R=rows(x,cur()),r=R[i];
    if(a==='guide'){ui.open[x.id]=!ui.open[x.id];redraw(x.id);if(!ui.open[x.id])document.querySelector(`.ex[data-id="${x.id}"]`).scrollIntoView({block:'nearest'});return}
    if(a==='sets'){const q=settings().sets?.[x.id];save('settings/main',{sets:{[x.id]:{n:Math.max(-4,Math.min(4,(q?.n||0)+ +n)),from:q?.n&&q.from<cur()?q.from:cur()}}});redraw(x.id);return}
    if(a==='swap'){save('settings/main',{swaps:{[x.id]:n}});render();return}
    if(a==='time'){openTimer(x,R);return}
    if(a==='add')writeSet(x,R.length,{});
    if(a==='drop')writeSet(x,0,{},true);
    if(a==='inc'||a==='dec'){const f=b.dataset.f,st=+b.dataset.st,base=r[f]??(f==='v'?r.hint:0)??0;writeSet(x,i,{[f]:f==='kg'&&autoGoal?(a==='inc'?heavier(base):base>WEIGHTS[0]?atMost(base-.01):0):Math.max(0,Math.round((base+(a==='inc'?st:-st))*100)/100)})}
    let said=null;if(a==='tick'){
      if(r.done){writeSet(x,i,{done:false});stopRest();said=null}
      else{const v=x.unit==='tick'?null:r.v??r.hint;if(x.unit!=='tick'&&v==null){c.querySelector(`#${x.id}-v-${i}`).focus();return}
        writeSet(x,i,{done:true,...(x.unit==='tick'?{}:{v}),...(x.kg!=null?{kg:r.kg}:{})});said=x}
    }
    redraw(x.id);const f=b.dataset.f,sel=`.ex[data-id="${x.id}"] [data-a="${a}"]`+(b.dataset.i!=null?`[data-i="${i}"]`:'')+(f?`[data-f="${f}"]`:'');document.querySelector(sel)?.focus({preventScroll:true});if(said)advance(said);return;
  }
  if(a==='install'){installer?.prompt();$('#install').hidden=true}
  if(a==='copy')navigator.clipboard.writeText(logText()).then(()=>sent(WORDS.copied),()=>{$('#logmsg').textContent='Copy was blocked. Use Share or the backup file.'});
  if(a==='share'){if(navigator.share)navigator.share({text:logText()}).then(()=>sent('Shared.'),()=>{});else $('#logmsg').textContent='Sharing is not available here. Use Copy.'}
  if(a==='backup'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(logData())],{type:'application/json'}));l.download=APP.replace('.','-')+'-log-'+key(new Date())+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5000);sent('Backup saved to your downloads.')}
  if(a==='restore'){const r=$('#restore');r.hidden=!r.hidden}
  if(a==='doimport'){const m=importLog($('#paste').value);const y=scrollY;render();scrollTo(0,y);$('#logmsg').textContent=m}
  if(a==='view'){ui.view=b.dataset.v;if(ui.view==='day'&&b.getAttribute('aria-current')==='page')Object.assign(ui,todayPos());render();scrollTo(0,0)}
  if(a==='go'){ui.view='day';ui.w=+b.dataset.w;ui.d=+b.dataset.d;render();scrollTo(0,0)}
  if(a==='wk'){ui.w=Math.max(1,Math.min(12,ui.w+ +n));render()}
  if(a==='metric'){ui.metric=n;const y=scrollY;render();scrollTo(0,y)}
  if(a==='pain'){save('settings/main',{pain:n||null});render();scrollTo(0,0)}
  if(a==='step'||a==='stage'){const v=a==='step'?+n:n,t=todayPos(),k=key(dateOf(t.w,t.d)),s=sess(k),used=['ladder','ladderF','hs'].some(q=>doneSets(s.entries?.[q]).length);save('settings/main',{[a]:v});if(s[a]&&!used)save('sessions/'+k,{[a]:v});const y=scrollY;render();scrollTo(0,y)}
  if(a==='feel'){const s=sess(cur());save('sessions/'+cur(),{date:cur(),week:ui.w,day:ui.d,feel:s.feel===n?null:n});b.parentElement.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q===b&&s.feel!==n))}
  if(a==='finish'){save('sessions/'+cur(),{date:cur(),week:ui.w,day:ui.d,step:sess(cur()).step||stepNow(),stage:sess(cur()).stage||stageNow(),finished:!sess(cur()).finished});stopRest();const y=scrollY;render();scrollTo(0,y)}
  if(a==='stop')toNext();
  if(a[0]==='t'&&T)timerTap(a,n);
  if(a==='more'&&rest.on&&!rest.plain){const n=Math.max(rest.end,Date.now())+15000;rest.end=n;rest.len=Math.max(rest.len,(n-Date.now())/1000);rest.over=false;$('#restname').textContent='Rest';$('#restgo').textContent='Skip rest';bookRest();drawRest()}
  if(a==='small')sizeRest(false);
  if(a==='big')sizeRest(!$('#rest').classList.contains('mid'));
});
// rest timer
let rest={end:0,id:0},audio=null;
function wakeAudio(){try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();return audio.resume()}catch{return Promise.resolve()}}
// Square wave with a short fade in and out: carries over music and phone speakers better than a pure tone.
function beep(t,f=880,len=.15){const o=audio.createOscillator(),g=audio.createGain(),a=audio.currentTime+t;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.45,a+.008);g.gain.setValueAtTime(.45,a+len-.01);g.gain.linearRampToValueAtTime(0,a+len);o.connect(g).connect(audio.destination);o.start(a);o.stop(a+len);return o}
const quiet=l=>{l?.forEach(o=>{try{o.stop()}catch{}})};
// Rest opens as a big card in the middle. "Make small" turns it into a bar above the menu, tapping the time makes it big again.
// What comes after a set. Exercises with no rest (or marked pair) alternate with the one after them, set by set.
function chain(P,j){
  const open=x=>x.unit!=='tick'&&(x.pair||WORDS.pairs&&!x.rest);let a=j,b=j;
  while(a>0&&open(P[a-1])&&P[j].unit!=='tick')a--;while(b<P.length-1&&open(P[b])&&P[b+1].unit!=='tick')b++;return P.slice(a,b+1);
}
const todo=x=>rows(x,cur()).slice(0,x.sets).findIndex(r=>!r.done);
function after(x){
  const P=planAt(ui.w,ui.d),j=P.findIndex(q=>q.id===x.id),C=chain(P,j),c=C.findIndex(q=>q.id===x.id);
  const pick=C.map((q,n)=>({x:q,i:todo(q),n})).filter(q=>q.i>=0).sort((p,q)=>p.i-q.i||p.n-q.n)[0];
  if(pick){const last=C[C.length-1].rest;return{...pick,rest:pick.x.id===x.id||pick.n<c?x.rest||(C.length>1?last:0):x.rest}}
  const nx=P.slice(P.indexOf(C[C.length-1])+1).find(q=>todo(q)>=0);if(!nx)return null;
  return{x:nx,i:todo(nx),fresh:true,rest:x.unit==='tick'||nx.stretch&&!x.stretch||x.stretch&&!nx.stretch?0:!x.rest?(WORDS.between||45):x.rest>=30&&WORDS.between?Math.max(x.rest>=90?WORDS.betweenHard:WORDS.between,x.rest):x.rest};
}
function nextText(n){
  const x=n.x,r=rows(x,cur())[n.i],what=x.unit==='tick'?'':x.test&&!x.hi?'Test':r.hint==null?'':r.hint+' '+unitName[x.unit]+(r.kg!=null?' at '+r.kg+' kg':'');
  return[x.sets>1?'Set '+(n.i+1)+' of '+x.sets:'',what].filter(Boolean).join(', ');
}
// Opens after every set: a countdown when there is a rest, and always what to do next.
function advance(x,spent=0){
  const n=after(x),s=n?Math.round(n.rest-spent):0;stopRest();
  rest={end:Date.now()+Math.max(0,s)*1000,len:s,beeps:[],on:true,next:n,plain:s<=0};
  const el=$('#rest');el.classList.toggle('plain',s<=0);el.classList.remove('go');
  $('#restname').textContent=s>0?(n.fresh?'Rest, then a new exercise':'Rest'):!n?'Last exercise done':n.fresh?'Next exercise':n.x.id===x.id?'Next set':'No rest, go straight to';
  $('#nextname').textContent=n?n.x.name:'Tap Finish session when you are ready';$('#nextset').textContent=n?nextText(n):'';$('#nextlab').hidden=s<=0;
  $('#restgo').textContent=s>0?'Skip rest':'OK';sizeRest(true);el.hidden=false;markNext(n);
  const mine=rest;if(s>0){rest.id=setInterval(drawRest,200);wakeAudio().then(()=>{if(rest===mine&&mine.on)bookRest()});lockRest(mine);drawRest()}
}
function markNext(n){document.querySelectorAll('.ex.now').forEach(e=>e.classList.remove('now'));if(n)document.querySelector(`.ex[data-id="${n.x.id}"]`)?.classList.add('now')}
function toNext(){const n=rest.next;stopRest();if(ui.view!=='day'||typing())return;const e=n?document.querySelector(`.ex[data-id="${n.x.id}"]`):document.querySelector('.fin');const r=e?.getBoundingClientRect();if(r&&(n&&!n.fresh&&r.top>60&&r.bottom<innerHeight-90))return;e?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
function stopRest(){clearInterval(rest.id);quiet(rest.beeps);try{rest.lock?.release()}catch{}rest.on=false;$('#rest').hidden=true}
function sizeRest(big){$('#rest').classList.toggle('mid',big);$('#left').setAttribute('aria-label',big?'Time left':'Time left. Tap to make it big')}
function lockRest(r){try{navigator.wakeLock?.request('screen').then(l=>{r.on&&rest===r?r.lock=l:l.release()}).catch(()=>{})}catch{}}
function bookRest(){if(!audio)return;quiet(rest.beeps);const e=(rest.end-Date.now())/1000;try{rest.beeps=[[e-3,660,.12],[e-2,660,.12],[e-1,660,.12],[e,1040,.35],[e+.5,1040,.35]].filter(b=>b[0]>=0).map(b=>beep(...b))}catch{}}
function drawRest(){
  const ms=rest.end-Date.now(),s=Math.ceil(ms/1000);$('#restbar i').style.width=Math.max(0,Math.min(100,ms/rest.len/10))+'%';$('#rest').classList.toggle('go',s<=0);
  if(s>0){$('#left').textContent=clock(s);return}
  $('#left').textContent='Go';$('#restname').textContent='Rest over';$('#restgo').textContent='OK';if(!rest.over){rest.over=true;try{navigator.vibrate?.([300,150,300])}catch{}}
  if(ms<-1500)toNext();
}
// ---------- work timer: holds count up, blocks count down. Beeps are booked ahead on the audio clock ----------
let T=null;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const elapsed=()=>T.base+(T.t0?(Date.now()-T.t0)/1000:0);
function openTimer(x,R){
  stopRest();const i=R.findIndex(r=>!r.done),pre=LS.get(APP+'.pre')||10;
  T={x,i,pre,hold:x.unit==='sec'&&!x.stretch,goal:x.unit==='sec'?(x.goal?.[i]||x.hi||x.lo):0,base:0,t0:Date.now(),beeps:[],id:setInterval(drawTimer,200),ticked:0,open:true};
  if(x.stretch)T.ph=x.both?[{n:'First side',s:x.lo},{n:'Change sides',s:10,easy:1},{n:'Second side',s:x.lo}]:[{n:x.name,s:x.lo}];
  else if(!T.hold){T.ph=[];const todo=x.id==='int'?R.map((r,j)=>j).filter(j=>!R[j].done):[i];todo.forEach((j,q)=>{T.ph.push({n:x.id==='int'?WORDS.hard+', block '+(j+1)+' of '+R.length:x.name,s:x.work,j});if(x.ease&&q<todo.length-1)T.ph.push({n:WORDS.easy,s:x.ease,easy:1})})}
  $('#timer').hidden=false;document.body.style.overflow='hidden';wakeAudio().then(book);
  try{navigator.wakeLock?.request('screen').then(l=>{T?T.lock=l:l.release()}).catch(()=>{})}catch{}
  drawTimer();$('#timer [data-a=tstop]')?.focus();
}
// beep plan in seconds from the start of the get-ready countdown: [time, pitch, length]
function beepPlan(){
  const p=T.pre,b=[[p-3,520,.12],[p-2,520,.12],[p-1,520,.12],[p,1040,.5]];
  if(T.hold){if(T.goal)b.push([p+T.goal,1320,.8]);for(let s=5;s<=300;s+=5){if(Math.abs(s-T.goal)<2)continue;if(s%10===0)b.push([p+s,880,.12],[p+s+.2,880,.12]);else b.push([p+s,880,.12])}}
  else{let t=p;T.ph.forEach((h,q)=>{if(h.s>=600)b.push([t+h.s/2,880,.12],[t+h.s/2+.2,880,.12],[t+h.s-60,880,.12],[t+h.s-59.8,880,.12]);t+=h.s;for(const c of[3,2,1])b.push([t-c,520,.12]);const nx=T.ph[q+1];b.push([t,nx&&!nx.easy?1040:660,.6]);if(!nx)b.push([t+.8,660,.6])})}
  return b;
}
function hush(){T.beeps.forEach(o=>{try{o.stop()}catch{}});T.beeps=[]}
function book(){if(!T||!T.t0||!audio)return;hush();const e=elapsed();try{T.beeps=beepPlan().filter(b=>b[0]>=e).map(b=>beep(b[0]-e,b[1],b[2]))}catch{}}
function closeTimer(){if(!T)return;hush();clearInterval(T.id);try{T.lock?.release()}catch{}T=null;$('#timer').hidden=true;document.body.style.overflow=''}
function paint(cls,top,big,sub,btns){const el=$('#timer');el.className=cls;$('#ttop').textContent=top;$('#tbig').textContent=big;$('#tsub').textContent=sub;if(T.btns!==btns){T.btns=btns;$('#tbtn').innerHTML=btns}}
function drawTimer(){
  if(!T)return;const e=elapsed()-T.pre;
  if(T.res!=null){paint('res','Your hold',T.res+' sec','Take off the seconds it took you to get down.','<button data-a="tadj" data-n="-1">− 1</button><button data-a="tadj" data-n="1">+ 1</button><button class="go" data-a="tsave">Save set</button><button data-a="tclose">Discard</button>');return}
  if(e<0){paint('ready','Get ready',String(Math.ceil(-e)),T.hold?'Long beep means start. Then one beep every 5 seconds, two beeps every 10, and a long high beep at '+T.goal+'.':'Long beep means start. Keep this screen on.',`<button data-a="tpre">Get ready: ${T.pre} sec</button><button data-a="tclose">Cancel</button>`);return}
  if(T.hold){paint('work',T.x.name,String(Math.floor(e)),e>=T.goal?'Goal reached. Tap when you are down.':'Goal '+(!T.x.goal&&T.x.hi&&T.x.hi!==T.x.lo?T.x.lo+' to '+T.x.hi:T.goal)+' sec','<button class="go" data-a="tstop">Stop</button>');return}
  let t=0,q=0;while(q<T.ph.length&&e>=t+T.ph[q].s){t+=T.ph[q].s;q++}
  while(T.ticked<q){const h=T.ph[T.ticked++];if(!h.easy&&T.x.unit==='tick'){writeSet(T.x,h.j,{done:true});redraw(T.x.id)}}
  if(q>=T.ph.length){const x=T.x;if(x.stretch){writeSet(x,T.i,{v:x.lo,done:true});redraw(x.id)}try{navigator.vibrate?.([300,100,300])}catch{}clearInterval(T.id);const late=T;T.id=0;setTimeout(()=>{if(T===late)closeTimer();if(x.unit==='km')document.getElementById(x.id+'-v-0')?.focus();else advance(x)},1600);paint('res',x.name,'Done',x.unit==='km'?'Now enter your distance.':'','');return}
  const h=T.ph[q],nx=T.ph[q+1];paint(h.easy?'ease':'work',h.n,clock(Math.ceil(t+h.s-e)),nx?'Next: '+nx.n.toLowerCase():'',`<button class="go" data-a="tpause">${T.t0?'Pause':'Resume'}</button><button data-a="tclose">End</button>`);
}
function timerTap(a,n){
  if(a==='tclose')return closeTimer();
  if(a==='tpre'){const o=[5,10,15,20],left=T.pre-elapsed();T.pre=o[(o.indexOf(T.pre)+1)%4];LS.set(APP+'.pre',T.pre);T.base=0;T.t0=Date.now();book()}
  if(a==='tpause'){if(T.t0){T.base=elapsed();T.t0=0;hush()}else{T.t0=Date.now();wakeAudio().then(book)}}
  if(a==='tstop'){T.res=Math.max(0,Math.floor(elapsed()-T.pre));T.at=Date.now();hush();clearInterval(T.id)}
  if(a==='tadj')T.res=Math.max(0,T.res+ +n);
  if(a==='tsave'){const x=T.x;writeSet(x,T.i,{v:T.res,done:true});const spent=Math.round((Date.now()-T.at)/1000);closeTimer();redraw(x.id);advance(x,spent);return}
  drawTimer();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&rest.on&&!rest.plain){drawRest();const r=rest;wakeAudio().then(()=>{if(r.on&&rest===r)bookRest()});lockRest(r)}if(!document.hidden&&T?.t0&&T.res==null){drawTimer();wakeAudio().then(book);try{navigator.wakeLock?.request('screen').then(l=>{T?T.lock=l:l.release()}).catch(()=>{})}catch{}}});
const ro=new ResizeObserver(()=>{if(ui.view==='progress')chart()});ro.observe($('#app'));
const hot=window.claude?.hot;hot?.snapshot?.(()=>({view:ui.view,w:ui.w,d:ui.d,metric:ui.metric,open:ui.open}));
function start(d){if(d&&d.view)ui={...ui,...d};render();status();connect().then(fromLink)}
if(hot?.ready)hot.ready(start);else start(hot?.data);
}
