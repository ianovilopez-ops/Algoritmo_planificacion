import { useState, useCallback } from 'react';
import { useScheduler } from './hooks/useScheduler';
import { ALGO_META, generateRandomProcesses, computeAverageStats, computeSchedule } from './engine/scheduler';
import PixiArena from './components/PixiArena';
import { QueuePanel, CPUPanel } from './components/ProcessQueue';
import GanttChart from './components/GanttChart';
import AlgoInfoPanel from './components/AlgoInfoPanel';
import styles from './App.module.css';

// ── Los 5 algoritmos requeridos en orden ──────
const ALGO_ORDER = [
  { key: 'PRIORITY', label: 'Por Prioridad',       letra: 'A' },
  { key: 'SJF',      label: 'Trabajo más Corto',   letra: 'B' },
  { key: 'FCFS',     label: 'FIFO',                letra: 'C' },
  { key: 'RR',       label: 'Round Robin',          letra: 'D' },
  { key: 'POLICY',   label: 'Por Política',         letra: 'E' },
];

export default function App() {
  const {
    processes, setProcesses,
    algo, setAlgo,
    quantum, setQuantum,
    speed, setSpeed,
    status,
    currentFrame,
    frameIndex,
    schedule,
    ganttBlocks,
    stats,
    log,
    start, pause, reset, randomize, step,
    totalFrames,
  } = useScheduler();

  const [activeTab, setActiveTab]     = useState('arena');
  const [welcome, setWelcome]         = useState(true);
  const [procCount, setProcCount]     = useState(5);
  const [notification, setNotification] = useState(null);
  const [compareResults, setCompareResults] = useState(null);

  const notify = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleStart = () => {
    if (status === 'running') return;
    start();
    notify(`Iniciando ${ALGO_META[algo].name}`, 'success');
  };

  const handleAlgoSelect = (a) => {
    setAlgo(a);
    reset();
    notify(`${ALGO_META[a].letra}) ${ALGO_META[a].name}`, 'info');
  };

  const handleRandomize = () => {
    randomize(procCount);
    notify(`${procCount} procesos generados`, 'info');
  };

  const handleCompare = () => {
    const results = ALGO_ORDER.map(({ key }) => {
      const { frames, stats: s } = computeSchedule(processes, key, quantum);
      const avg = computeAverageStats(s);
      const busy = frames.filter(f => f.running).length;
      return {
        algo:    key,
        color:   ALGO_META[key].color,
        name:    ALGO_META[key].name,
        letra:   ALGO_META[key].letra,
        ...avg,
        cpuUtil: frames.length > 0 ? Math.round((busy / frames.length) * 100) : 0,
        ticks:   frames.length,
      };
    });
    setCompareResults(results);
    setActiveTab('compare');
    notify('Comparativa generada ✓', 'success');
  };

  const runningPid = currentFrame?.running || null;
  const readyPids  = currentFrame?.ready   || [];
  const donePids   = currentFrame?.done    || [];

  const avgStats    = stats || (schedule ? computeAverageStats(schedule.stats) : null);
  const busyFrames  = schedule?.frames?.filter(f => f.running).length || 0;
  const cpuUtil     = totalFrames > 0 ? Math.round((busyFrames / totalFrames) * 100) : 0;

  if (welcome) return <WelcomeScreen onEnter={() => setWelcome(false)} />;

  return (
    <div className={styles.app}>
      {/* ── HEADER ── */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.logo}>
            <span className={styles.logoCpu}>CPU</span>
            <span className={styles.logoOs}>OS</span>
          </div>
          <div>
            <div className={styles.headerTitle}>SCHEDULER ARENA</div>
            <div className={styles.headerSub}>VISUALIZADOR DE ALGORITMOS DE PLANIFICACIÓN</div>
          </div>
        </div>

        <nav className={styles.nav}>
          {[
            { id: 'arena',   label: '⬡ ARENA'    },
            { id: 'timeline',label: '◈ TIMELINE'  },
            { id: 'compare', label: '⊞ COMPARAR'  },
          ].map(t => (
            <button key={t.id}
              className={`${styles.navBtn} ${activeTab === t.id ? styles.navActive : ''}`}
              onClick={() => setActiveTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        <div className={styles.headerRight}>
          <div className={`${styles.statusDot} ${styles['s_' + status]}`} />
          <span className={styles.statusText}>{status.toUpperCase()}</span>
        </div>
      </header>

      <div className={styles.body}>
        {/* ── SIDEBAR IZQUIERDO: info de algoritmos ── */}
        <aside className={styles.sidebar}>
          <AlgoInfoPanel algo={algo} onSelect={handleAlgoSelect} currentAlgo={algo} />
        </aside>

        {/* ── ÁREA CENTRAL ── */}
        <main className={styles.main}>
          {activeTab === 'arena' && (
            <ArenaView
              processes={processes}
              currentFrame={currentFrame}
              runningPid={runningPid}
              readyPids={readyPids}
              donePids={donePids}
              ganttBlocks={ganttBlocks}
              avgStats={avgStats}
              cpuUtil={cpuUtil}
              totalFrames={totalFrames}
              frameIndex={frameIndex}
            />
          )}
          {activeTab === 'timeline' && (
            <TimelineView
              processes={processes}
              schedule={schedule}
              currentFrame={currentFrame}
              frameIndex={frameIndex}
              algo={algo}
              status={status}
              ganttBlocks={ganttBlocks}
            />
          )}
          {activeTab === 'compare' && (
            <CompareView results={compareResults} processes={processes} />
          )}
        </main>

        {/* ── PANEL DERECHO: controles ── */}
        <aside className={styles.rightPanel}>
          <ControlPanel
            processes={processes}
            setProcesses={setProcesses}
            procCount={procCount}
            setProcCount={setProcCount}
            algo={algo}
            onAlgoSelect={handleAlgoSelect}
            quantum={quantum}
            setQuantum={setQuantum}
            speed={speed}
            setSpeed={setSpeed}
            status={status}
            onStart={handleStart}
            onPause={pause}
            onReset={reset}
            onRandomize={handleRandomize}
            onStep={step}
            onCompare={handleCompare}
            log={log}
            avgStats={avgStats}
            cpuUtil={cpuUtil}
            frameIndex={frameIndex}
            totalFrames={totalFrames}
          />
        </aside>
      </div>

      {notification && (
        <div className={`${styles.notification} ${styles['n_' + notification.type]}`}>
          {notification.msg}
        </div>
      )}
    </div>
  );
}

// ── ARENA VIEW ──────────────────────────────────────────────
function ArenaView({ processes, currentFrame, runningPid, readyPids, donePids, ganttBlocks, avgStats, cpuUtil, totalFrames, frameIndex }) {
  return (
    <div className={styles.arenaView}>
      <div className={styles.queues}>
        <QueuePanel
          title="LISTOS"
          pids={readyPids}
          processes={processes}
          accentColor="#00eeff"
          emptyMsg="— sin procesos —"
        />
        <CPUPanel
          runningPid={runningPid}
          processes={processes}
          tick={currentFrame?.tick}
        />
        <QueuePanel
          title="TERMINADOS"
          pids={donePids}
          processes={processes}
          accentColor="#aaff00"
          emptyMsg="— ninguno aún —"
        />
      </div>
      <div className={styles.ganttRow}>
        <div style={{ flex: 1 }}>
          <GanttChart
            blocks={ganttBlocks}
            processes={processes}
            currentTick={currentFrame?.tick}
            totalTicks={totalFrames}
          />
        </div>
        <StatsBar avgStats={avgStats} cpuUtil={cpuUtil} totalFrames={totalFrames} frameIndex={frameIndex} />
      </div>
    </div>
  );
}

// ── TIMELINE VIEW ───────────────────────────────────────────
function TimelineView({ processes, schedule, currentFrame, frameIndex, algo, status, ganttBlocks }) {
  return (
    <div className={styles.timelineView}>
      <PixiArena
        processes={processes}
        schedule={schedule}
        currentFrame={currentFrame}
        frameIndex={frameIndex}
        algo={algo}
        status={status}
      />
      <div className={styles.timelineGantt}>
        <GanttChart
          blocks={ganttBlocks}
          processes={processes}
          currentTick={currentFrame?.tick}
          totalTicks={schedule?.frames?.length}
        />
      </div>
    </div>
  );
}

// ── COMPARE VIEW ────────────────────────────────────────────
function CompareView({ results, processes }) {
  if (!results) {
    return (
      <div className={styles.compareEmpty}>
        <div className={styles.compareEmptyIcon}>⊞</div>
        <div>Presiona <strong style={{ color: '#aaff00' }}>COMPARAR</strong> en el panel de control</div>
        <div style={{ fontSize: 12, color: '#3a5a90', marginTop: 8 }}>
          Se ejecutarán los 5 algoritmos con los procesos actuales
        </div>
      </div>
    );
  }

  const metrics = [
    { key: 'avgWait',       label: 'ESPERA PROM',     unit: 'u',  lower: true  },
    { key: 'avgTurnaround', label: 'TURNAROUND PROM', unit: 'u',  lower: true  },
    { key: 'avgResponse',   label: 'RESPUESTA PROM',  unit: 'u',  lower: true  },
    { key: 'cpuUtil',       label: 'USO CPU',          unit: '%',  lower: false },
    { key: 'ticks',         label: 'TICKS TOTALES',   unit: '',   lower: true  },
  ];

  return (
    <div className={styles.compareView}>
      <div className={styles.compareTitle}>
        <span style={{ color: '#00eeff', fontFamily: 'Orbitron', fontSize: 14, letterSpacing: 3 }}>
          COMPARATIVA — 5 ALGORITMOS
        </span>
        <span style={{ color: '#3a5a90', fontFamily: 'Share Tech Mono', fontSize: 10 }}>
          {processes.length} PROCESOS — MISMA CARGA DE TRABAJO
        </span>
      </div>

      <div className={styles.compareTable}>
        <table>
          <thead>
            <tr>
              <th>ALGORITMO</th>
              {metrics.map(m => <th key={m.key}>{m.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {results.map(r => {
              const meta = ALGO_META[r.algo];
              return (
                <tr key={r.algo}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{
                        fontFamily: 'Orbitron', fontSize: 11, color: r.color,
                        border: `1px solid ${r.color}44`, padding: '2px 7px',
                      }}>{r.letra}</span>
                      <div>
                        <div style={{ fontFamily: 'Orbitron', fontSize: 11, color: r.color }}>{r.name}</div>
                        <div style={{ fontFamily: 'Share Tech Mono', fontSize: 9, color: '#3a5a90', marginTop: 2 }}>
                          {meta?.preemptive ? 'EXPROPIATIVO' : 'NO-EXPROPIATIVO'}
                        </div>
                      </div>
                    </div>
                  </td>
                  {metrics.map(m => {
                    const vals   = results.map(x => x[m.key]);
                    const best   = m.lower ? Math.min(...vals) : Math.max(...vals);
                    const worst  = m.lower ? Math.max(...vals) : Math.min(...vals);
                    const isBest = r[m.key] === best;
                    const isWorst= r[m.key] === worst && r[m.key] !== best;
                    return (
                      <td key={m.key} style={{
                        color:       isBest ? '#aaff00' : isWorst ? '#ff0055' : '#7090d0',
                        fontFamily:  'Orbitron',
                        fontSize:    12,
                        fontWeight:  isBest ? '700' : '400',
                      }}>
                        {typeof r[m.key] === 'number'
                          ? r[m.key].toFixed(m.unit === '%' || m.unit === '' ? 0 : 2)
                          : '—'}
                        {m.unit}
                        {isBest && <span style={{ marginLeft: 4, fontSize: 10, color: '#aaff00' }}>★</span>}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Gráficas de barras */}
      <div className={styles.compareCharts}>
        {metrics.slice(0, 4).map(m => (
          <div key={m.key} className={styles.chartBlock}>
            <div className={styles.chartTitle}>{m.label} {m.unit && `(${m.unit})`}</div>
            <div className={styles.bars}>
              {results.map(r => {
                const maxVal = Math.max(...results.map(x => x[m.key]));
                const pct    = maxVal > 0 ? (r[m.key] / maxVal) * 100 : 0;
                return (
                  <div key={r.algo} className={styles.barRow}>
                    <span className={styles.barLabel} style={{ color: r.color }}>{r.letra}</span>
                    <div className={styles.barTrack}>
                      <div className={styles.barFill} style={{
                        width:      `${pct}%`,
                        background: r.color + '66',
                        boxShadow:  `0 0 8px ${r.color}44`,
                        borderRight:`2px solid ${r.color}`,
                      }} />
                    </div>
                    <span className={styles.barVal} style={{ color: r.color }}>
                      {r[m.key].toFixed(m.unit === '%' || m.unit === '' ? 0 : 1)}{m.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── STATS BAR ───────────────────────────────────────────────
function StatsBar({ avgStats, cpuUtil, totalFrames, frameIndex }) {
  const s = avgStats;
  return (
    <div className={styles.statsBar}>
      {[
        { label: 'ESPERA PROM',  val: s ? s.avgWait.toFixed(2) + 'u' : '—',       color: '#00eeff' },
        { label: 'TURNAROUND',   val: s ? s.avgTurnaround.toFixed(2) + 'u' : '—',  color: '#ff0055' },
        { label: 'RESPUESTA',    val: s ? s.avgResponse.toFixed(2) + 'u' : '—',    color: '#aaff00' },
        { label: 'USO CPU',      val: cpuUtil + '%',                                color: '#ffaa00' },
        { label: 'PROGRESO',     val: `${frameIndex}/${totalFrames}`,               color: '#aa44ff' },
      ].map(item => (
        <div key={item.label} className={styles.statItem}>
          <span className={styles.statLabel}>{item.label}</span>
          <span className={styles.statVal} style={{ color: item.color }}>{item.val}</span>
        </div>
      ))}
    </div>
  );
}

// ── CONTROL PANEL ───────────────────────────────────────────
function ControlPanel({
  processes, setProcesses, procCount, setProcCount,
  algo, onAlgoSelect, quantum, setQuantum, speed, setSpeed,
  status, onStart, onPause, onReset, onRandomize, onStep, onCompare,
  log, avgStats, cpuUtil, frameIndex, totalFrames,
}) {
  const handleProcEdit = (i, field, val) => {
    const updated = [...processes];
    updated[i] = { ...updated[i], [field]: isNaN(+val) ? val : +val };
    setProcesses(updated);
  };

  return (
    <div className={styles.controlPanel}>

      {/* Selector de algoritmo */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>// ALGORITMO</div>
        <div className={styles.algoList}>
          {ALGO_ORDER.map(({ key, label, letra }) => (
            <button
              key={key}
              className={`${styles.algoBtn} ${algo === key ? styles.algoBtnActive : ''}`}
              style={{ '--ac': ALGO_META[key].color }}
              onClick={() => onAlgoSelect(key)}
            >
              <span className={styles.algoLetra}>{letra}</span>
              <span className={styles.algoLabel}>{label}</span>
              {ALGO_META[key].preemptive && <span className={styles.algoTag}>EXP</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Controles de simulación */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>// CONTROL</div>
        <div className={styles.btnGrid}>
          <button className={`${styles.btn} ${styles.btnGreen}`}
            onClick={onStart} disabled={status === 'running'}>
            ▶ INICIAR
          </button>
          <button className={`${styles.btn} ${styles.btnYellow}`}
            onClick={onPause} disabled={status === 'idle' || status === 'done'}>
            {status === 'paused' ? '▶ REANUDAR' : '⏸ PAUSA'}
          </button>
          <button className={`${styles.btn} ${styles.btnRed}`} onClick={onReset}>
            ↺ RESET
          </button>
          <button className={`${styles.btn} ${styles.btnBlue}`} onClick={onStep}>
            ⏭ PASO
          </button>
        </div>
        <div className={styles.btnRow}>
          <button className={`${styles.btn} ${styles.btnPurple}`} style={{ flex:1 }} onClick={onRandomize}>
            ⚄ RANDOM
          </button>
          <button className={`${styles.btn} ${styles.btnCyan}`} style={{ flex:1 }} onClick={onCompare}>
            ⊞ COMPARAR
          </button>
        </div>
      </div>

      {/* Velocidad */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>// VELOCIDAD</div>
        <div className={styles.speedBtns}>
          {[['slow','0.5x'],['normal','1x'],['fast','2.5x'],['turbo','MAX']].map(([k,l]) => (
            <button key={k}
              className={`${styles.speedBtn} ${speed===k ? styles.speedActive:''}`}
              onClick={() => setSpeed(k)}>{l}</button>
          ))}
        </div>
      </div>

      {/* Quantum — solo visible en RR y POLICY */}
      {(algo === 'RR' || algo === 'POLICY') && (
        <div className={styles.section}>
          <div className={styles.sectionLabel}>
            // QUANTUM {algo === 'POLICY' ? '(cola interactiva)' : ''}
          </div>
          <div className={styles.sliderRow}>
            <input type="range" min="1" max="8" value={quantum}
              onChange={e => setQuantum(+e.target.value)} className={styles.slider} />
            <span className={styles.sliderVal}>{quantum}</span>
          </div>
        </div>
      )}

      {/* Nº de procesos */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>// Nº PROCESOS</div>
        <div className={styles.sliderRow}>
          <input type="range" min="2" max="8" value={procCount}
            onChange={e => setProcCount(+e.target.value)} className={styles.slider} />
          <span className={styles.sliderVal}>{procCount}</span>
        </div>
      </div>

      {/* Tabla de procesos */}
      <div className={styles.section} style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column' }}>
        <div className={styles.sectionLabel}>// PROCESOS (editable)</div>
        <div className={styles.procTable}>
          <table>
            <thead>
              <tr>
                <th>PID</th>
                <th>LLEGA</th>
                <th>BURST</th>
                <th>PRIO</th>
              </tr>
            </thead>
            <tbody>
              {processes.map((p, i) => (
                <tr key={p.id}>
                  <td>
                    <span style={{ color: p.color, fontFamily: 'Orbitron', fontSize: 11 }}>{p.id}</span>
                  </td>
                  <td>
                    <input type="number" min="0" max="15" value={p.arrival}
                      onChange={e => handleProcEdit(i, 'arrival', e.target.value)}
                      className={styles.numInput} />
                  </td>
                  <td>
                    <input type="number" min="1" max="15" value={p.burst}
                      onChange={e => handleProcEdit(i, 'burst', e.target.value)}
                      className={styles.numInput} />
                  </td>
                  <td>
                    <input type="number" min="1" max="5" value={p.priority}
                      onChange={e => handleProcEdit(i, 'priority', e.target.value)}
                      className={styles.numInput} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log del sistema */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>// LOG</div>
        <div className={styles.logBox}>
          {log.slice(-30).map(entry => (
            <div key={entry.id} className={`${styles.logEntry} ${styles['log_' + entry.type]}`}>
              {entry.msg}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── WELCOME ─────────────────────────────────────────────────
function WelcomeScreen({ onEnter }) {
  return (
    <div className={styles.welcome}>
      <div className={styles.welcomeGrid} />
      <div className={styles.welcomeContent}>
        <div className={styles.welcomeLogo}>CPU<span>OS</span></div>
        <div className={styles.welcomeTagline}>SCHEDULER ARENA</div>
        <div className={styles.welcomeSub}>
          Visualizador interactivo de algoritmos de planificación de CPU
        </div>
        <div className={styles.welcomeAlgos}>
          {ALGO_ORDER.map(({ key, label, letra }) => (
            <span key={key} className={styles.welcomeAlgo}
              style={{ color: ALGO_META[key].color, borderColor: ALGO_META[key].color + '44' }}>
              <strong>{letra})</strong> {label}
            </span>
          ))}
        </div>
        <button className={styles.welcomeBtn} onClick={onEnter}>
          INICIAR SISTEMA
        </button>
        <div className={styles.welcomeHint}>
          <span className={styles.blinkCursor}>_</span>&nbsp; SISTEMAS OPERATIVOS — v2.0
        </div>
      </div>
    </div>
  );
}
