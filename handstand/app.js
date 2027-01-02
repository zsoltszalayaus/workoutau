const APP='workout.handstand';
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

// A 12-week wall handstand push-up plan as data.
const START = new Date(2026, 11, 28);
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DAYNAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const TITLES = ['Push strength and legs','Intervals','Pull strength and core','Jump and legs','Shoulder size, pull-ups and core','Easy cardio, handstand and mobility','Rest day'];
const MINS = [45,30,40,30,45,30,0];
const TESTWEEKS = [1,4,8,12];
const isCheck = w => w===4||w===8||w===12;

const LADDER = {
  1:{n:'Pike push-up, feet on the floor',g:'pike1',push:'3 x 10',ps:3,pr:10,hold:'3 x 20 sec',hs:3,hv:20},
  2:{n:'Pike push-up, feet at knee height',g:'pike2',push:'3 x 8',ps:3,pr:8,hold:'3 x 30 sec',hs:3,hv:30},
  3:{n:'Pike push-up, feet at hip height',g:'pike3',push:'3 x 8',ps:3,pr:8,hold:'3 x 45 sec',hs:3,hv:45},
  4:{n:'Wall handstand, 5-second lowering onto a pad',g:'neg',push:'5 x 3',ps:5,pr:3,hold:'60 sec',hs:1,hv:60},
  5:{n:'Wall handstand push-up onto pads',g:'hspu',push:'1 strict rep to the floor',ps:1,pr:1,hold:'60 sec',hs:1,hv:60}
};
const STAGES = {
  A:{n:'Chest to the wall, shift weight from hand to hand',g:'hsA',t:'30 second hold and 10 slow shifts'},
  B:{n:'Chest to the wall, float one foot off, then both',g:'hsB',t:'5 floats of 3 seconds'},
  C:{n:'Back to the wall, pull your heels off',g:'hsC',t:'5 floats of 5 seconds'},
  D:{n:'Kick up in open space on grass',g:'hsD',t:'10 seconds, 3 times in one session'}
};
const SWAPS = {
  press:{name:'Standing dumbbell overhead press',alt:[['Arnold press','arnold'],['One-arm press','onearm']]},
  row:{name:'One-arm dumbbell row',alt:[['Inverted row','invrow'],['Archer row','archer']]},
  wpull:{name:'Weighted pull-up',alt:[['Chin-up','chin'],['Slow 5-second lowering','slowpull']]},
  dip:{name:'Dip',alt:[['Ring push-up','ringpu'],['Diamond push-up','diamond'],['Decline push-up','decline']]},
  split:{name:'Bulgarian split squat',alt:[['Step-up','stepup'],['Assisted pistol squat','pistol']]}
};
// Tips for swapped exercises where the original tip does not fit.
const SWAPTIPS = {'Inverted row':'Then straight into lateral raises.','Chin-up':'','Slow 5-second lowering':'Jump or step up, then take 5 seconds to lower.'};
// unit: reps, sec, km, cm, tick. rest in seconds, 0 means go straight on.
function mainPlan(w, d, step, stage, swaps) {
  const L = LADDER[step]||LADDER[1], S = STAGES[stage]||STAGES.A, light = w<=2, chk = isCheck(w), first = w===1;
  const n = s => light ? Math.max(1, s-1) : s;
  const E = (id,name,g,sets,lo,hi,unit,kg,rest,tip,test) => {
    const sw = SWAPS[id], pick = sw && (swaps||{})[id];
    const alt = pick && !test && sw.alt.find(a=>a[0]===pick);
    return {id, name: alt?alt[0]:name, g: alt?alt[1]:g, sets, lo, hi, unit, kg: alt && ['Chin-up','Slow 5-second lowering','Inverted row','Archer row'].includes(pick) ? null : kg, rest, tip: alt && pick in SWAPTIPS ? SWAPTIPS[pick] : tip, test};
  };
  const warm = E('warm','Warm-up, 5 minutes','warm',1,0,0,'tick',null,0,'Wrists, cat-cows, scapular push-ups, arm circles, downward dog.');
  const lat = (id,sets,lo,kg) => E(id,'Lateral raise','lat',sets,lo,20,'reps',kg,0,'Go straight into the next exercise.');
  const fly = (id,sets,lo,kg) => E(id,'Bent-over rear shoulder fly','fly',sets,lo,20,'reps',kg,60);
  const practice = Object.assign(E('hs','Freestanding handstand practice, 5 min',S.g,1,0,0,'tick',null,0,'Stage '+stage+': '+S.n.toLowerCase()+'. Stop when it gets sloppy.'),{work:300});
  const lad = step===4?[2,3]:step===5?[1,5]:[5,8];
  const holdTip = 'Ladder test: '+L.hold+'.';
  const legs = w===1 ? [] : [E('squat','Goblet squat','goblet',n(3),10,15,'reps',20,0,'One dumbbell. Go straight into the walkouts.'), E('walkout','Hamstring walkout','walkout',n(3),6,10,'reps',null,45,'One rep is out and back.')];
  if (d===0) return chk ? [warm,
    E('hold','Wall handstand, chest facing the wall','hold',2,10,60,'sec',null,120,'Two tries. Hold until form breaks, then walk down.',true),
    E('ladder',L.n,L.g,1,lad[0],0,'reps',null,120,'Clean reps until your form slips.',true),
    E('press','Standing dumbbell overhead press','press',1,6,0,'reps',14,120,'Use your week 1 weight and get your best set of clean reps.',true),
    lat('lat',3,12,6), fly('fly',3,12,5), ...legs]
  : [warm,
    E('hold','Wall handstand, chest facing the wall','hold',n(5),10,20,'sec',null,45,first?'First set is a test: hold as long as you can with good form and time it.':'Stop before form breaks. '+holdTip,first),
    E('ladder',L.n,L.g,n(4),lad[0],lad[1],'reps',null,120,first?'First set is a test: clean reps until form slips. Then 5 to 8.':'Ladder test: '+L.push+'.',first),
    E('press','Standing dumbbell overhead press','press',n(3),6,10,'reps',14,90,first?'Starting guess is 14 to 16 kg per hand. The weight you use today is your test weight.':'Weight is per hand.'),
    lat('lat',n(3),12,6), fly('fly',n(3),12,5), ...legs];
  if (d===1) {
    const wu = E('warmc','Easy warm-up, 5 minutes','cardio',1,0,0,'tick',null,0,'Bike, rower, uphill walk, stairs or rope.');
    const cd = E('cool','Easy cool-down','cardio',1,0,0,'tick',null,0);
    if (first||chk) return [wu, Object.assign(E('run12','12-minute test','run12',1,0,0,'km',null,0,'As far as you can in 12 minutes. Same route or machine each time.',true),{work:720}), cd];
    const iv = w<=3?[5,2]:w<=7?[4,3]:[5,3];
    return [wu, Object.assign(E('int',iv[0]+' x '+iv[1]+' min hard, 2 min easy between','cardio',iv[0],0,0,'tick',null,120,'Hard means you can only get out 2 or 3 words. The timer ticks each hard block for you.'),{work:iv[1]*60,ease:120}), cd];
  }
  if (d===2) return [warm, practice,
    ...(first||chk ? [E('pullmax','Max strict pull-ups','pull',1,first?12:14,0,'reps',null,180,'One set of clean reps from a dead hang, chin over the bar.',true)] : []),
    ...(chk ? [] : [E('wpull','Weighted pull-up','wpull',n(4),5,6,'reps',5,120,'Weight in a backpack.')]),
    E('row','One-arm dumbbell row','row',n(3),8,12,'reps',22,0,'Reps each side. Then straight into lateral raises.'),
    Object.assign(lat('lat',n(3),12,6),{rest:60,tip:''}),
    E('knee','Hanging knee or leg raise','knee',n(3),8,12,'reps',null,60)];
  if (d===3) {
    const J = w<=4?['Squat jump, land softly and hold','sqjump']:w<=8?['Jump onto a low box, step down','boxjump']:['Fast dip and jump for height','cmj'];
    return [E('warmj','Warm-up, 5 minutes','warmj',1,0,0,'tick',null,0,'Brisk movement, leg swings, easy squats.'),
      E('pogo','Pogo hops, small and springy','pogo',chk?1:n(2),15,15,'reps',null,45),
      ...(first||chk ? [E('jump','Jump height test','jumptest',3,0,0,'cm',null,75,'Highest wall touch minus standing reach. Three tries.',true)] : []),
      ...(w===12 ? [] : [E('jumps',J[0],J[1],chk?2:n(4),4,4,'reps',null,75)]),
      E('split','Bulgarian split squat','split',n(3),8,8,'reps',8,60,first?'First set is a test: best clean reps per leg. The weight you use is your test weight.':chk?'First set is a test: best clean reps at your week 1 weight. Then 8 each leg.':'Reps each leg.',first||chk),
      E('rdl','Single-leg Romanian deadlift','rdl',n(2),8,8,'reps',14,45,'Reps each leg.'),
      E('calf','Single-leg calf raise, slow','calf',n(2),12,12,'reps',null,30,'Reps each leg.')];
  }
  if (d===4) { const s2=Math.max(1,step-1), F=step===1?{n:'Pike push-up, hands raised on a step',g:'pike0'}:LADDER[s2]; return [warm,
      E('hold','Wall handstand, chest facing the wall','hold',n(4),10,20,'sec',null,45,'Same version as Monday.'),
      E('ladderF',F.n,F.g,n(3),s2===4?2:8,s2===4?3:12,'reps',null,90,step>1?'One step easier than Monday.':'Hands on a sturdy step, 30 to 40 cm high. Easier than Monday, so you get more good reps.'),
      Object.assign(E('pull','Pull-up','pull',n(4),8,8,'reps',null,90,'Well short of failure. Alternate with dips, one set of each.'),{pair:true}),
      E('dip','Dip','dip',n(3),8,12,'reps',null,90,'One set after each pull-up set.'),
      lat('latF',n(3),15,6), fly('flyF',n(3),15,6),
      E('hollow','Hollow body hold','hollow',n(2),20,40,'sec',null,0,first||chk?'First set is a test: hold until your lower back lifts. Then straight into the side plank.':'Go straight into the side plank.',first||chk),
      E('side','Side plank','side',n(2),20,40,'sec',null,30,'Seconds each side.')]; }
  if (d===5) return [practice,
      Object.assign(E('easy','Easy cardio, 20 minutes','cardio',1,0,0,'tick',null,0,'A pace where you can talk in full sentences.'),{work:1200}),
      ...(w===2||chk ? [E('toes','Toe reach test','toes',1,0,0,'cm',null,0,'Fingertips to floor with straight knees, 0 when you touch. Do it after your stretches every time.',true)] : []),
      ...(first||chk ? [E('reach','Overhead reach test','reach',1,0,0,'cm',null,0,'Back flat on a wall. Gap from thumbs to wall, 0 when they touch.',true),
        E('photo','Shoulder photo','photo',1,0,0,'tick',null,0,'Same light, same pose. Keep it on your phone.',true)] : [])];
  return [];
}

// Stretches after training, on top of the session time. Fixed times, and skipping one never makes a session incomplete.
// Each entry: id, name, guide, sets, seconds or reps, unit, both sides
const KN=['kneel','Kneeling shoulder stretch','kneel'], TS=['tspine','Upper back extension','tspine'], HF=['hipf','Half-kneeling hip stretch','hipf'], HM=['hams','Lying hamstring stretch','hams'], CF=['calfs','Wall calf stretch','calfs'];
const UPPER = {mins:7, list:[[...KN,2,60,'sec'],['door','Doorway chest stretch','door',2,45,'sec'],[...TS,1,8,'reps'],['wristf','Wrist stretch, fingers forward','wristf',1,45,'sec'],['wristb','Wrist stretch, fingers back','wristb',1,45,'sec']]};
const LOWER = {mins:8, list:[[...HF,2,45,'sec',1],[...HM,1,60,'sec',1],[...CF,1,45,'sec',1],['ankle','Knee-to-wall ankle rock','ankle',1,10,'reps',1]]};
const STRETCH = {0:UPPER, 1:LOWER, 2:UPPER, 3:LOWER, 4:UPPER, 5:{mins:13, list:[[...KN,2,60,'sec'],[...TS,2,8,'reps'],['hang','Relaxed bar hang','hang',2,30,'sec'],[...HF,1,60,'sec',1],[...HM,1,60,'sec',1],[...CF,1,45,'sec',1],['deep','Deep squat hold','deep',1,60,'sec']]}};
const stretches = (w,d) => w===1&&d<5||!STRETCH[d] ? [] : STRETCH[d].list.map(([id,name,g,sets,lo,unit,both]) => ({id,name,g,sets,lo,hi:lo,unit,kg:null,rest:15,tip:both?(unit==='sec'?'Seconds each side. The timer does both sides.':'Reps each side.'):'',optional:true,stretch:true,both:!!both,fix:true}));

// Optional easy walk on top of the session time. optional: skipping it never makes a session incomplete.
function sessionPlan(w, d, step, stage, swaps) {
  const main = mainPlan(w, d, step, stage, swaps);
  const block = stretches(w, d);
  if (d > 4) return [...main.filter(x => !x.test), ...block, ...main.filter(x => x.test)]; // Monday to Friday, Saturday has its own easy cardio
  const test = main.some(x => x.id === 'run12');
  return [{id:'walk', name:'Easy walk, 12 minutes', g:'walk', sets:1, lo:0, hi:0, unit:'tick', kg:null, rest:0, work:720, optional:true,
    tip: test ? 'Just an easy walk. This is not the 12-minute distance test, that comes after the warm-up.' : 'Chatty pace, then the normal warm-up. Short on time? Skip this first.'}, ...main, ...block];
}

// s: how to do it, m: common mistakes, f: how to film it and what to look for, p: drawings
const HS={h:[80,100],sh:[80,71],hd:[81,83],hip:[83,43],ft:[91,0],toe:[92,-7]}, W={wall:94};
const G = {
walk:{p:[['Walk',{h:[62,52],h2:[41,54],sh:[52,28],hd:[53,17],hip:[51,56],ft:[66,97],ft2:[34,97],toe:[74,99]}]],s:['Walk at a pace where you can chat in full sentences.','Swing your arms and stand tall.','Do your normal warm-up straight after.'],m:['Going too hard. Save your legs for the session.','Squeezing it in when you are late. Skip the walk, not the session.']},
warm:{s:['Wrists: on hands and knees, 10 circles each way, then rock gently over your hands.','Cat-cow: 10 slow rounds, arching then rounding your back.','Scapular push-ups: 10 in a plank. Arms stay straight, only your shoulder blades move together and apart.','Arm circles: 10 slow ones each way, as big as you can.','Downward dog: 20 seconds, push the floor away and chest towards your knees.'],m:['Rushing the wrists. They take most of your weight today.'],q:'handstand wrist shoulder warm up'},
hold:{p:[['Walk up',{h:[52,100],sh:[47,72],hd:[42,82],hip:[60,48],ft:[92,64],toe:[93,56],kb:1},W],['Hold',HS,W]],s:['Start in a push-up position with your feet against the wall.','Walk your feet up and your hands in until your hands are about a hand length from the wall.','Push the floor away so your shoulders come up to your ears. Arms locked.','Squeeze your glutes, ribs in, only your toes on the wall. Look at the floor between your hands.','To get out, walk your hands forward and your feet down. Do this before you are tired.'],m:['Banana back: ribs flare and the lower back arches.','Bent elbows or shoulders sinking.','Hands too far from the wall, so you lean instead of stack.'],f:'From the side, phone at hip height, whole body in frame. Pause mid hold: wrists, shoulders and hips should make one straight line.',q:'chest to wall handstand hold tutorial'},
pike1:{p:[['Top',{h:[24,100],sh:[42,81],hd:[36,90],hip:[60,60],ft:[77,100]}],['Bottom',{h:[24,100],sh:[26,84],hd:[15,93],hip:[50,68],ft:[77,100],eb:-1}]],s:['Hands shoulder width, feet on the floor, hips as high as you can get them.','Bend your elbows and lower your head to a spot in front of your hands.','Head and hands form a triangle at the bottom.','Push back up and away until your arms are locked and your head is between them.'],m:['Head lands between your hands, so it turns into a normal push-up.','Elbows flare straight out. Keep them at about 45 degrees.','Hips drop as you get tired. That is the end of the set.'],f:'From the side at floor height. At the bottom, check that your head is in front of your fingertips and your hips are still the highest point.',q:'pike push up proper form'},
pike0:{p:[['Top',{h:[24,82],sh:[43,63],hd:[36,71],hip:[63,48],ft:[82,100],toe:[90,101]},{box:[6,83,26]}],['Bottom',{h:[24,82],sh:[29,67],hd:[17,75],hip:[54,55],ft:[82,100],toe:[90,101],eb:-1},{box:[2,83,30]}]],s:['Hands shoulder width on a sturdy step, 30 to 40 cm high, against a wall so it cannot slide.','Walk your feet in and push your hips as high as you can.','Lower your head to a spot in front of your hands, slowly.','Push back up until your arms are locked.'],m:['A step that slides or tips.','Hips dropping, so it turns into a normal incline push-up.'],f:'From the side. Hips stay the highest point, and your head goes in front of your hands.',q:'incline pike push up hands elevated'},
pike2:{p:[['Top',{h:[28,100],sh:[40,76],hd:[34,85],hip:[54,52],ft:[84,78]},{box:[78,82,28]}],['Bottom',{h:[28,100],sh:[29,83],hd:[18,92],hip:[46,62],ft:[84,78],eb:-1},{box:[78,82,28]}]],s:['Feet on a step or chair at knee height, hands on the floor, hips high over your shoulders.','Lower your head to a spot in front of your hands.','Push the floor away until your arms are locked.'],m:['Walking your hands too far out, which flattens your body.','Head landing between your hands.'],f:'From the side. Your upper body should be close to vertical at the top.',q:'elevated pike push up form'},
pike3:{p:[['Top',{h:[30,100],sh:[38,72],hd:[33,83],hip:[48,46],ft:[88,59]},{box:[80,63,28]}],['Bottom',{h:[30,100],sh:[30,82],hd:[19,91],hip:[46,57],ft:[88,59],eb:-1},{box:[80,63,28]}]],s:['Feet on something solid at hip height. Walk your hands in until your hips are above your shoulders.','Lower slowly, head in front of your hands.','Press up to locked arms and shrug at the top.'],m:['A wobbly box. Put it against a wall.','Hips sliding back behind your shoulders.'],f:'From the side. Draw a line from wrist to hip at the top: it should be nearly vertical.',q:'box pike push up hips over shoulders'},
neg:{p:[['Start',HS,{wall:94,pad:[62,95,17]}],['5 seconds later',{h:[80,100],sh:[80,79],hd:[70,88],hip:[83,51],ft:[90,8],toe:[92,2],eb:-1},{wall:94,pad:[62,95,17]}]],s:['Get into your wall handstand with a pad on the floor in front of your fingertips.','Count five seconds down as your head travels to the pad.','Touch lightly, then walk or step your feet down. Do not press back up.'],m:['Dropping the last few centimetres. If you cannot control it, use a higher pad.','Head coming down between your hands.'],f:'From the side. Count the seconds on the clip and look for a sudden drop at the end.',q:'wall handstand push up negative'},
hspu:{p:[['Top',HS,{wall:94,pad:[62,90,17]}],['Bottom',{h:[80,100],sh:[80,75],hd:[70,83],hip:[83,47],ft:[90,4],toe:[92,-2],eb:-1},{wall:94,pad:[62,90,17]}]],s:['Stack pads so you can press out of the bottom for clean reps.','Lower with control until your head touches lightly.','Press up to locked elbows without kicking.','Take one pad away when the reps are clean.'],m:['Kicking off the wall with your feet.','Back arching as you press.'],f:'From the side. A strict rep has no knee bend and no hip kick.',q:'strict wall handstand push up progression'},
press:{p:[['Start',{h:[60,27],sh:[50,28],hd:[50,17],hip:[50,56],ft:[50,100],eb:1,db:1}],['Top',{h:[50,-1],sh:[50,28],hd:[50,17],hip:[50,56],ft:[50,100],db:1}]],s:['Stand with feet hip width, dumbbells at shoulder height, elbows slightly in front of you.','Squeeze glutes and abs so your ribs stay down.','Press up until your arms are straight, biceps beside your ears.','Lower under control to your shoulders.'],m:['Leaning back to turn it into a chest press.','Stopping halfway down.'],f:'From the side. Your lower back should look the same at the top as at the start.',q:'standing dumbbell overhead press form'},
lat:{p:[['Start',{front:1,l:[40,58],r:[70,58],db:1}],['Top',{front:1,l:[17,33],r:[93,33],db:1}]],s:['Dumbbells at your sides, slight bend in the elbows, tiny lean forward.','Raise out to the sides and slightly in front, leading with your elbows.','Stop at shoulder height, then lower for 2 seconds.'],m:['Swinging. Go lighter if your body rocks.','Shrugging your shoulders up to your ears.'],f:'From the front. Both hands should reach the same height, no higher than your shoulders.',q:'lateral raise proper form'},
fly:{p:[['Start',{front:1,bent:1,l:[49,84],r:[61,84],db:1}],['Top',{front:1,bent:1,l:[17,55],r:[93,55],db:1}]],cap:'Seen from the front, chest facing the floor.',s:['Push your hips back until your chest nearly faces the floor. Soft knees, flat back.','Let the dumbbells hang under your shoulders.','Open your arms wide with a slight elbow bend, up to shoulder level.','Lower slowly.'],m:['Standing up as you get tired.','Turning it into a row by bending your elbows.'],f:'From the side. Your back should stay at the same angle for the whole set.',q:'bent over rear delt fly form'},
pull:{p:[['Hang',{h:[55,4],sh:[55,33],hd:[53,22],hip:[54,61],ft:[44,98]},{bar:4,air:1}],['Top',{h:[57,4],sh:[49,13],hd:[48,1],hip:[51,41],ft:[42,79],eb:1},{bar:4,air:1}]],s:['Hang with straight arms, hands just wider than your shoulders.','Pull your shoulder blades down first, then drive your elbows to your ribs.','Chin over the bar.','Lower all the way to straight arms.'],m:['Half reps at the bottom.','Kicking or swinging to finish.','Reaching with your chin instead of pulling higher.'],f:'From the side or behind, bar in frame. Check for straight arms at the bottom of every rep.',q:'strict pull up form'},
wpull:{s:['Put the weight in a backpack and pull the straps tight so it sits high.','Same as a strict pull-up: dead hang, chin over the bar, slow down.','Step off a box to finish instead of dropping.'],m:['Adding weight before all sets reach 6 clean reps.','Cutting the bottom of the rep short.'],f:'From the side. The last rep should look like the first, only slower.',q:'weighted pull up backpack form',like:'pull'},
row:{p:[['Start',{h:[48,90],sh:[46,62],hd:[36,57],hip:[72,60],ft:[74,100],h2:[34,84],db:1},{box:[8,86,36]}],['Top',{h:[57,64],sh:[46,61],hd:[36,56],hip:[72,60],ft:[74,100],h2:[34,84],eb:1,db:1},{box:[8,86,36]}]],s:['One hand on a bench or chair, back flat, dumbbell hanging under your shoulder.','Pull your elbow back towards your hip.','Pause, then lower until your arm is straight.'],m:['Twisting your body to heave the weight up.','Pulling to your shoulder instead of your hip.'],f:'From the side. Shoulders should stay level with the floor.',q:'one arm dumbbell row form'},
knee:{p:[['Hang',{h:[55,4],sh:[55,33],hd:[53,22],hip:[54,61],ft:[49,97]},{bar:4,air:1}],['Top',{h:[55,4],sh:[53,33],hd:[52,22],hip:[56,60],ft:[92,43],kb:1},{bar:4,air:1}]],s:['Hang with your shoulders pulled slightly down.','Raise your knees, or straight legs, to hip height or higher.','Curl your pelvis up at the top.','Lower slowly so you do not swing.'],m:['Swinging into the next rep.','Only lifting your thighs without curling your hips.'],f:'From the side. You should be almost still between reps.',q:'hanging knee raise leg raise form'},
pogo:{p:[['Ground',{h:[60,54],sh:[50,28],hd:[50,17],hip:[50,56],ft:[50,99],eb:1}],['Air',{h:[60,45],sh:[50,18],hd:[50,7],hip:[50,46],ft:[50,89],toe:[55,96],eb:1}]],s:['Stand tall with nearly straight legs.','Bounce from your ankles, as if on springs.','Short, quiet ground contacts.'],m:['Deep knee bends. That is a different jump.','Heels slamming down.'],f:'From the side at ankle height. Your heels should barely touch.',q:'pogo hops technique'},
sqjump:{p:[['Hold low',{h:[36,68],sh:[53,53],hd:[59,44],hip:[34,77],ft:[44,100],kb:-1}],['Jump',{h:[54,-8],sh:[50,20],hd:[51,9],hip:[50,48],ft:[50,91],toe:[54,99]}]],s:['Squat to about chair height and pause for a second.','Jump straight up as hard as you can.','Land softly on your whole foot, knees bent, and hold it still for 2 seconds.'],m:['Knees falling inwards when you land.','Loud landings.'],f:'From the front. Knees should stay over your toes on every landing.',q:'squat jump soft landing technique'},
boxjump:{p:[['Load',{h:[14,66],sh:[33,54],hd:[39,45],hip:[14,77],ft:[24,100],kb:-1},{box:[62,76,46]}],['Land',{h:[104,34],sh:[80,21],hd:[84,11],hip:[68,46],ft:[76,76],kb:-1},{box:[62,76,46]}]],s:['Pick a low, solid box you could step onto easily.','Swing your arms and jump up, landing with your whole foot on the box.','Stand up, then step down one foot at a time.'],m:['A box so high that you land in a deep crouch.','Jumping back down. That is hard on your Achilles.'],f:'From the side. Your hips should land well above your knees.',q:'low box jump step down technique'},
cmj:{s:['Stand tall with your arms up.','Dip quickly to a quarter squat while your arms swing back, then jump straight away.','Reach as high as you can.','Land softly and reset before the next one.'],m:['Pausing at the bottom.','Going too deep. Fast beats deep here.'],f:'From the side. The dip and the jump should be one movement.',q:'countermovement jump technique',like:'sqjump'},
split:{p:[['Top',{h:[53,59],sh:[51,30],hd:[50,19],hip:[53,58],ft:[42,100],ft2:[91,80],toe:[34,100],kb:1,kb2:-1,db:1},{box:[84,84,26]}],['Bottom',{h:[50,80],sh:[47,51],hd:[45,40],hip:[57,79],ft:[40,100],ft2:[91,80],toe:[34,100],kb:1,kb2:-1,db:1},{box:[84,84,26]}]],s:['Back foot on a chair or bench, front foot a long step ahead.','Lower straight down until your front thigh is about level.','Push through your whole front foot to stand up.'],m:['Front foot too close, so your heel lifts.','Pushing off the back leg.'],f:'From the side. Front heel stays down for the whole set.',q:'bulgarian split squat form'},
rdl:{p:[['Start',{h:[48,57],sh:[50,28],hd:[49,17],hip:[52,56],ft:[52,100],toe:[44,100],db:1}],['Bottom',{h:[27,92],sh:[27,63],hd:[17,60],hip:[54,58],ft:[52,100],toe:[44,100],ft2:[97,52],kb:1,db:1}]],s:['Stand on one leg with a soft knee.','Push your hips back and let your other leg rise behind you.','Lower the weight close to your shin until you feel your hamstring stretch.','Stand up by driving your hip forward.'],m:['Rounding your back to reach lower.','Hips opening to the side.'],f:'From the side. Head, back and raised leg should move as one plank.',q:'single leg romanian deadlift form'},
calf:{p:[['Down',{h:[58,55],sh:[50,28],hd:[50,17],hip:[50,56],ft:[50,99],eb:1}],['Up',{h:[58,47],sh:[50,20],hd:[50,9],hip:[50,48],ft:[50,91],toe:[56,100],eb:1}]],s:['Stand on one foot, fingertips on a wall for balance.','Rise as high as you can over 2 seconds.','Pause, then take 3 seconds down.','Stand on the edge of a step for more range once this is easy.'],m:['Bouncing.','Rolling onto your little toe.'],f:'From behind. Your ankle should stay straight above your foot.',q:'single leg calf raise form'},
dip:{p:[['Top',{h:[50,58],sh:[50,29],hd:[52,18],hip:[47,57],ft:[32,90],kb:1},{rail:58,air:1}],['Bottom',{h:[50,58],sh:[58,47],hd:[63,37],hip:[46,72],ft:[26,98],eb:1,kb:1},{rail:58,air:1}]],s:['Start with straight arms and your shoulders pushed down.','Lean slightly forward and lower until your upper arms are about level.','Press back to locked elbows.'],m:['Going so deep that your shoulders roll forward.','Shoulders creeping up to your ears.'],f:'From the side. Shoulder should stop around elbow height.',q:'parallel bar dip form'},
kneel:{p:[['Set up',{h:[24,64],sh:[37,73],hd:[33,80],hip:[62,78],ft:[84,99],toe:[92,100],eb:-1,kb:1},{box:[2,79,22]}],['Sink',{h:[26,62],sh:[39,84],hd:[31,90],hip:[64,78],ft:[84,99],toe:[92,100],eb:-1,kb:1},{box:[2,79,22]}]],s:['Kneel in front of a bench or chair, elbows on it, hands up towards your shoulders.','Sit your hips back and let your chest sink towards the floor.','Keep your ribs in and breathe slowly.'],m:['Arching your lower back instead of opening your shoulders.'],f:'From the side. The bend should be at your shoulders, not your lower back.',q:'bench lat shoulder flexion stretch kneeling'},
tspine:{p:[['Start',{h:[20,77],sh:[36,84],hd:[26,79],hip:[62,94],ft:[92,99],eb:1,kb:-1},{roll:[40,94]}],['Extend',{h:[17,92],sh:[35,87],hd:[24,90],hip:[62,94],ft:[92,99],eb:1,kb:-1},{roll:[40,94]}]],s:['Lie with a foam roller across your upper back, or sit and use the top edge of a chair.','Hands behind your head to support your neck.','Lean back slowly over it, breathe out, then come up.'],m:['Bending from your lower back. Keep your hips down.','Pulling on your neck.'],f:'From the side. Only your upper back should move.',q:'thoracic extension foam roller'},
door:{p:[['Lean through',{raw:[[[55,29],[55,57]],[[55,29],[31,31],[28,12]],[[55,29],[79,31],[82,12]],[[55,57],[49,58],[46,79],[42,100]],[[55,57],[61,58],[64,79],[68,100]]],hd:[55,17]},{posts:[18,87]}]],s:['Stand in a doorway with your forearms on the frame, elbows just under shoulder height.','Step one foot through gently until your chest pulls.','Breathe slowly and let your shoulders drop.'],m:['Elbows above shoulder height if your shoulders feel pinched.','Arching your lower back to lean further.'],f:'From the side. Your body moves forward in one piece.',q:'doorway pec stretch'},
wristf:{p:[['Start',{h:[30,100],sh:[36,72],hd:[25,67],hip:[70,74],ft:[94,99],toe:[101,100],kb:1}],['Rock forward',{h:[30,100],sh:[23,73],hd:[12,68],hip:[59,74],ft:[90,99],toe:[97,100],kb:1}]],s:['On hands and knees, palms flat, fingers pointing forward.','Rock forward until your shoulders are past your fingers.','Hold there, arms straight.'],m:['Lifting the heel of your hand.','Pushing into sharp pain. Put less weight on your hands.'],q:'wrist extension stretch hands and knees'},
wristb:{p:[['Start',{h:[30,100],sh:[36,72],hd:[25,67],hip:[70,74],ft:[94,99],toe:[101,100],kb:1}],['Sit back',{h:[30,100],sh:[50,77],hd:[39,74],hip:[80,79],ft:[92,99],toe:[99,100],kb:1}]],s:['On hands and knees, palms flat, fingers pointing back to your knees.','Sit your hips back slowly until the underside of your forearms pulls.','Hold there, arms straight.'],m:['Lifting your palms.','Sitting back too fast.'],q:'wrist flexor stretch fingers backwards hands and knees'},
hipf:{p:[['Hold',{h:[72,68],sh:[50,45],hd:[51,34],hip:[50,73],ft:[80,99],ft2:[20,98],kb:-1,kb2:-1}]],s:['Kneel on one knee, other foot in front.','Squeeze the glute of your back leg and tuck your hips under.','Then ease forward until the front of your hip pulls. Change sides.'],m:['Arching your lower back. Tuck first, then move.'],f:'From the side. Ribs stay over your hips.',q:'half kneeling hip flexor stretch posterior pelvic tilt'},
hams:{p:[['Hold',{h:[56,78],sh:[34,95],hd:[22,94],hip:[64,96],ft:[75,54],toe:[67,50],ft2:[107,98]},{rope:[[56,78],[72,52]]}]],s:['Lie on your back with a towel round one foot.','Lift that leg with the knee almost straight.','Pull gently until the back of your thigh stretches. Change sides.'],m:['Bouncing or yanking on the towel.','Lifting your hips off the floor.'],f:'From the side. The other leg stays down.',q:'lying hamstring stretch with towel'},
calfs:{p:[['Hold',{h:[93,46],sh:[69,50],hd:[72,38],hip:[56,74],ft:[80,99],ft2:[22,97],kb:-1},{wall:94}]],s:['Hands on a wall, one foot well behind the other.','Keep your back leg straight and its heel down.','Lean in until your calf pulls. Change sides.'],m:['Back heel lifting.','Back foot turning out.'],f:'From the side. Check that your heel stays down.',q:'wall calf stretch straight leg'},
ankle:{p:[['Start',{h:[93,50],sh:[64,46],hd:[65,35],hip:[61,74],ft:[78,99],toe:[86,100],ft2:[36,98],kb:-1,kb2:-1},{wall:94}],['Knee to wall',{h:[93,50],sh:[78,47],hd:[79,36],hip:[75,75],ft:[78,99],toe:[86,100],ft2:[46,98],kb:-1,kb2:-1},{wall:94}]],s:['Kneel facing a wall with one foot flat in front of you.','Push your front knee over your toes towards the wall.','Come back and repeat, then change sides.'],m:['Heel lifting. Move your foot closer to the wall.','Knee falling inwards.'],f:'From the side. Your heel stays on the floor.',q:'knee to wall ankle mobilization'},
deep:{p:[['Hold',{h:[76,58],sh:[51,56],hd:[55,45],hip:[36,82],ft:[47,100],kb:-1},{posts:[76]}]],s:['Hold a door frame and sit down as low as you can.','Keep your heels down and your chest tall.','Breathe, and let your hips sink.'],m:['Heels lifting. Hold on and lean back a little.','Rounding forward.'],f:'From the side. Heels down, chest up.',q:'deep squat hold supported'},
toes:{p:[['Reach',{h:[62,97],sh:[65,71],hd:[72,80],hip:[45,54],ft:[50,99],kb:1}]],s:['Stand with your feet together and your knees straight.','Fold forward slowly and reach for the floor for 2 seconds.','Measure from your fingertips to the floor. Write 0 if you touch it.'],m:['Bending your knees.','Bouncing to get lower.'],f:'From the side. Your knees stay straight.',q:'standing toe touch test'},
hang:{p:[['Hang',{h:[55,4],sh:[55,33],hd:[52,24],hip:[55,61],ft:[46,98]},{bar:4,air:1}]],s:['Hang with straight arms and let your shoulders rise to your ears.','Relax and breathe.','Keep your toes on a box if your grip or shoulders complain.'],m:['Holding through pinching pain. Stop if you feel it.'],q:'passive bar hang shoulder mobility'},
hsA:{p:[['Both hands',HS,W],['Shift',{h:[80,100],h2:[72,92],sh:[79,71],hd:[81,83],hip:[83,43],ft:[91,0],toe:[92,-7]},W]],s:['Get into your chest-to-wall handstand.','Slowly move your weight onto one hand until the other feels light.','Come back to the middle, then go the other way.'],m:['Bending the arm you lean on.','Hips swinging instead of shoulders moving.'],f:'From behind. Your hips should stay over your hands.',q:'handstand weight shifts chest to wall'},
hsB:{p:[['One foot',{...HS,ft2:[78,1]},W],['Both feet',{h:[80,100],sh:[80,71],hd:[81,83],hip:[81,43],ft:[80,-1],toe:[80,-8]},W]],s:['From your chest-to-wall handstand, bring one foot off so it is above your hips.','Let the other foot follow.','Balance by pressing your fingertips into the floor.'],m:['Kicking off the wall. Peel off slowly.'],f:'From the side. Look for a straight line while both feet are off.',q:'chest to wall handstand toe pulls'},
hsC:{p:[['Heels on',{h:[68,100],sh:[71,71],hd:[68,83],hip:[78,44],ft:[90,2],toe:[88,-6]},W],['Heels off',{h:[68,100],sh:[69,71],hd:[67,83],hip:[70,43],ft:[72,-1],toe:[71,-8]},W]],s:['Hands about a forearm from the wall. Kick up gently until your heels touch.','Pull your heels off by pressing with your fingertips and tightening your body.','Try to stay off for a few seconds.'],m:['Kicking up too hard.','Looking at the wall instead of the floor.'],f:'From the side. Your back should be straight, not curved to reach the wall.',q:'back to wall handstand heel pulls'},
hsD:{p:[['Lunge in',{h:[38,100],sh:[50,75],hd:[45,86],hip:[68,54],ft:[72,97],ft2:[108,36],eb:1}],['Balance',{h:[50,100],sh:[50,71],hd:[51,83],hip:[50,43],ft:[50,-1],toe:[50,-8]}]],s:['Practise the exit first: when you tip over, turn sideways and step one foot down.','Kick up softly on grass until your hips are over your hands.','Tipping towards your back: press your fingertips down. Tipping back to your feet: press the heels of your hands.'],m:['Practising when tired.','Kicking without your shoulders over your hands.'],f:'From the side. Check that your shoulders do not drift forward as you kick.',q:'freestanding handstand kick up and bail'},
goblet:{p:[['Top',{h:[60,40],sh:[50,28],hd:[50,17],hip:[50,56],ft:[50,100],eb:1,db:1}],['Bottom',{h:[63,61],sh:[49,53],hd:[53,42],hip:[35,78],ft:[46,100],eb:1,kb:-1,db:1}]],s:['Hold one dumbbell upright against your chest, feet a bit wider than your hips.','Sit down between your knees, chest tall, as deep as you can with a flat back.','Push through your whole foot to stand up.'],m:['Heels lifting. Put a thin book under them if your ankles are stiff.','Knees falling inwards.'],f:'From the side for depth and a flat back, then from the front for your knees.',q:'goblet squat form'},
walkout:{p:[['Bridge',{h:[55,99],sh:[28,94],hd:[17,95],hip:[52,79],ft:[74,99],kb:-1}],['Walk out',{h:[55,99],sh:[28,94],hd:[17,95],hip:[55,87],ft:[98,97],toe:[100,89]}]],s:['Lie on your back, knees bent, and lift your hips into a bridge.','Walk your heels away in small steps until your legs are nearly straight.','Walk them back in. Hips stay up the whole time.'],m:['Hips dropping as your legs straighten. Walk out less far until you can hold it.','Steps that are too big.'],f:'From the side at floor height. Your hips should never touch down.',q:'hamstring walkout exercise form'},
hollow:{p:[['Easier, knees bent',{h:[64,82],sh:[40,90],hd:[32,83],hip:[66,98],ft:[90,83],toe:[98,82],kb:-1}],['Full hold',{h:[12,80],sh:[40,91],hd:[31,85],hip:[66,98],ft:[107,85],toe:[114,81]}]],s:['Lie on your back and press your lower back into the floor.','Lift your shoulders and legs a little, arms by your ears.','Make a shallow banana shape the right way round and breathe.','If your lower back lifts, bend your knees or bring your arms down.'],m:['Lower back arching off the floor. The set ends there.','Holding your breath.'],f:'From the side at floor height. There should be no gap under your lower back.',q:'hollow body hold progression'},
side:{p:[['Hold',{h:[46,99],sh:[33,78],hd:[25,69],hip:[60,87],ft:[102,97],toe:[104,90],eb:1,h2:[56,80]}]],s:['Lie on your side, elbow under your shoulder, feet stacked.','Lift your hips until your body is one straight line.','Hold, then change sides. Drop your knees to the floor to make it easier.'],m:['Hips sagging or rolling backwards.','Shoulder sinking towards your ear.'],f:'From the front. Draw a line from your ankles to your head: hips should be on it.',q:'side plank proper form'},
cardio:{s:['Pick a bike, rower, brisk uphill walk, stairs or jump rope. No flat running needed.','Easy: you can talk in full sentences.','Hard: you can only get out 2 or 3 words, and you could just about repeat it.','Use the rope only once you can skip 2 minutes without tripping.'],m:['Going all out on the first interval and fading.','Making the easy parts too hard.'],q:'2 minute intervals vo2max how hard'},
run12:{s:['Choose the route or machine you will use at every check-in.','Warm up for 5 minutes.','Cover as much distance as you can in 12 minutes at an even pace.','Write down the distance in kilometres.'],m:['Sprinting the first 2 minutes.','Changing the machine or resistance between tests.'],q:'12 minute cooper test pacing'},
warmj:{s:['2 minutes brisk walk, skipping or cycling.','10 leg swings forward and back, then 10 side to side, each leg.','10 easy squats, then 5 small jumps.'],m:['Jumping cold. Your Achilles needs this.'],q:'plyometrics warm up leg swings'},
jumptest:{p:[['Reach',{h:[86,3],sh:[78,31],hd:[76,20],hip:[78,57],ft:[78,100]},{wall:94}],['Touch',{h:[88,-9],sh:[79,18],hd:[77,7],hip:[78,45],ft:[74,88],toe:[78,96]},{wall:94}]],s:['Stand side-on to a wall, heels down, and mark how high you can reach.','Dip fast, jump and touch the wall at the top. Chalk or a wet finger helps.','Jump height is the gap between the two marks in centimetres.'],m:['Measuring your standing reach with a lazy shoulder. Stretch fully.'],f:'From the side, slow motion, so you can see where your hand touched.',q:'vertical jump test wall'},
reach:{p:[['Thumbs to the wall',{h:[86,1],sh:[84,29],hd:[82,18],hip:[84,57],ft:[72,99],toe:[62,100]},{wall:92}]],s:['Back, hips and head flat on a wall, feet a step out.','Straight arms, raise them overhead with thumbs towards the wall.','Stop when your lower back starts to lift. Measure the gap from thumbs to wall.'],m:['Arching your back to cheat the last bit.'],f:'From the side. No daylight behind your lower back.',q:'shoulder flexion wall test'},
photo:{s:['Same spot, same light, same time of day.','One from the front and one from the side, arms relaxed.','Keep them in an album on your phone so you can compare at weeks 8 and 12.'],m:['Comparing a pumped photo with a cold one.']},
arnold:{s:['Start with dumbbells at your chin, palms facing you.','Turn your palms forward as you press up.','Reverse the turn on the way down.'],m:['Doing the whole turn at the bottom. Spread it over the press.'],f:'From the front. Both sides should turn at the same speed.',q:'arnold press form',like:'press'},
onearm:{s:['One dumbbell at your shoulder, other hand on your hip.','Brace so you do not lean, and press up.','Do all reps, then change sides.'],m:['Leaning away from the weight.'],f:'From the front. Your shoulders should stay level.',q:'one arm standing dumbbell press form',like:'press'},
invrow:{s:['Lie under a low bar, body straight, heels on the floor.','Pull your chest to the bar.','Lower to straight arms.'],m:['Hips sagging.'],f:'From the side. Shoulders, hips and heels in one line.',q:'inverted row form'},
archer:{s:['Set up like an inverted row with a wide grip.','Pull towards one hand while the other arm stays nearly straight.','Change sides each rep.'],m:['Twisting your hips.'],f:'From above or the front. The straight arm should not pull much.',q:'archer row form'},
chin:{s:['Palms facing you, hands shoulder width.','Pull until your chin is over the bar.','Lower to straight arms.'],m:['Cutting the bottom short.'],f:'From the side. Arms fully straight at the bottom.',q:'chin up form',like:'pull'},
slowpull:{s:['Step or jump up so your chin is over the bar.','Lower for a slow count of five to straight arms.','Step back up for the next rep.'],m:['Dropping the last third.'],f:'From the side. Count the seconds on the clip.',q:'negative pull up 5 seconds form',like:'pull'},
ringpu:{s:['Rings just above the floor, body straight.','Lower with your elbows close.','Press up and turn your thumbs slightly out.'],m:['Letting the rings drift wide.'],f:'From the front. Rings stay close to your body.',q:'ring push up form'},
diamond:{s:['Hands together under your chest.','Lower with your elbows close to your sides.','Press up to locked arms.'],m:['Hips sagging or elbows flaring wide.'],f:'From the side. Body stays straight like a plank.',q:'diamond push up form'},
decline:{s:['Feet on a bench, hands on the floor.','Lower your chest between your hands.','Press up in one straight line.'],m:['Lower back sagging.'],f:'From the side. No dip at your hips.',q:'decline push up form'},
stepup:{s:['Whole foot on a knee-high box.','Stand up using only the top leg.','Lower for 3 seconds.'],m:['Pushing off the floor foot.'],f:'From the side. The back foot should leave the floor without a hop.',q:'dumbbell step up form'},
pistol:{s:['Hold a post or doorframe.','Sit back on one leg, the other leg in front.','Use your hands only as much as you need.'],m:['Knee falling inwards.','Heel lifting.'],f:'From the front. Knee stays over your toes.',q:'assisted pistol squat form'}
};

// Draws the stick figures used in the guides.
// Two-bone joint: keeps limb lengths true, b chooses which way it bends.
function joint(a,c,l1,l2,b,auto){const dx=c[0]-a[0],dy=c[1]-a[1],D=Math.hypot(dx,dy)||1;if(auto&&D>.86*(l1+l2))return[a[0]+dx/2,a[1]+dy/2];const d=Math.min(D,l1+l2-.01),x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x))*(b||1);if(D>=l1+l2)return[a[0]+dx*l1/(l1+l2),a[1]+dy*l1/(l1+l2)];return[a[0]+dx*x/D-dy*h/D,a[1]+dy*x/D+dx*h/D];}
function figure(p,o={}){
  const L=(...q)=>'M'+q.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join('L');
  let back='',s='',w='';
  const db=q=>`<rect class="kg" x="${q[0]-6}" y="${q[1]-3}" width="12" height="6" rx="2"/>`;
  if(o.wall)back+=`<rect class="prop" x="${o.wall}" y="-14" width="${116-o.wall}" height="116"/>`;
  if(o.box)back+=`<rect class="prop" x="${o.box[0]}" y="${o.box[1]}" width="${o.box[2]}" height="${102-o.box[1]}"/>`;
  if(o.pad)back+=`<rect class="pad" x="${o.pad[0]}" y="${o.pad[1]}" width="${o.pad[2]}" height="${102-o.pad[1]}" rx="1"/>`;
  if(o.posts)back+=o.posts.map(x=>`<rect class="prop" x="${x}" y="-6" width="5" height="108"/>`).join('');
  if(o.rope)w+=`<path class="rail" d="${L(...o.rope)}"/>`;
  if(o.roll)back+=`<circle class="pad" cx="${o.roll[0]}" cy="${o.roll[1]}" r="6"/>`;
  if(o.bar!=null)w+=`<circle class="barr" cx="56" cy="${o.bar}" r="4"/>`;
  if(o.rail)back+=`<path class="rail" d="M14 ${o.rail+3}H96"/>`;
  if(!o.air)back+='<path class="floor" d="M0 102.5H116"/>';
  if(p.raw)return svg(back+p.raw.map((l,i)=>`<path class="bone${i?'':' torso'}" d="${L(...l)}"/>`).join('')+`<circle class="head" cx="${p.hd[0]}" cy="${p.hd[1]}" r="7"/>`);
  if(p.front){
    const sy=p.bent?52:29,hy=p.bent?60:57;
    for(const [k,x,f] of[['l',46,42],['r',64,68]]){const sh=[x,sy],e=joint(sh,p[k],15,15,k==='l'?1:-1),hp=[55+(x<55?-5:5),hy];s+=`<path class="bone" d="${L([55,sy],sh,e,p[k])}"/><path class="bone" d="${L([55,hy],hp,[(hp[0]+f)/2+(p.bent?(x<55?-2:2):0),(hy+100)/2],[f,100])}"/>`;if(p.db)w+=db(p[k]);}
    s+=`<path class="bone torso" d="${L([55,sy],[55,hy])}"/>`;
    return svg(back+s+`<circle class="head" cx="55" cy="${p.bent?48:17}" r="7"/>`+w);
  }
  const e=joint(p.sh,p.h,15,14,p.eb||1,!p.eb),k=joint(p.hip,p.ft,22,22,p.kb||-1,!p.kb),toe=p.toe||[p.ft[0]+8,p.ft[1]+1];
  if(p.h2)back+=`<path class="bone far" d="${L(p.sh,joint(p.sh,p.h2,15,14,1,1),p.h2)}"/>`;
  if(p.ft2)back+=`<path class="bone far" d="${L(p.hip,joint(p.hip,p.ft2,22,22,p.kb2||1,!p.kb2),p.ft2)}"/>`;
  s=`<path class="bone" d="${L(p.hip,k,p.ft,toe)}"/><path class="bone torso" d="${L(p.sh,p.hip)}"/><circle class="head" cx="${p.hd[0]}" cy="${p.hd[1]}" r="7"/><path class="bone arm" d="${L(p.sh,e,p.h)}"/>`;
  return svg(back+s+w+(p.db?db(p.h):''));
  function svg(x){return `<svg viewBox="0 -14 116 118" aria-hidden="true">${x}</svg>`}
}

// Suggests the next goal for each exercise from the saved log. Pure functions: nothing here is stored,
// so the log stays as it is and a corrected result changes the next goal straight away.
// hi: reps to reach on every set before it gets harder. top: reps to stop at once the dumbbells are at their limit.
// add: seconds to add to a hold, up to max.
// pain: goal is frozen while a sharp pain is noted.
// The only weights the adjustable dumbbells can be set to. The gaps are uneven, so weights move from one setting to the next.
const WEIGHTS = [2.5, 3.5, 4.5, 5.5, 6.5, 8, 9, 10, 11.5, 13.5, 16, 18, 20.5, 22.5, 24], DB_MAX = WEIGHTS[WEIGHTS.length - 1];
const AUTO = {
  press:{pain:1}, lat:{}, fly:{}, latF:{}, flyF:{}, squat:{top:20}, row:{}, split:{hi:10}, rdl:{hi:10}, wpull:{},
  ladder:{ladder:1,pain:1}, ladderF:{pain:1}, walkout:{}, dip:{pain:1}, knee:{}, calf:{hi:15}, pull:{friday:1},
  hold:{add:2,max:60,pain:1}, hollow:{add:5,max:60}, side:{add:5,max:60}
};
// Bodyweight exercises have no weight to add, so the next step is a harder version, back at the bottom of the range.
const HARDER = {
  'Inverted row':'raise your feet higher','Archer row':'get your body closer to level','Chin-up':'lower for 3 seconds','Slow 5-second lowering':'lower for 7 seconds',
  'Hanging knee or leg raise':'straighten your legs a little more','Hamstring walkout':'walk out further','Single-leg calf raise, slow':'hold a dumbbell',
  'Pike push-up, hands raised on a step':'use a lower step'
};
// Nearest setting (the heavier one if it is a tie), the next one up, and the heaviest one that is not above v
const nearest = v => v > 0 ? WEIGHTS.reduce((a, w) => Math.abs(w - v) <= Math.abs(a - v) ? w : a) : 0;
const heavier = v => WEIGHTS.find(w => w > v) ?? DB_MAX;
const atMost = v => v > 0 ? WEIGHTS.filter(w => w <= v).pop() ?? WEIGHTS[0] : 0;
// Reps to expect at another weight, from the usual one-rep-max formula
const repsAt = (reps, from, to) => Math.floor((from * (1 + reps / 30) / to - 1) * 30);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
// "3 x 8 to 12 reps", "3 x 12 reps at 8 kg" or "12, 11, 10 reps" as one number per set
function readTarget(t) {
  const m = /^(\d+) x (\d+)/.exec(t || '');
  if (m) return Array(+m[1]).fill(+m[2]);
  return /^\d+(, \d+)+/.test(t || '') ? /^[\d, ]+/.exec(t)[0].split(',').map(Number) : null;
}
// Lighter by about 10%, always at least one setting down
const lighter = kg => {const w = nearest(kg * .9); return w < kg ? w : atMost(kg - .01)};

// x: the exercise from the plan. H: earlier sessions of it, newest first: {sets:[{v,kg}], aim:[per set], test, hard}.
// c: {gap: days since the last one, pain, max: latest pull-up test, newMax: tested since the last Friday}
function autoGoal(x, H, c) {
  const A = AUTO[x.id], lo = x.lo;
  if (!A || (!H.length && !(A.friday && c.max))) return null;
  const out = (goal, why, kg, up, sets) => {const n = sets || x.sets, low = Math.min(...goal); return {goal: Array.from({length:n}, (_, i) => goal[i] ?? low), sets:n, why, kg: kg ?? x.kg, up: !!up}};
  const main = h => h.sets.slice(0, h.aim?.length || x.sets), vals = h => main(h).map(s => s.v);
  const aimAt = (h, i) => h.aim?.[i] ?? lo, hit = h => vals(h).length >= (h.aim?.length || x.sets) && vals(h).every((v, i) => v >= aimAt(h, i));
  const short = h => !h.test && vals(h)[0] < Math.min(lo, aimAt(h, 0)); // later sets fade normally, so the first one decides
  const L = H[0], M = H[1], r = L ? vals(L) : [], wt = x.kg != null;
  const k = L ? main(L).map(s => +s.kg || 0) : [], topKg = Math.max(0, ...k), mixed = k.some(v => v !== k[0]);
  const less = why => wt ? out(r.map(v => Math.max(lo, Math.min(v, x.hi))), why, lighter(topKg)) : out([Math.max(1, Math.floor(mean(r) * .9))], why);
  const again = L && hit(L) ? r : (L?.aim || [lo]), twice = L && M && !hit(L) && !hit(M) && !L.test && !M.test;
  const evenly = () => out([Math.max(1, Math.floor(mean(r)))], 'You missed this goal twice, so a small step back. Then build again.', wt ? atMost(topKg) : null);

  if (L) {
    if (c.pain && A.pain) return out(r, 'Frozen while you have sharp pain. Skip it if it hurts.' + (A.ladder ? (x.name === LADDER[1].n ? ' Or do it with your hands raised on a step.' : ' Or go one ladder step easier.') : ''), wt ? atMost(Math.min(...k)) : null);
    if (c.gap > 21) return less('It has been over three weeks, so start about 10% easier.');
    if (L.hard && M?.hard) return less('Too hard twice in a row, so about 10% easier.');
    if (!mixed && c.gap >= 10) return out(r, 'It has been a while, so repeat your last numbers.', wt ? atMost(topKg) : null);
    if (!mixed && L.hard) return out(r, 'Same as last time, because you said it was too hard.', wt ? atMost(topKg) : null);
  }

  if (A.friday) {
    const base = c.max ? Math.round(c.max * .55) : lo, cap = c.max ? Math.floor(c.max * .7) : 12;
    if (!L || c.newMax) return out([Math.min(cap, Math.max(base, L ? Math.round(mean(r)) : 0))], 'Set from your best of ' + c.max + ' pull-ups.', null, !!L);
    if (twice) return evenly();
    if (!hit(L)) return out(again, 'Same goal again. Get every set before it goes up.');
    const g = out(r.map(v => Math.min(cap, v)), '').goal, low = Math.min(...g);
    if (low >= cap) return out(g, 'Keep these clean. Your next max test moves them up.');
    g[g.indexOf(low)]++;
    return out(g, 'You hit every set, so one more rep on one set.', null, true);
  }

  if (A.add) {
    const fewer = g => A.pain && g[0] > 30 ? Math.min(3, x.sets) : x.sets, stop = ' Stop when your form breaks.'; // long holds: 3 sets keep the session on time
    if (L.test) { const g = [Math.max(Math.min(lo, r[0]), Math.ceil(mean(r)))]; return out(g, 'Set from your test.' + stop, null, false, fewer(g)); }
    if (twice) return evenly();
    if (!hit(L)) return out(again, 'Same goal again. Get every set before it goes up.' + stop, null, false, fewer(again));
    const g = r.map(v => Math.min(A.max, v + A.add));
    return out(g, r.every(v => v >= A.max) ? 'You are at the top. Keep it clean.' : 'You hit every set, so ' + A.add + ' seconds longer.' + stop, null, true, fewer(g));
  }

  const lad = A.ladder && Object.values(LADDER).find(l => l.n === x.name), hi = Math.max(A.hi || 0, x.hi, lad ? lad.pr : 0), cap = v => Math.min(hi, v);
  if (!wt) {
    if (L.test) return out([cap(Math.max(1, Math.floor(mean(r))))], 'Set from your test, with a little in reserve.');
    if (twice) { const g = evenly(); if (lad && x.name !== LADDER[1].n) g.why += ' Still hard? Go back one ladder step.'; return g; }
    if (!hit(L)) return out(again.map(cap), 'Same goal again. Get every set before it goes up.');
    if (r.every(v => v >= hi)) {
      if (lad) return out([hi], 'Top of this step. Moving up also depends on your wall hold, see Plan.');
      const h = HARDER[x.name];
      return out(h ? [lo] : r.map(v => Math.min(hi + 8, v + 1)), h ? 'You got ' + hi + ' on every set. Now make it harder: ' + h + '.' : 'You reached the top. Keep adding one rep per set.', null, true);
    }
    return out(r.map(v => cap(v + 1)), 'You hit every set, so one more rep each.', null, true);
  }

  if (L.test && !mixed) return out([cap(Math.max(lo, Math.floor(mean(r))))], 'Set from your first test.', nearest(topKg));
  if (mixed) { // all sets count: a first set that was too heavy and the lighter ones after it meet in the middle
    const climbed = k[k.length - 1] === topKg && r[r.length - 1] >= lo, W = nearest(climbed ? topKg : mean(k));
    return out([lo], climbed ? 'You finished on this weight last time. Use it for every set.' : 'You went from ' + k[0] + ' to ' + Math.min(...L.sets.map(s => +s.kg || 0)) + ' kg last time, so start in between. Under ' + lo + ' on set 1? Use ' + lighter(W) + ' kg for the rest.', W);
  }
  const W = topKg;
  if (!WEIGHTS.includes(W) && W > 0 && !(hit(L) && r.every(v => v >= hi))) { // logged a weight the dumbbells do not have
    const to = short(L) ? atMost(W) : nearest(W); // never heavier when the first set was already short
    return out(r.map(v => cap(Math.max(lo, repsAt(v, W, to)))), 'Your dumbbells have no ' + W + ' kg setting, so this is the same effort at ' + to + ' kg.', to);
  }
  if (M && short(L) && short(M) && W >= Math.max(...main(M).map(s => +s.kg || 0))) return out([lo], 'First set too low twice in a row, so a little lighter. Then build again.', lighter(W));
  if (short(L)) return out(again, 'Same weight again. Aim to get the first set up to ' + again[0] + '.', W);
  if (twice) return evenly();
  if (!hit(L)) return out(again, 'Same weight and goal. Get every set before it goes up.', W);
  if (r.every(v => v >= hi)) {
    const end = A.top || 15;
    if (W >= DB_MAX) return out(r.map(v => Math.min(end, v + 1)), r.every(v => v >= end) ? 'Your dumbbells stop at ' + DB_MAX + ' kg, so lower for 3 seconds on every rep.' : 'Your dumbbells stop at ' + DB_MAX + ' kg, so add reps.', W, true);
    const up = heavier(W), big = W > 0 && (up - W) / W > .2; // a big jump restarts a little under the range, a small one keeps some of the reps
    return out([big ? lo - 2 : W > 0 && x.id !== 'wpull' ? Math.min(hi - 1, Math.max(lo, repsAt(hi, W, up) - 1)) : lo], 'You got ' + hi + ' on every set at ' + W + ' kg, so the weight goes up.' + (big ? ' Big jump, so fewer reps.' : ''), up, true);
  }
  return out(r.map(v => cap(v + 1)), 'You hit every set, so one more rep each.', W, true);
}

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
