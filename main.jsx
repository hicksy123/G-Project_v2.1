import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import splashLogo from './g-project-splash.png';
import headerLogo from './g-project-header-exact.png';

const STORAGE_KEY = 'g_project_training_log_v3';
const DRAFT_KEY = 'g_project_current_draft_v3';

const plan = {
  workouts: [
    { day: 'Day 1', title: 'Heavy Bench', subtitle: 'Bench strength + upper push', exercises: [
      { name: 'Bench Press', graphic: 'bench', target: 'Warm-up, then 5 x 5', defaultWeight: 75, reps: 5, sets: 5, warmups: [{ weight: 60, reps: 8 }] },
      { name: 'Incline Dumbbell Press', graphic: 'incline', target: '3 x 8-10', defaultWeight: 24, reps: 8, sets: 3, warmups: [] },
      { name: 'Chest Fly', graphic: 'fly', target: '3 x 10-12', defaultWeight: 79, reps: 10, sets: 3, warmups: [] },
      { name: 'Triceps Pressdown', graphic: 'pressdown', target: '3 x 10-12', defaultWeight: 25, reps: 10, sets: 3, warmups: [] },
      { name: 'Sit Ups', graphic: 'situp', target: '3 x 15-25', defaultWeight: 0, reps: 20, sets: 3, warmups: [] }
    ]},
    { day: 'Day 2', title: 'Leg Workout', subtitle: 'Lower body strength + ski durability', exercises: [
      { name: 'Leg Press / Barbell Squat', graphic: 'legpress', target: '4 x 6-8', defaultWeight: 80, reps: 6, sets: 4, warmups: [{ weight: 50, reps: 8 }] },
      { name: 'Leg Extension', graphic: 'legextension', target: '3 x 10-12', defaultWeight: 35, reps: 10, sets: 3, warmups: [] },
      { name: 'Lying Leg Curl', graphic: 'legcurl', target: '3 x 10-12', defaultWeight: 30, reps: 10, sets: 3, warmups: [] },
      { name: 'Romanian Deadlift', graphic: 'rdl', target: '3 x 8', defaultWeight: 60, reps: 8, sets: 3, warmups: [{ weight: 40, reps: 8 }] },
      { name: 'Calf Raises', graphic: 'calf', target: '3 x 12-15', defaultWeight: 40, reps: 12, sets: 3, warmups: [] },
      { name: 'Plank', graphic: 'plank', target: '3 x 45-60 sec', defaultWeight: 0, reps: 45, sets: 3, warmups: [] }
    ]},
    { day: 'Day 3', title: 'Light Bench + Pull', subtitle: 'Volume + back', exercises: [
      { name: 'Bench Press', graphic: 'bench', target: '4 x 8', defaultWeight: 70, reps: 8, sets: 4, warmups: [{ weight: 60, reps: 8 }] },
      { name: 'Lat Pulldown', graphic: 'pulldown', target: '4 x 8-10', defaultWeight: 55, reps: 8, sets: 4, warmups: [] },
      { name: 'Seated Row', graphic: 'row', target: '3 x 10', defaultWeight: 50, reps: 10, sets: 3, warmups: [] },
      { name: 'Dumbbell Shoulder Press', graphic: 'shoulder', target: '3 x 8-10', defaultWeight: 18, reps: 8, sets: 3, warmups: [] },
      { name: 'Biceps Curl', graphic: 'curl', target: '3 x 10-12', defaultWeight: 12, reps: 10, sets: 3, warmups: [] },
      { name: 'Sit Ups', graphic: 'situp', target: '3 x 15-25', defaultWeight: 0, reps: 20, sets: 3, warmups: [] }
    ]},
    { day: 'Day 4', title: 'Arms + Ski Conditioning', subtitle: 'Arms + engine', exercises: [
      { name: 'Close Grip Bench', graphic: 'bench', target: '3 x 8', defaultWeight: 60, reps: 8, sets: 3, warmups: [{ weight: 40, reps: 8 }] },
      { name: 'Cable Row', graphic: 'row', target: '3 x 10', defaultWeight: 50, reps: 10, sets: 3, warmups: [] },
      { name: 'Hammer Curl', graphic: 'curl', target: '3 x 10', defaultWeight: 14, reps: 10, sets: 3, warmups: [] },
      { name: 'Dips or Assisted Dips', graphic: 'dip', target: '3 x 8-12', defaultWeight: 0, reps: 8, sets: 3, warmups: [] },
      { name: 'Skierg', graphic: 'ski', target: '10-20 min steady', defaultWeight: 0, reps: 10, sets: 1, warmups: [] }
    ]}
  ],
  runs: [
    { title: 'Easy Run', target: 'Easy 10 km', type: 'Easy Run' },
    { title: 'Easy + Strides', target: '10 km + strides', type: 'Easy + Strides' },
    { title: 'Tempo Run', target: 'Tempo / threshold', type: 'Tempo Run' },
    { title: 'Long Run', target: 'Long easy run', type: 'Long Run' }
  ]
};

const todayIso = () => new Date().toISOString().slice(0, 10);
const uid = () => crypto?.randomUUID?.() || `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
const kgStep = name => name.toLowerCase().includes('bench') ? 2.5 : 1;

function readStorage() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { sessions: [], runs: [] }; } catch { return { sessions: [], runs: [] }; } }
function writeStorage(sessions, runs) { localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions, runs })); }

function formatDate(d) { return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
function weekDays() { const now = new Date(); const day = (now.getDay() + 6) % 7; const monday = new Date(now); monday.setDate(now.getDate() - day); return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d.toISOString().slice(0, 10); }); }

function suggestWeight(exerciseName, defaultWeight, sessions) {
  const completed = sessions.flatMap(s => s.exercises || [])
    .filter(e => e.exercise === exerciseName)
    .flatMap(e => e.rows || [])
    .filter(r => r.type !== 'warmup' && r.done && Number(r.weight) > 0)
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  if (!completed.length) return Number(defaultWeight || 0);
  const last = completed[0];
  const gotClose = Number(last.reps || 0) >= 0.8 * Number(last.targetReps || last.reps || 1);
  return gotClose ? Number(last.weight) + kgStep(exerciseName) : Number(last.weight);
}

function makeRows(ex, sessions) {
  const main = suggestWeight(ex.name, ex.defaultWeight, sessions);
  const warmups = (ex.warmups || []).map((w, i) => ({ id: uid(), type: 'warmup', label: i ? `Warm-up ${i + 1}` : 'Warm-up', weight: w.weight, reps: w.reps, targetReps: w.reps, done: false, date: todayIso() }));
  const sets = Array.from({ length: ex.sets }, (_, i) => ({ id: uid(), type: 'work', label: `Set ${i + 1}`, weight: main, reps: ex.reps, targetReps: ex.reps, done: false, date: todayIso() }));
  return [...warmups, ...sets];
}

function Brand({ compact = false }) {
  return <div className={`brand ${compact ? 'compact' : ''}`} aria-label="G-Project">
    <img src={headerLogo} alt="G-Project" className="headerLogoExact" />
  </div>;
}

function Splash() {
  return <div className="splash"><img src={splashLogo} alt="G-Project" /><div className="splashPulse" /></div>;
}

function ExerciseGraphic({ type, animate = false }) {
  const common = { stroke: 'currentColor', strokeWidth: 5, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return <div className={`graphic ${animate ? 'animate' : 'static'}`}><svg viewBox="0 0 220 120" aria-hidden="true">
    {type === 'bench' && <><line {...common} x1="30" y1="86" x2="178" y2="86"/><line {...common} x1="48" y1="86" x2="48" y2="108"/><line {...common} x1="160" y1="86" x2="160" y2="108"/><circle {...common} cx="58" cy="61" r="16"/><path {...common} d="M72 65 C98 50 123 59 144 78"/><path {...common} className="moveArm" d="M90 62 L88 36 M134 70 L132 36"/><line {...common} className="moveBar" x1="52" y1="34" x2="172" y2="34"/><circle {...common} cx="43" cy="34" r="10"/><circle {...common} cx="181" cy="34" r="10"/></>}
    {type === 'incline' && <><line {...common} x1="34" y1="96" x2="170" y2="54"/><line {...common} x1="48" y1="98" x2="48" y2="112"/><line {...common} x1="160" y1="58" x2="160" y2="108"/><circle {...common} cx="70" cy="69" r="13"/><path {...common} d="M82 72 L121 62"/><path {...common} className="moveArm" d="M103 61 L113 39 M132 59 L142 39"/><line {...common} className="moveBar" x1="82" y1="38" x2="178" y2="38"/><circle {...common} cx="74" cy="38" r="8"/><circle {...common} cx="186" cy="38" r="8"/></>}
    {type === 'row' && <><circle {...common} cx="72" cy="35" r="12"/><path {...common} className="genericMove" d="M70 49 L54 80 L78 100"/><path {...common} d="M54 80 L34 106 M78 100 L116 106"/><path {...common} className="moveArm" d="M62 65 L112 58"/><circle {...common} cx="128" cy="58" r="9"/><line {...common} x1="42" y1="108" x2="160" y2="108"/></>}
    {(type === 'pulldown' || type === 'pullup') && <><line {...common} x1="52" y1="28" x2="170" y2="28"/><circle {...common} cx="110" cy="50" r="12"/><path {...common} d="M110 63 L110 94"/><path {...common} className="moveArm" d="M110 67 L80 31 M110 67 L140 31"/><path {...common} d="M110 94 L88 108 M110 94 L132 108"/></>}
    {type === 'legpress' && <><path {...common} d="M34 94 L90 94 L118 52"/><path {...common} d="M38 90 L60 56 L86 82"/><circle {...common} cx="52" cy="48" r="12"/><path {...common} d="M62 58 L88 82"/><path {...common} className="legPressMove" d="M88 82 L136 62 L154 36"/><line {...common} x1="154" y1="18" x2="182" y2="72"/><circle {...common} cx="186" cy="82" r="11"/><line {...common} x1="28" y1="104" x2="198" y2="104"/></>}
    {type === 'squat' && <><circle {...common} cx="96" cy="38" r="13"/><path {...common} className="squatMove" d="M96 52 L96 82 L82 108 M96 82 L118 108 M80 56 L132 56"/><line {...common} x1="60" y1="54" x2="150" y2="54"/><circle {...common} cx="52" cy="54" r="8"/><circle {...common} cx="158" cy="54" r="8"/><line {...common} x1="58" y1="110" x2="150" y2="110"/></>}
    {type === 'legextension' && <><path {...common} d="M42 88 L42 48 L72 48 L82 88"/><circle {...common} cx="70" cy="34" r="12"/><path {...common} d="M70 47 L82 77"/><path {...common} className="legExtMove" d="M82 82 L128 82"/><circle {...common} className="legExtMove" cx="140" cy="82" r="9"/><path {...common} d="M150 32 L184 32 L184 105 L150 105"/><line {...common} x1="34" y1="106" x2="196" y2="106"/></>}
    {type === 'legcurl' && <><line {...common} x1="35" y1="86" x2="160" y2="86"/><circle {...common} cx="50" cy="69" r="11"/><path {...common} d="M62 76 L122 78"/><path {...common} className="legCurlMove" d="M122 78 L166 78"/><circle {...common} className="legCurlMove" cx="176" cy="78" r="8"/><path {...common} d="M150 30 L190 30 L190 104 L150 104"/><line {...common} x1="30" y1="106" x2="198" y2="106"/></>}
    {type === 'rdl' && <><circle {...common} cx="88" cy="32" r="12"/><path {...common} className="rdlMove" d="M88 46 L108 76 L88 106"/><path {...common} d="M88 106 L68 108 M88 106 L112 108"/><path {...common} className="rdlMove" d="M105 76 L144 82"/><line {...common} className="rdlMove" x1="118" y1="86" x2="170" y2="94"/><circle {...common} className="rdlMove" cx="112" cy="85" r="7"/><circle {...common} className="rdlMove" cx="177" cy="95" r="7"/><line {...common} x1="54" y1="110" x2="188" y2="110"/></>}
    {type === 'calf' && <><line {...common} x1="55" y1="88" x2="155" y2="88"/><line {...common} x1="72" y1="28" x2="72" y2="92"/><line {...common} x1="138" y1="28" x2="138" y2="92"/><circle {...common} cx="105" cy="37" r="12"/><path {...common} className="calfMove" d="M105 50 L105 86 M88 62 L138 62 M105 86 L86 108 M105 86 L126 108"/><line {...common} x1="70" y1="110" x2="145" y2="110"/></>}
    {type === 'situp' && <><circle {...common} cx="64" cy="70" r="13"/><path {...common} className="sitTorso" d="M75 75 C98 62 113 62 134 80"/><path {...common} d="M132 80 L164 80 L185 100"/><path {...common} d="M112 82 L90 100"/><line {...common} x1="40" y1="103" x2="190" y2="103"/></>}
    {type === 'plank' && <><circle {...common} cx="65" cy="58" r="12"/><path {...common} d="M78 60 L142 68 L178 82"/><path {...common} d="M142 68 L154 100 M78 62 L52 95"/><line {...common} x1="36" y1="100" x2="190" y2="100"/></>}
    {type === 'ski' && <><circle {...common} cx="76" cy="34" r="12"/><path {...common} className="skiBody" d="M78 48 L104 68 L88 96"/><path {...common} d="M102 68 L132 58"/><path {...common} d="M89 96 L64 108 M89 96 L126 106"/><line {...common} x1="50" y1="110" x2="150" y2="110"/><line {...common} x1="137" y1="42" x2="137" y2="112"/></>}
    {!['bench','incline','row','pulldown','pullup','legpress','squat','legextension','legcurl','rdl','calf','situp','plank','ski'].includes(type) && <><circle {...common} cx="70" cy="28" r="13"/><path {...common} className="genericMove" d="M72 44 L82 75 L70 103"/><path {...common} d="M82 74 L116 62 M82 74 L124 88 M70 103 L48 108 M70 103 L100 110"/></>}
  </svg></div>;
}

function RestTimer({ timer, setTimer }) {
  const durations = [15, 30, 60, 90, 120];
  const visible = timer.visible && timer.seconds > 0;

  useEffect(() => {
    if (!timer.visible || !timer.running || timer.seconds <= 0) return;
    const t = setInterval(() => setTimer(v => {
      const nextSeconds = Math.max(0, v.seconds - 1);
      return {
        ...v,
        seconds: nextSeconds,
        running: nextSeconds > 0,
        visible: nextSeconds > 0
      };
    }), 1000);
    return () => clearInterval(t);
  }, [timer.visible, timer.running, timer.seconds, setTimer]);

  const duration = timer.duration || 60;
  const safeSeconds = Math.max(0, timer.seconds || 0);
  const pct = 100 - (safeSeconds / duration) * 100;
  const mins = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
  const secs = String(safeSeconds % 60).padStart(2, '0');
  const totalMins = String(Math.floor(duration / 60)).padStart(2, '0');
  const totalSecs = String(duration % 60).padStart(2, '0');

  const cycleDuration = () => setTimer(t => {
    const current = t.duration || 60;
    const next = durations[(durations.indexOf(current) + 1) % durations.length];
    return { ...t, duration: next, seconds: next, running: false, visible: true };
  });
  const resetTimer = () => setTimer(t => ({ ...t, seconds: t.duration || 60, running: true, visible: true }));

  return <div className={`restTimerPanel ${visible ? 'show' : 'hide'}`} aria-hidden={!visible}>
    <div className="timerTop"><button className="timerReset" onClick={resetTimer}>RESET TIMER</button><button className="timerDuration" onClick={cycleDuration}>{duration} SECONDS</button></div>
    <div className="timerDial" style={{ '--pct': `${pct}%` }}>
      <div className="timerInner"><strong>{mins}:{secs}</strong><em>/ {totalMins}:{totalSecs}</em></div>
      <button className="timerPause" onClick={() => setTimer(t => ({ ...t, running: !t.running }))}>{timer.running ? "Ⅱ" : "▶"}</button>
    </div>
  </div>;
}


function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [tab, setTab] = useState('workout');
  const [activeWorkout, setActiveWorkout] = useState(0);
  const [activeExercise, setActiveExercise] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [runs, setRuns] = useState([]);
  const [rows, setRows] = useState({});
  const [runDrafts, setRunDrafts] = useState({});
  const [message, setMessage] = useState('');
  const [timer, setTimer] = useState({ seconds: 0, duration: 60, running: false, visible: false });

  useEffect(() => { const data = readStorage(); setSessions(data.sessions || []); setRuns(data.runs || []); const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'); if (draft.rows) setRows(draft.rows); }, []);
  useEffect(() => { const t = setTimeout(() => setShowSplash(false), 3000); return () => clearTimeout(t); }, []);
  useEffect(() => { if (!Object.keys(rows).length) { const next = {}; plan.workouts[activeWorkout].exercises.forEach(ex => { next[ex.name] = makeRows(ex, sessions); }); setRows(next); } }, [activeWorkout, sessions.length]);
  useEffect(() => { localStorage.setItem(DRAFT_KEY, JSON.stringify({ rows })); }, [rows]);

  const workout = plan.workouts[activeWorkout];
  const stats = useMemo(() => {
    const all = Object.values(rows).flat(); const done = all.filter(r => r.done);
    return { sets: done.length, volume: done.reduce((s, r) => s + Number(r.weight || 0) * Number(r.reps || 0), 0) };
  }, [rows]);
  const allWorkoutDone = workout.exercises.every(ex => (rows[ex.name] || []).length && (rows[ex.name] || []).every(r => r.done));
  const currentWorkoutComplete = (i) => i === activeWorkout && allWorkoutDone;

  function showMsg(text) { setMessage(text); setTimeout(() => setMessage(''), 1800); }
  function resetWorkout(i = activeWorkout) { const next = {}; plan.workouts[i].exercises.forEach(ex => { next[ex.name] = makeRows(ex, sessions); }); setRows(next); setActiveExercise(null); }
  function chooseWorkout(i) { setActiveWorkout(i); setActiveExercise(null); const next = {}; plan.workouts[i].exercises.forEach(ex => { next[ex.name] = makeRows(ex, sessions); }); setRows(next); }
  function updateRow(exName, rowId, field, value) { setRows(prev => ({ ...prev, [exName]: prev[exName].map(r => r.id === rowId ? { ...r, [field]: value } : r) })); }
  function toggleSet(exName, rowId) {
    let nowDone = false;
    setRows(prev => ({ ...prev, [exName]: prev[exName].map(r => {
      if (r.id !== rowId) return r;
      nowDone = !r.done;
      return { ...r, done: nowDone, date: todayIso() };
    }) }));
    if (nowDone) setTimer(t => ({ duration: t.duration || 60, seconds: t.duration || 60, running: true, visible: true }));
  }
  function addSet(ex) {
    setRows(prev => { const current = prev[ex.name] || []; const last = [...current].reverse().find(r => r.type === 'work') || { weight: ex.defaultWeight, reps: ex.reps }; const count = current.filter(r => r.type === 'work').length; return { ...prev, [ex.name]: [...current, { id: uid(), type: 'work', label: `Set ${count + 1}`, weight: last.weight, reps: last.reps, targetReps: ex.reps, done: false, date: todayIso() }] }; });
  }
  function saveWorkout() {
    const session = { id: uid(), date: todayIso(), workout: workout.title, volume: stats.volume, sets: stats.sets, completed: allWorkoutDone, exercises: Object.entries(rows).map(([exercise, rows]) => ({ exercise, rows })) };
    const nextSessions = [session, ...sessions]; setSessions(nextSessions); writeStorage(nextSessions, runs); localStorage.removeItem(DRAFT_KEY); showMsg('Workout saved'); resetWorkout();
  }
  function saveRun(run) {
    const draft = runDrafts[run.title] || {}; const entry = { id: uid(), date: todayIso(), ...run, completed: true, distance: draft.distance || '', time: draft.time || '' };
    const nextRuns = [entry, ...runs]; setRuns(nextRuns); writeStorage(sessions, nextRuns); showMsg('Run saved');
  }
  function undoRun(runTitle) { const nextRuns = runs.filter(r => !(r.title === runTitle && r.date === todayIso())); setRuns(nextRuns); writeStorage(sessions, nextRuns); showMsg('Run marked not done'); }

  if (showSplash) return <Splash />;

  return <div className="app">
    <header className="sticky"><Brand compact />{message && <span className="toast">{message}</span>}</header>
    <main className="content">
      {tab === 'workout' && <>
        {!activeExercise && <>
        <div className="chooser stickyChooser">{plan.workouts.map((w, i) => <button key={w.title} onClick={() => chooseWorkout(i)} className={`${activeWorkout === i ? 'active' : ''} ${currentWorkoutComplete(i) ? 'complete' : ''}`}><b>{w.day}</b><span>{w.title}</span></button>)}</div>
          <section className={`hero ${allWorkoutDone ? 'complete' : ''}`}><div><small>TODAY · {formatDate(todayIso())}</small><h1>{workout.title}</h1><p>{workout.subtitle}</p></div><div className="heroBadge">{allWorkoutDone ? 'COMPLETED' : `${stats.sets} sets`}</div></section>
          {workout.exercises.map(ex => { const exRows = rows[ex.name] || []; const done = exRows.length > 0 && exRows.every(r => r.done); return <button className={`exerciseSummary ${done ? 'complete' : ''}`} key={ex.name} onClick={() => setActiveExercise(ex.name)}>
            <ExerciseGraphic type={ex.graphic} animate={false}/><div><h2>{ex.name}</h2><p>{ex.target}</p></div><span>{done ? '✓' : '○'}</span>
          </button> })}
          <button className="primary" onClick={saveWorkout}> Save Workout</button>
          <p className="saveNote">Only saves when save button is clicked</p>
        </>}
        {activeExercise && (() => { const ex = workout.exercises.find(x => x.name === activeExercise); const exRows = rows[ex.name] || []; const done = exRows.length > 0 && exRows.every(r => r.done); return <section className={`card exercise detail ${done ? 'complete' : ''}`} key={ex.name}>
          <button className="backButton" onClick={() => setActiveExercise(null)}>‹ Back to exercises</button>
          <div className="exerciseHead detailHead"><div><ExerciseGraphic type={ex.graphic} animate={true}/></div><div><h2>{ex.name}</h2><p>{ex.target}</p></div>{done && <span className="doneIcon">✓</span>}</div>
          <div className="setGrid labels"><span>Set</span><span>Suggested</span><span>KG</span><span>Reps</span><span></span></div>
          {exRows.map(r => <div className={`setGrid setRow ${r.done ? 'done' : ''}`} key={r.id}><span>{r.label}</span><span>{r.weight} kg × {r.targetReps}</span><input type="number" step="0.5" value={r.weight} onChange={e => updateRow(ex.name, r.id, 'weight', e.target.value)}/><input type="number" value={r.reps} onChange={e => updateRow(ex.name, r.id, 'reps', e.target.value)}/><button className="setTick" onClick={() => toggleSet(ex.name, r.id)}>✓</button></div>)}
          <button className="ghost" onClick={() => addSet(ex)}>＋ Add Set</button>
        </section> })()}
      </>}

      {tab === 'runs' && <>{plan.runs.map(run => { const done = runs.some(r => r.title === run.title && r.date === todayIso()); const draft = runDrafts[run.title] || {}; return <section key={run.title} className={`card runCard ${done ? 'complete' : ''}`}><div className="runTop"><ExerciseGraphic type="ski"/><div><h2>{run.title}</h2><p>{run.target}</p></div>{done && <span className="doneIcon">✓</span>}</div><label>Distance<input placeholder="e.g. 10.25" value={draft.distance || ''} onChange={e => setRunDrafts(d => ({ ...d, [run.title]: { ...draft, distance: e.target.value } }))}/><span>km</span></label><label>Time<input placeholder="e.g. 52:18" value={draft.time || ''} onChange={e => setRunDrafts(d => ({ ...d, [run.title]: { ...draft, time: e.target.value } }))}/><span>mm:ss</span></label><div className="runActions"><button className="primary" onClick={() => saveRun(run)}> Save Run</button>{done && <button className="danger" onClick={() => undoRun(run.title)}> Mark as not done</button>}</div></section> })}</>}

      {tab === 'week' && <section className="card"><h2>Week View</h2><p className="muted">What you have done this week.</p>{weekDays().map(d => { const daySessions = sessions.filter(s => s.date === d); const dayRuns = runs.filter(r => r.date === d); const completed = daySessions.length || dayRuns.length; return <div className={`weekRow ${completed ? 'complete' : ''}`} key={d}><div><b>{formatDate(d)}</b><p>{[...daySessions.map(s => s.workout), ...dayRuns.map(r => `${r.title}${r.distance ? ` · ${r.distance}km` : ''}`)].join(', ') || 'No log yet'}</p></div><span>{completed ? '✓' : '○'}</span></div> })}</section>}

      {tab === 'progress' && <section className="card"><h2>Progress</h2><div className="progressGrid"><div><small>Saved workouts</small><b>{sessions.length}</b></div><div><small>Runs</small><b>{runs.length}</b></div><div><small>Total volume</small><b>{sessions.reduce((s,x)=>s+Number(x.volume||0),0)}kg</b></div><div><small>Today</small><b>{stats.sets} sets</b></div></div><button className="danger wide" onClick={() => { if(confirm('Delete all saved logs?')) { setSessions([]); setRuns([]); writeStorage([], []); }}}> Clear saved logs</button></section>}
    </main>
    <RestTimer timer={timer} setTimer={setTimer}/>
    <nav className="bottom"><button className={tab==='workout'?'active':''} onClick={()=>setTab('workout')}>Workout</button><button className={tab==='week'?'active':''} onClick={()=>setTab('week')}>Week</button><button className={tab==='runs'?'active':''} onClick={()=>setTab('runs')}>Runs</button><button className={tab==='progress'?'active':''} onClick={()=>setTab('progress')}>Progress</button><button>More</button></nav>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
