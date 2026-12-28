// What is special to this plan on the Workout, Progress and Plan tabs.
const dayTitle=(w,d)=>TITLES[d], dayMins=(w,d)=>MINS[d];
const HERO={fig:[{raw:[[[84,26],[84,56]],[[84,30],[70,18],[60,2]],[[84,30],[98,18],[108,2]],[[84,56],[72,74],[60,90]],[[84,56],[96,74],[108,90]]],hd:[84,12]},{air:1}],m:'pullmax',goal:5,title:h=>`Best: ${h} ${h===1?'pull-up':'pull-ups'} in a row`,aim:'Goal: 5 in a row',won:'You reached 5 in a row'};
const WORDS={rest:['Rest day, enjoy it','Muscles get stronger while you rest. Play, stretch or do nothing.'],light:'Weeks 1 and 2 use one set less, so your body can get used to it.',check:'Check-in week. The tests are in, and most exercises have one set less.',
  send:'Open Plan and tap Share my log to send it to your training partner.',log:'Share your log with your training partner at each check-in, and save a backup now and then.',copied:'Copied. Paste it into a message to your training partner.',
  week:'Out of 6 each week. Missed one? Just carry on with the next.',hard:'Jog',easy:'Walk',videos:false,logName:'Moves log'};
const low=e=>{const v=doneSets(e).filter(q=>q.v!=null).map(q=>+q.v);return v.length?Math.min(...v):null};
const METRICS={
  pullmax:{n:'Pull-ups',u:'reps',t:'Pull-ups in a row',f:s=>best(s.entries?.pullmax),goal:{4:2,8:3,12:4}},
  hang:{n:'Bar hang',u:'sec',t:'Longest bar hang',f:s=>best(s.entries?.hang),goal:{12:30}},
  push:{n:'Push-ups',u:'reps',t:'Best push-up set, starts again when you go a step lower',f:s=>best(s.entries?.push)??best(s.entries?.pushF)},
  run12:{n:'12 minutes',u:'km',t:'Distance in 12 minutes',f:s=>best(s.entries?.run12)},
  jump:{n:'Jump',u:'cm',t:'Jump height',f:s=>best(s.entries?.jump)},
  toes:{n:'Toe reach',u:'cm',t:'Gap to your toes, smaller is better',f:s=>low(s.entries?.toes)}
};
function testRows(){
  const ho=M=>TESTWEEKS.map(w=>inWeek(w,METRICS[M].f)),T=k=>['',...TARGETS[k]];
  const toes=TESTWEEKS.map(w=>{const v=inWeek(w,s=>{const x=low(s.entries?.toes);return x==null?null:-x});return v==null?null:-v||0});
  return[['Pull-ups in a row',ho('pullmax'),T('pullmax'),''],['Bar hang, sec',ho('hang'),T('hang'),''],['Push-up step',TESTWEEKS.map(w=>inWeek(w,s=>s.step?+s.step:null)),T('pushStep'),''],
  ['Distance in 12 minutes, km',ho('run12'),T('run12'),''],['Jump height, cm',ho('jump'),T('jump'),''],['Gap to toes, cm',toes,T('toes'),'']];
}
function passes(step){
  const L=LADDER[step];
  return sessions().map(sess).flatMap(s=>['push','pushF'].map(k=>s.entries?.[k]).filter(e=>e?.name===L.n&&doneSets(e).length>1)).map(e=>doneSets(e).length>=LADDER_PASS.sets&&doneSets(e).every(q=>+q.v>=LADDER_PASS.reps));
}
function planSections(){
  const st=stepNow(),p=passes(st),two=p.length>1&&p.at(-1)&&p.at(-2);
  return `<section><h2>Push-up steps</h2><p>You are on step ${st}. Go to the next step after 3 sets of 10 clean reps, two sessions in a row.</p>${two&&st<4?'<p class="up">3 sets of 10, twice in a row. Time for the next step.</p>':p.at(-1)&&st<4?'<p class="up">3 sets of 10 last time. One more and you can move on.</p>':''}
  <ol class="lad">${[4,3,2,1].map(i=>`<li class="${i===st?'cur':i<st?'ok':''}"><button data-a="step" data-n="${i}" aria-pressed="${i===st}"><b>${i}</b><span>${LADDER[i].n}</span></button></li>`).join('')}</ol></section>
  <section class="safe"><h2>Good to know</h2><ul><li>Good form ends the set, not the number.</li><li>Have your training partner next to you for anything on the bar or a chair. Step down, never drop.</li><li>Sore wrists, or any sharp or joint pain: stop that exercise and tell your training partner. If it lasts more than a week, see a doctor or physio.</li><li>Chest pain, feeling faint or unusually out of breath: stop and get help straight away.</li><li>Tired or sore two days in a row? Take a day off.</li><li>Went to bed late? Sleep in and skip the session.</li><li>Have a small snack first if you want one, and drink water.</li><li>Compare your results only with your own last ones.</li></ul></section>`;
}
