// A 12-week general fitness plan as data. Same dates and day types as the handstand plan, so two people can train side by side.
const START = new Date(2026, 11, 28);
const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DAYNAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const TITLES = ['Push strength and legs','Walk and jog','Pull-ups and core','Jumps and legs','Pull-ups, push-ups and core','Easy cardio and flexibility','Rest day'];
const MINS = [35,30,35,30,40,35,0]; // the 12-minute walk is extra, not counted here
const TESTWEEKS = [1,4,8,12];
const isCheck = w => w===4||w===8||w===12;

// Push-up ladder. Move up after every set reaches 10 clean reps in two sessions in a row.
const LADDER = {
  1:{n:'Push-up, hands at table height',g:'incpu'},
  2:{n:'Push-up, hands at chair height',g:'incpu'},
  3:{n:'Push-up, hands on a low step',g:'incpu'},
  4:{n:'Push-up on the floor',g:'pushup'}
};
const LADDER_PASS = {sets:3, reps:10, sessions:2};
// unit: reps, sec, km, cm, tick. rest in seconds, 0 means go straight on.
function sessionPlan(w, d, step) {
  const L = LADDER[step]||LADDER[1], chk = isCheck(w), first = w===1, test = first||chk;
  const n = s => w<=2||chk ? Math.max(1, s-1) : s; // one set less in weeks 1, 2 and check-in weeks
  const E = (id,name,g,sets,lo,hi,unit,rest,tip,test) => ({id,name,g,sets,lo,hi,unit,kg:null,rest,tip,test:!!test});
  const warm = E('warm','Warm-up, 5 minutes','warm',1,0,0,'tick',0,'Wrists, cat-cows, arm circles, easy squats.');
  const walk = Object.assign(E('walk','12-minute walk','walk',1,0,0,'tick',0,'Easy walk before you start. Short on time? Skip this one first.'),{work:720,optional:true});
  const stretch = Object.assign(E('stretch','Stretch, 5 minutes','stretch',1,0,0,'tick',0,'Front thigh, back of the leg, butterfly, child\'s pose.'),{work:300});
  const push = (id,sets,t) => E(id,L.n,L.g,sets,t?1:step===4?3:6,t?0:step===4?8:10,'reps',75,t?'Test: clean reps until your body stops being straight.':'Stop with 2 good reps left. At 10 on every set, twice in a row, go one step lower.',t);
  const warmj = (id,tip) => E(id,'Warm-up, 5 minutes','warmj',1,0,0,'tick',0,tip);
  if (d===0) return [walk, warm,
    E('bear','Bear hold','bear',n(3),10,20,'sec',40,'Knees just off the floor, back flat.'),
    push('push',n(3)),
    E('taps','Shoulder taps','taps',n(2),10,16,'reps',45,'Count every tap. Hips stay still.'),
    E('squat','Slow squat','squatbw',n(3),10,15,'reps',45,'Three seconds down, then stand up.'),
    E('bridge','Glute bridge','bridge',n(3),10,15,'reps',45),
    stretch];
  if (d===1) {
    const cool = E('cool','Easy cool-down, 3 minutes','walk',1,0,0,'tick',0);
    if (test) return [walk, warmj('warmc','Brisk walking, leg swings, easy skipping.'), Object.assign(E('run12','12 minutes, walk and jog','run12',1,0,0,'km',0,'Go as far as feels good, at a steady pace. Walking breaks are fine. Same route each time.',true),{work:720}), cool, stretch];
    const [r,on,ease] = w<=3?[6,30,60]:w<=7?[7,60,60]:[5,120,60]; // jog blocks grow, walking breaks stay
    return [walk, warmj('warmc','Brisk walking, leg swings, easy skipping.'), Object.assign(E('int',r+' x '+(on<60?on+' sec':on/60+' min')+' jog, 1 min walk between','jog',r,0,0,'tick',ease,'Slow enough to say a short sentence. If you cannot, slow down. Skipping rope or a bike is fine too.'),{work:on,ease}), cool, stretch];
  }
  if (d===2) return [walk, warm,
    E('inch','Inchworm','inch',2,4,6,'reps',30),
    ...(test ? [E('pullmax','Max pull-ups','pull',1,1,0,'reps',150,'One set of clean reps. Stop when you have to kick.',true),
                E('hang','Bar hang','hang2',1,10,0,'sec',90,'How long can you hang? Step down, do not drop.',true)] : []),
    E('slow','Slow lowering pull-up','slowpull',n(3),2,3,'reps',90,w<=4?'Step up on a chair, then take 3 seconds down.':'Step up on a chair, then take 5 seconds down.'),
    E('assist','Pull-up with feet on a chair','assist',n(3),5,8,'reps',75,'Push with your legs only as much as you need.'),
    E('scap','Shoulder blade pull','scap',n(2),5,8,'reps',45,'Arms stay straight.'),
    E('bug','Dead bug','bug',n(3),6,8,'reps',30,'Reps each side.'),
    stretch];
  if (d===3) return [walk, warmj('warmj','Brisk movement, leg swings, easy squats.'),
    E('pogo','Pogo hops, small and springy','pogo',n(2),10,10,'reps',45),
    ...(test ? [E('jump','Jump height test','jumptest',3,0,0,'cm',60,'Highest wall touch minus standing reach. Three tries.',true)] : []),
    E('jumps','Squat jump, land softly and hold','sqjump',n(3),3,5,'reps',60,'Quiet landings win.'),
    E('step','Step-up','stepup',n(3),8,8,'reps',45,'Reps each leg. No weights.'),
    E('bal','One-leg balance','bal',2,20,30,'sec',0,'Seconds each leg. Close your eyes when it gets easy.'),
    E('calf','Calf raise on two feet','calf',n(2),12,15,'reps',30,'Slow on the way down.')];
  if (d===4) return [walk, warm,
    E('bear','Bear hold','bear',n(2),10,20,'sec',40),
    push('pushF',test?1:3,test),
    ...(test?[Object.assign(push('pushF2',1),{tip:'One easy set after the test.'})]:[]),
    E('single','Single pull-ups','pull',n(4),1,1,'reps',90,w<=4?'One perfect rep, then rest. If one is missing today, do a slow lowering instead.':'One perfect rep, then rest. Once your max is 3 or more, do 2 each set.'),
    E('assist','Pull-up with feet on a chair','assist',n(3),5,8,'reps',75),
    E('hollow','Hollow hold, knees bent','hollow',n(3),10,20,'sec',30,'Lower back stays on the floor.'),
    E('side','Side plank','side',n(2),10,20,'sec',30,'Seconds each side. Knees down is fine.'),
    stretch];
  if (d===5) return [Object.assign(E('animal','Animal walks, 5 minutes','animal',1,0,0,'tick',0,'Bear walk, crab walk, frog hops. Make up your own.'),{work:300}),
    Object.assign(E('easy','Easy cardio together, 20 minutes','walk',1,0,0,'tick',0,'Walk, bike, scooter or swim. This is today\'s walk too. You should be able to chat.'),{work:1200}),
    E('hipflex','Lunge stretch','hipflex',2,30,30,'sec',10,'Seconds each side.'),
    E('hams','One-leg forward fold','hams',2,30,30,'sec',10,'Seconds each side.'),
    E('strad','Straddle stretch','strad',2,30,30,'sec',10),
    E('fly','Butterfly stretch','butterfly',2,30,30,'sec',10),
    E('cobra','Cobra','cobra',2,20,20,'sec',10),
    ...(test ? [E('toes','Toe reach test','toes',1,0,0,'cm',0,'Gap from fingertips to toes, 0 when you touch.',true)] : [])];
  return [];
}
// Check-in targets, weeks 4 / 8 / 12
const TARGETS = {
  pullmax:['2 to 3','3 to 4','4 to 5'], hang:['More','More','30 or more'],
  pushStep:['Step 1 to 2','Step 2 to 3','Step 3 to 4'],
  run12:['Further','Further','Further'], jump:['Higher or the same','Higher','Higher'], toes:['Closer','Closer','Closer, or 0']
};
const SWAPS = {}, STAGES = {};
