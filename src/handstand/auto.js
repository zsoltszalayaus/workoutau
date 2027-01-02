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
