// What is special to this plan on the Workout, Progress and Plan tabs.
const dayTitle=(w,d)=>w===1&&d===0?'Push strength':TITLES[d], dayMins=(w,d)=>w===1&&d===0||d===5?40:d===4&&w>2?50:MINS[d];
const HERO={fig:[{...HS,hip:[80,43],ft:[90,1],toe:[94,-6],ft2:[52,34],kb2:-1},{air:1}],m:'hold',goal:45,title:h=>`Best wall hold: ${h} sec`,aim:'Week 12 target: 45 to 60 sec',won:'Week 12 target reached'};
const WORDS={pairs:true,between:90,betweenHard:120,howto:'The grey numbers are your goals, worked out from your last results. Type what you really did, then tick, or the next goals will be wrong.',rest:['Recover, you grow today','Sleep, walk if you like, and eat enough protein.'],light:'Weeks 1 and 2 use one set less, so your wrists and tendons can catch up.',check:'Check-in week. Tests replace the main sets.',
  send:'Open Plan and tap Copy my log, then paste it into your Claude project.',log:'Copy your log and paste it into your Claude project before each check-in, and now and then as a backup.',copied:'Copied. Paste it into your Claude project.',
  week:'Out of 6 each week. Five or more in most weeks is what makes the plan work.',hard:'Hard',easy:'Easy',videos:true,logName:'Workout log'};
const low=e=>{const v=doneSets(e).filter(q=>q.v!=null).map(q=>+q.v);return v.length?Math.min(...v):null};
const METRICS={
  hold:{n:'Wall hold',u:'sec',t:'Longest wall handstand',f:s=>best(s.entries?.hold),goal:{4:20,8:35,12:45}},
  pullmax:{n:'Max pull-ups',u:'reps',t:'Strict pull-ups in one set',f:s=>best(s.entries?.pullmax),goal:{4:16,8:17,12:18}},
  press:{n:'Press',u:'kg',t:'Overhead press, estimated one-rep max per hand',f:s=>s.entries?.press?.name===SWAPS.press.name?best(s.entries.press,q=>Math.round(q.kg*(1+q.v/30)*10)/10):null},
  pike:{n:'Ladder reps',u:'reps',t:'Best Monday ladder set, resets when you move up a step',f:s=>best(s.entries?.ladder)},
  vol:{n:'Friday pull-ups',u:'reps',t:'Total Friday pull-ups',f:s=>{const v=doneSets(s.entries?.pull);return v.length?v.reduce((a,q)=>a+(+q.v||0),0):null}},
  run12:{n:'12 minutes',u:'km',t:'Distance in the 12-minute test',f:s=>best(s.entries?.run12)},
  split:{n:'Split squat',u:'reps',t:'Split squat, best set per leg',f:s=>best(s.entries?.split)},
  hollow:{n:'Hollow hold',u:'sec',t:'Hollow body hold',f:s=>best(s.entries?.hollow),goal:{4:30,8:45,12:60}},
  jump:{n:'Jump',u:'cm',t:'Jump height',f:s=>best(s.entries?.jump)},
  toes:{n:'Toe reach',u:'cm',t:'Fingertips to floor, smaller is better',f:s=>low(s.entries?.toes)}
};
function testRows(){
  const ho=M=>TESTWEEKS.map(w=>inWeek(w,METRICS[M].f)),plus=(b,a)=>b==null?'+'+a:String(Math.round((b+a)*10)/10);
  const atW1=id=>{const s1=sessions().filter(k=>weekOf(k)===1).map(k=>sess(k).entries?.[id]).find(e=>doneSets(e).length),kg=s1&&Math.max(...doneSets(s1).map(q=>+q.kg));
  return[kg,TESTWEEKS.map(w=>inWeek(w,s=>{const v=doneSets(s.entries?.[id]).filter(q=>+q.kg===kg).map(q=>+q.v);return v.length?Math.max(...v):null}))]};
  const [kg,pr]=atW1('press'),[skg,sp]=atW1('split');
  const r=TESTWEEKS.map(w=>{const v=sessions().filter(k=>weekOf(k)===w).map(k=>best(sess(k).entries?.reach,q=>-q.v)).filter(v=>v!=null);return v.length?-Math.max(...v):null});
  const toes=TESTWEEKS.map(w=>{const v=(w===1?[1,2]:[w]).map(q=>inWeek(q,s=>{const x=low(s.entries?.toes);return x==null?null:-x})).find(q=>q!=null);return v==null?null:-v||0});
  const st=TESTWEEKS.map(w=>inWeek(w,s=>s.step?+s.step-1:null)),j=ho('jump'),ph=TESTWEEKS.map(w=>inWeek(w,s=>doneSets(s.entries?.photo).length?1:null)).map(v=>v?'Taken':null);
  return[['Wall handstand hold, sec',ho('hold'),['','20 to 25','35','45 to 60'],''],['Floor pike push-ups, best set',TESTWEEKS.map(w=>inWeek(w,s=>s.entries?.ladder?.name===LADDER[1].n?best(s.entries.ladder):null)),['','8','10 or more','On step 2 or 3'],''],['Ladder step passed',st,['','None yet','1','2'],''],
  ['Overhead press reps'+(kg?' at '+kg+' kg':' at week 1 weight'),pr,['',plus(pr[0],2),plus(pr[0],4),plus(pr[0],6)],''],['Strict pull-ups',ho('pullmax'),['','16','17 to 18','18 to 20'],''],
  ['Distance in 12 minutes, km',ho('run12'),['','Further','Further','Further'],''],['Jump height, cm',j,['',plus(j[0],1),j[0]==null?'+2 to 3':plus(j[0],2)+' to '+plus(j[0],3),j[0]==null?'+3 to 5':plus(j[0],3)+' to '+plus(j[0],5)],''],
  ['Split squat reps per leg'+(skg?' at '+skg+' kg':' at week 1 weight'),sp,['',plus(sp[0],2),plus(sp[0],4),plus(sp[0],6)],''],['Hollow body hold, sec',ho('hollow'),['','30','45','60'],''],
  ['Thumbs to wall, cm gap',r,['','Closer','0','0, elbows straight'],''],['Fingertips to floor, cm gap',toes,['Saturday 9 Jan','Closer','Closer','Closer, or 0'],''],['Shoulder photo',ph,['','Too early','Slight change','Visible change'],'']];
}
function passes(step){
  const L=LADDER[step],S=sessions().map(sess).filter(s=>{const e=s.entries||{};return(e.ladder?.name===L.n&&doneSets(e.ladder).length)||(e.ladderF?.name===L.n&&doneSets(e.ladderF).length)});
  return S.map(s=>{const l=s.entries.ladder?.name===L.n?s.entries.ladder:s.entries.ladderF;return doneSets(l).filter(q=>+q.v>=L.pr).length>=L.ps&&doneSets(s.entries.hold).filter(q=>+q.v>=L.hv).length>=L.hs});
}
function planSections(){
  const st=stepNow(),sg=stageNow(),p=passes(st),two=p.length>1&&p.at(-1)&&p.at(-2);
  return `<section><h2>Handstand push-up ladder</h2><p>You are on step ${st}. Move up when you pass both tests in two sessions in a row.</p><p class="tip">Expected: step 1 to week 4, step 1 to 2 in weeks 5 to 7, step 2 in week 8, step 2 to 3 in weeks 9 to 11.</p>${two&&st<5?'<p class="up">You passed both tests twice in a row. Time for the next step.</p>':p.length&&p.at(-1)?'<p class="up">You passed both tests last time. One more and you can move up.</p>':''}
  <ol class="lad">${[5,4,3,2,1].map(i=>`<li class="${i===st?'cur':i<st?'ok':''}"><button data-a="step" data-n="${i}" aria-pressed="${i===st}"><b>${i}</b><span>${LADDER[i].n}<small>${LADDER[i].push}, and hold ${LADDER[i].hold}</small></span></button></li>`).join('')}</ol></section>
  <section><h2>Freestanding handstand</h2><p>Separate side skill, Wednesday and Saturday.</p><ol class="lad">${Object.entries(STAGES).map(([k,s])=>`<li class="${k===sg?'cur':k<sg?'ok':''}"><button data-a="stage" data-n="${k}" aria-pressed="${k===sg}"><b>${k}</b><span>${s.n}<small>Move on at: ${s.t}</small></span></button></li>`).join('')}</ol></section>
  <section><h2>How your goals move</h2><ul class="rules"><li><b>You hit every set:</b> one more rep each next time. At the top of the range, the weight goes up.</li><li><b>You miss a set:</b> the same goal again. Miss twice in a row and it takes a small step back.</li><li><b>You change weight part way:</b> all your sets count, so you start in between.</li><li><b>You tap Too hard:</b> same numbers next time. Twice in a row makes it about 10% easier.</li><li><b>Wall holds:</b> 2 seconds longer after you hit every set.</li><li><b>Friday pull-ups:</b> one more rep on one set, and a new max test can raise them all.</li></ul><p class="tip">These are suggestions based on coaching judgement. Your form and joints come first.</p>
  <p>Goals only use your dumbbell settings: ${WEIGHTS.join(', ')} kg.</p></section>
  <section class="safe"><h2>Rules that keep you training</h2><ul><li>Stop most sets with 1 to 3 good reps left.</li><li>Missed a day? Skip it and carry on. Keep a day between Monday and Friday type sessions.</li><li>Sharp or pinching pain: go back one ladder step. If it lasts over a week, see a physio.</li><li>Chest pain, faintness or unusual breathlessness: stop and get medical help.</li><li>Halve your sets for a week if two of these last several days: falling reps, sore joints, poor sleep, a resting heart rate 5 or more above normal.</li></ul></section>`;
}
