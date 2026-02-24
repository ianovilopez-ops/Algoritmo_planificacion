import { useState, useRef, useCallback, useEffect } from 'react';
import { computeSchedule, generateRandomProcesses, computeAverageStats, ALGO_META } from '../engine/scheduler';

const SPEED_MAP = { slow: 1200, normal: 600, fast: 200, turbo: 50 };

export function useScheduler() {
  const [processes, setProcesses] = useState(() => generateRandomProcesses(5));
  const [algo, setAlgo]           = useState('FCFS');    // default: FIFO
  const [quantum, setQuantum]     = useState(2);
  const [speed, setSpeed]         = useState('normal');
  const [status, setStatus]       = useState('idle');    // idle | running | paused | done
  const [currentFrame, setCurrentFrame] = useState(null);
  const [frameIndex, setFrameIndex]     = useState(0);
  const [schedule, setSchedule]         = useState(null);
  const [ganttBlocks, setGanttBlocks]   = useState([]);
  const [stats, setStats]               = useState(null);
  const [log, setLog]                   = useState([]);

  const timerRef    = useRef(null);
  const framesRef   = useRef([]);
  const frameIdxRef = useRef(0);
  const pausedRef   = useRef(false);
  const speedRef    = useRef(speed);

  useEffect(() => { speedRef.current = speed; }, [speed]);

  const addLog = useCallback((msg, type = 'info') => {
    setLog(prev => [...prev.slice(-59), { msg, type, id: Date.now() + Math.random() }]);
  }, []);

  const buildGantt = useCallback((frames) => {
    const blocks = [];
    frames.forEach(f => {
      if (blocks.length > 0 && blocks[blocks.length - 1].pid === f.running) {
        blocks[blocks.length - 1].duration++;
      } else {
        blocks.push({ pid: f.running, duration: 1, tick: f.tick });
      }
    });
    setGanttBlocks(blocks);
  }, []);

  const runStep = useCallback(() => {
    if (pausedRef.current) {
      timerRef.current = setTimeout(runStep, 100);
      return;
    }
    const idx    = frameIdxRef.current;
    const frames = framesRef.current;

    if (idx >= frames.length) {
      setStatus('done');
      addLog('> SIMULACIÓN COMPLETADA ✓', 'success');
      return;
    }

    const frame = frames[idx];
    setCurrentFrame(frame);
    setFrameIndex(idx);
    frameIdxRef.current = idx + 1;

    if (frame.newArrivals?.length > 0)
      addLog(`T=${frame.tick}: LLEGA ${frame.newArrivals.join(', ')} → cola`, 'arrive');
    if (frame.running)
      addLog(`T=${frame.tick}: CPU ← ${frame.running}  cola:[${frame.ready.join(',') || '—'}]`, 'run');
    else
      addLog(`T=${frame.tick}: CPU IDLE`, 'idle');

    timerRef.current = setTimeout(runStep, SPEED_MAP[speedRef.current] || 600);
  }, [addLog]);

  const start = useCallback(() => {
    clearTimeout(timerRef.current);
    pausedRef.current = false;

    const result = computeSchedule(processes, algo, quantum);
    framesRef.current   = result.frames;
    frameIdxRef.current = 0;

    setSchedule(result);
    setCurrentFrame(null);
    setFrameIndex(0);
    setStatus('running');
    setStats(null);
    buildGantt(result.frames);

    addLog(`> INICIANDO: ${ALGO_META[algo].full}`, 'highlight');
    addLog(`> ${processes.length} procesos | quantum=${quantum}`, 'info');

    setTimeout(runStep, 150);
  }, [processes, algo, quantum, runStep, addLog, buildGantt]);

  const pause = useCallback(() => {
    pausedRef.current = !pausedRef.current;
    setStatus(s => s === 'paused' ? 'running' : 'paused');
    addLog(pausedRef.current ? '> PAUSADO' : '> REANUDADO', 'warn');
  }, [addLog]);

  const reset = useCallback(() => {
    clearTimeout(timerRef.current);
    pausedRef.current   = false;
    framesRef.current   = [];
    frameIdxRef.current = 0;
    setStatus('idle');
    setCurrentFrame(null);
    setFrameIndex(0);
    setSchedule(null);
    setGanttBlocks([]);
    setStats(null);
    addLog('> REINICIADO', 'warn');
  }, [addLog]);

  const randomize = useCallback((n) => {
    reset();
    const p = generateRandomProcesses(n || processes.length);
    setProcesses(p);
    addLog(`> ${p.length} procesos generados aleatoriamente`, 'arrive');
  }, [reset, processes.length]);

  const step = useCallback(() => {
    if (status === 'idle') {
      const result = computeSchedule(processes, algo, quantum);
      framesRef.current   = result.frames;
      frameIdxRef.current = 0;
      setSchedule(result);
      buildGantt(result.frames);
      setStatus('paused');
      pausedRef.current = true;
    }
    const idx    = frameIdxRef.current;
    const frames = framesRef.current;
    if (idx >= frames.length) { setStatus('done'); return; }

    const frame = frames[idx];
    setCurrentFrame(frame);
    setFrameIndex(idx);
    frameIdxRef.current = idx + 1;

    if (frame.running) addLog(`T=${frame.tick}: CPU ← ${frame.running}`, 'run');
    else               addLog(`T=${frame.tick}: IDLE`, 'idle');

    if (frameIdxRef.current >= frames.length) setStatus('done');
  }, [status, processes, algo, quantum, addLog, buildGantt]);

  // Calcular estadísticas al terminar
  useEffect(() => {
    if (status === 'done' && schedule) {
      setStats(computeAverageStats(schedule.stats));
    }
  }, [status, schedule]);

  return {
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
    get totalFrames() { return framesRef.current.length; },
  };
}
