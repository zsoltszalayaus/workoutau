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
