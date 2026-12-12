// Hands-on cards: guess first, break a part, watch it learn, a map of words, and three big-model ideas.
import {el, add, svg, num, percent, lineChart, bars, slider, button, quiz} from './chart.mjs';
import {Model, softmax, words} from './engine.mjs';

const card = (title, why, ...content) => add(el('section', undefined, 'card'), el('h2', title), el('p', why, 'why'), ...content);
const liveBox = () => { const n = el('div', undefined, 'lab'); n.setAttribute('aria-live', 'polite'); return n; };
export const MILESTONES = [0, 1, 3, 5, 10, 20, 40, 70, 100];

/* ---------- guess before you look ---------- */
export function guessGame(ctx) {
  const box = liveBox(), questions = ['what color is the moon ?', 'what does the robot carry ?', 'who held the lantern ?', 'where did the bell ring ?', 'what is attention ?'];
  let n = 0, points = 0, played = 0;
  function round() {
    const model = ctx().model, q = questions[n % questions.length], result = model.answer(q);
    const step = result.steps[0], t = step.trace, labels = t.ids.map(i => model.vocabulary[i]), last = labels.length - 1;
    const shares = t.shares.row(last);
    // Skip the start marker and the question mark: guessing them teaches nothing.
    const candidates = labels.map((w, i) => i).slice(1, last);
    const best = candidates.reduce((a, i) => shares[i] > shares[a] ? i : a, candidates[0]);
    const say = el('p');
    const first = add(el('div', undefined, 'row'), ...candidates.map(i => button(labels[i], () => {
      played++; if (i === best) points++;
      first.querySelectorAll('button').forEach(b => b.disabled = true);
      say.textContent = `${i === best ? 'Right.' : `It was “${labels[best]}”.`} Of the words in your question, attention from “?” went mostly to “${labels[best]}”.`;
      box.append(say, bars(labels.map((w, j) => [w, shares[j]]), best), second());
    })));
    function second() {
      const answer = model.vocabulary[step.next];
      const others = model.vocabulary.filter(w => w !== answer && /^[a-z]{3,}$/.test(w));
      const options = [answer, ...[3, 11, 19].map(k => others[(k * (n + 2)) % others.length])].sort();
      const verdict = el('p');
      const row = add(el('div', undefined, 'row'), ...options.map(o => button(o, () => {
        played++; if (o === answer) points++;
        row.querySelectorAll('button').forEach(b => b.disabled = true);
        verdict.textContent = `${o === answer ? 'Right.' : `It chose “${answer}”.`} Full answer: “${result.text}” Your score: ${points} of ${played}.`;
      })));
      return add(el('div'), el('strong', '2. Which word will it say first?'), row, verdict, button('Next question', () => { n++; round(); }, 'primary'));
    }
    box.replaceChildren(el('p', `“${q}”`, 'sentence'), el('strong', '1. Which word will it look at most?'), first);
  }
  return {node: card('Beat the model: guess first', 'Guessing before you see the answer makes it stick. Two guesses per question.', box), refresh: round};
}

/* ---------- break it ---------- */
export function breakIt(ctx) {
  const off = {}, view = liveBox();
  function show() {
    const {model} = ctx(), q = ctx().query;
    const right = model.pairs.filter(p => words(model.answer(p.question.join(' '), 0, Math.random, off).text).join(' ') === p.answer.join(' ')).length;
    view.replaceChildren(el('p', `“${q}” →`), el('p', model.answer(q, 0, Math.random, off).text || '(nothing)', 'answer'), bars([['lessons right', right / model.pairs.length]]), el('p', `${right} of ${model.pairs.length}`, 'note'));
  }
  const switches = add(el('div', undefined, 'row'), ...[['attention', 'Attention'], ['position', 'Positions'], ['forward', 'Thinking layer']].map(([key, name]) => {
    const b = button(name + ': on', () => { off[key] = !off[key]; b.textContent = name + (off[key] ? ': OFF' : ': on'); b.setAttribute('aria-pressed', off[key]); show(); });
    return b;
  }));
  return {node: card('Break it', 'Switch a part off and see what it was for. These are real runs of your trained model with that step removed.', switches, view), refresh: show};
}

/* ---------- training time machine ---------- */
export function timeMachine() {
  const view = liveBox();
  let shots = [];
  function show(i) {
    const s = shots[i];
    view.replaceChildren(
      slider(`Snapshot ${i + 1} of ${shots.length}`, 0, shots.length - 1, 1, i, show),
      el('p', `After ${s.epoch} passes it answered “${s.query}” with:`), el('p', s.text || '(nothing)', 'answer'),
      lineChart({series: [{name: 'loss', points: shots.map(x => [x.epoch, x.loss])}], x: [0, 100], y: [0, Math.ceil(Math.max(...shots.map(x => x.loss)))], xLabel: 'pass', yLabel: 'loss', marker: [s.epoch, s.loss]}));
    view.querySelector('input').focus({preventScroll: true});
  }
  return {
    node: card('Time machine', 'The same question, asked at different moments of learning. Drag the slider.', view),
    clear() { shots = []; view.replaceChildren(el('p', 'Train the model to record snapshots.')); },
    record(shot) { shots.push(shot); if (shot.epoch === 100) { const active = document.activeElement; show(0); active?.focus?.({preventScroll: true}); } else view.replaceChildren(el('p', `Recording… ${shots.length} snapshots.`)); }
  };
}

/* ---------- word map ---------- */
// The two directions in which the word vectors differ most (principal component analysis).
function project(vectors) {
  const n = vectors[0].length, mean = Array.from({length: n}, (_, j) => vectors.reduce((a, v) => a + v[j], 0) / vectors.length);
  const centred = vectors.map(v => v.map((x, j) => x - mean[j])), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const axes = [];
  for (let k = 0; k < 2; k++) {
    let axis = Array.from({length: n}, (_, i) => Math.sin(i + k + 1));
    for (let it = 0; it < 60; it++) {
      const next = new Array(n).fill(0);
      for (const v of centred) { const s = dot(v, axis); v.forEach((x, j) => next[j] += s * x); }
      for (const a of axes) { const s = dot(next, a); a.forEach((x, j) => next[j] -= s * x); }
      const length = Math.hypot(...next) || 1;
      axis = next.map(x => x / length);
    }
    axes.push(axis);
  }
  return centred.map(v => axes.map(a => dot(v, a)));
}
export function wordMap(ctx) {
  const view = liveBox();
  let before = false, chosen = 'boat';
  function show() {
    const trained = ctx().model, model = before ? new Model(ctx().corpus) : trained;
    const list = model.vocabulary.filter(w => !w.startsWith('<'));
    if (!list.includes(chosen)) chosen = list[0];
    const vectors = list.map(w => model.w.embed.row(model.lookup.get(w))), points = project(vectors);
    const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
    const me = vectors[list.indexOf(chosen)];
    const near = list.map((w, i) => [w, cos(me, vectors[i])]).filter(([w]) => w !== chosen).sort((a, b) => b[1] - a[1]).slice(0, 5);
    // Scale to where most words are, and pin the few far-away ones to the edge.
    const spread = k => points.map(p => Math.abs(p[k])).sort((a, b) => a - b)[Math.floor(points.length * 0.93)] || 1;
    const lx = spread(0), ly = spread(1), clamp = v => Math.max(-1.05, Math.min(1.05, v));
    const art = svg('svg', {viewBox: '0 0 340 300', class: 'chart', role: 'img', 'aria-label': 'Every word as a dot, placed by its numbers'});
    list.forEach((w, i) => {
      const x = 170 + clamp(points[i][0] / lx) * 140, y = 150 - clamp(points[i][1] / ly) * 130;
      const special = w === chosen ? 'me' : near.some(n => n[0] === w) ? 'near' : '';
      const g = svg('g', {class: 'word ' + special});
      g.append(svg('circle', {cx: x, cy: y, r: special ? 6 : 4}), svg('circle', {cx: x, cy: y, r: 11, class: 'hit'}));
      if (special) g.append(svg('text', {x, y: y - 9, class: 'mid'}, w));
      g.onclick = () => { chosen = w; show(); };
      art.append(g);
    });
    const pick = el('select');
    pick.setAttribute('aria-label', 'Choose a word');
    list.slice().sort().forEach(w => { const o = el('option', w); o.value = w; pick.append(o); });
    pick.value = chosen; pick.onchange = () => { chosen = pick.value; show(); };
    view.replaceChildren(
      add(el('div', undefined, 'row'), button(before ? 'Showing: before training' : 'Showing: after training', () => { before = !before; show(); }), pick),
      art, el('p', `Nearest to “${chosen}” (cosine of the angle, 1 = same direction): ` + near.map(([w, c]) => `${w} ${num(c)}`).join(', ') + '.'));
  }
  return {node: card('Map of words', 'Each word’s 32 numbers, squashed onto two axes. Tap a dot. With so little text only some neighbours make sense, and squashing loses detail.', view), refresh: show};
}

/* ---------- mixture of experts ---------- */
export function moe() {
  const view = liveBox();
  // Made-up numbers, chosen to show the mechanism.
  const inputs = {'7 × 8 =': [3, 0, 0.5], 'Once upon a': [0, 3, 1], 'def add(a, b):': [1.5, 0, 3]};
  const names = ['Expert A', 'Expert B', 'Expert C'];
  let text = '7 × 8 =', k = 1;
  function show() {
    const gate = softmax(inputs[text]);
    const used = gate.map((p, i) => i).sort((a, b) => gate[b] - gate[a]).slice(0, k);
    const total = used.reduce((a, i) => a + gate[i], 0);
    view.replaceChildren(
      add(el('div', undefined, 'row'), ...Object.keys(inputs).map(t => { const b = button(t, () => { text = t; show(); }); b.setAttribute('aria-pressed', t === text); return b; })),
      el('strong', '1. The router scores the experts'), bars(names.map((n, i) => [n, gate[i]])),
      slider('2. Keep the best k', 1, 3, 1, k, v => { k = v; show(); }),
      add(el('div', undefined, 'experts'), ...names.map((n, i) => el('div', used.includes(i) ? `${n}\nruns · weight ${percent(gate[i] / total)}` : `${n}\nasleep`, used.includes(i) ? 'awake' : 'asleep'))),
      el('p', `3. Output = weighted sum of the ${k} awake expert${k > 1 ? 's' : ''}. Work done: ${k} of 3.`, 'formula'));
  }
  show();
  return card('Mixture of experts (MoE)', 'Instead of one big thinking layer, keep several and let a small router wake only a few for each token. The model holds more knowledge while doing less work per token.', view,
    el('p', 'In a real model the router and experts are learned together, the choice is made for every token in every such layer, and experts do not sort neatly into subjects like “maths” or “stories”.', 'note'),
    quiz('With 8 experts and k = 2, what share of the expert work runs?', ['25%', '50%', '100%'], 0, '2 out of 8. All 8 still have to be kept in memory.'));
}

/* ---------- distillation ---------- */
export function distill(ctx) {
  const view = liveBox();
  let T = 4, z = [0, 0, 0, 0, 0], history = [], teacher;
  function load() {
    const model = ctx().model, step = model.answer('what color is the boat ?').steps[1];
    const logits = step.trace.logits.row(step.trace.ids.length - 1);
    teacher = logits.map((s, i) => [model.vocabulary[i], s]).filter(([w]) => w !== '<start>').sort((a, b) => b[1] - a[1]).slice(0, 5);
    z = [0, 0, 0, 0, 0]; history = []; show();
  }
  function gap() { const p = softmax(teacher.map(t => t[1] / T)), q = softmax(z.map(v => v / T)); return p.reduce((a, x, i) => a + x * Math.log((x + 1e-12) / (q[i] + 1e-12)), 0); }
  function learn() {
    for (let n = 0; n < 5; n++) {
      history.push(gap());
      const p = softmax(teacher.map(t => t[1] / T)), q = softmax(z.map(v => v / T));
      z = z.map((v, i) => v - 0.6 * T * (q[i] - p[i]));
    }
    show();
  }
  function show() {
    const p = softmax(teacher.map(t => t[1] / T)), q = softmax(z.map(v => v / T));
    view.replaceChildren(
      slider('Softening temperature', 1, 8, 1, T, v => { T = v; z = [0, 0, 0, 0, 0]; history = []; show(); }),
      el('strong', 'Teacher (your trained model, second word of the boat question)'), bars(teacher.map((t, i) => [t[0], p[i]])),
      el('strong', 'Student'), bars(teacher.map((t, i) => [t[0], q[i]])),
      add(el('div', undefined, 'row'), button('Student practises', learn, 'primary'), button('Reset', load)),
      history.length ? lineChart({series: [{name: 'gap', points: history.map((v, i) => [i, v])}], x: [0, Math.max(10, history.length - 1)], y: [0, Math.max(0.1, history[0])], xLabel: 'step', yLabel: 'gap'}) : el('p', 'At temperature 1 the teacher says almost nothing but its favourite. Raise it to reveal what it thinks is second best.', 'note'));
  }
  const node = card('Distillation', 'A small “student” model learns to copy a big “teacher”. It learns from all the teacher’s chances, not only the right word, so each example teaches more.', view,
    el('p', 'The student here is only five numbers, a stand-in. A real student is a smaller network trained on millions of the teacher’s outputs, often mixed with the true next words.', 'note'),
    quiz('Why is a distilled model useful?', ['It is cheaper and faster to run', 'It knows more than the teacher'], 0, 'It usually loses a little quality and saves a lot of cost.'));
  return {node, refresh: load};
}

/* ---------- reinforcement learning ---------- */
export function reinforcement() {
  const view = liveBox();
  const replies = ['blue', 'the boat is blue .', 'the boat is red .'];
  let z = [0, 0, 0], history = [[1 / 3, 1 / 3, 1 / 3]], current = null, note = 'Press “Sample a reply”, then judge it.';
  function judge(reward) {
    const p = softmax(z);
    // REINFORCE: make the sampled reply more likely if rewarded, less likely if punished.
    z = z.map((v, i) => v + 0.8 * reward * ((i === current) - p[i]));
    history.push(softmax(z));
    note = `${reward > 0 ? 'Rewarded' : 'Punished'} “${replies[current]}”. Its chance moved from ${percent(p[current])} to ${percent(softmax(z)[current])}.`;
    current = null; show();
  }
  function show() {
    const p = softmax(z);
    view.replaceChildren(el('p', 'Question: what color is the boat ?', 'sentence'), bars(replies.map((r, i) => [r, p[i]]), current ?? -1),
      add(el('div', undefined, 'row'),
        button('Sample a reply', () => { let d = Math.random(); current = p.findIndex(x => (d -= x) < 0); if (current < 0) current = 2; note = `The model says: “${replies[current]}”. Good or bad?`; show(); }, 'primary'),
        ...(current === null ? [] : [button('👍 Reward', () => judge(1)), button('👎 Punish', () => judge(-1))]),
        button('Reset', () => { z = [0, 0, 0]; history = [[1 / 3, 1 / 3, 1 / 3]]; current = null; note = 'Reset.'; show(); })),
      el('p', note),
      lineChart({series: [1, 2].map(k => ({name: k === 1 ? 'blue .' : 'red .', points: history.map((h, i) => [i, h[k]])})), x: [0, Math.max(10, history.length - 1)], y: [0, 1], xLabel: 'judgement', yLabel: 'chance'}));
  }
  show();
  return card('Reinforcement learning (RL)', 'Next-word training teaches a model to imitate text. RL teaches it to earn a reward: it tries something, gets judged, and does more of what scored well.', view,
    el('p', 'change to score = rate × reward × (1 if it was chosen, else 0, minus its chance)', 'formula'),
    el('p', 'Try rewarding the “red” reply. It will learn that happily: it optimises the reward, not the truth. Real systems collect many human or automatic judgements, often train a separate model to predict them, and use steadier methods such as PPO or DPO.', 'note'),
    quiz('The reward prefers long answers. What might the model learn?', ['To be more correct', 'To pad its answers'], 1, 'This is called reward hacking.'));
}
