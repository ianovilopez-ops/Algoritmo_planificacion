// ─────────────────────────────────────────────
//  CPU Scheduling Engine — 5 Algoritmos:
//  A) Por Prioridad
//  B) Trabajo más Corto Primero (SJF)
//  C) FIFO (FCFS)
//  D) Round Robin
//  E) Por Política (Multinivel / Multilevel Queue)
// ─────────────────────────────────────────────

export const ALGO_META = {
  PRIORITY: {
    name: 'Por Prioridad',
    full: 'Planificación por Prioridad',
    letra: 'A',
    description:
      'Cada proceso tiene asignado un número de prioridad (1 = más alta, 5 = más baja). ' +
      'La CPU siempre se asigna al proceso con mayor prioridad disponible en la cola de listos. ' +
      'Los procesos de igual prioridad se atienden en orden FIFO. ' +
      'Problema principal: inanición (starvation) — procesos de baja prioridad pueden esperar indefinidamente. ' +
      'La solución clásica es el "envejecimiento" (aging): aumentar la prioridad con el tiempo de espera.',
    preemptive: false,
    pros: [
      'Procesos críticos siempre pasan primero',
      'Control fino del orden de ejecución',
      'Ideal para sistemas con distintas clases de servicio',
    ],
    cons: [
      'Inanición de procesos de baja prioridad',
      'Asignar prioridades correctamente es difícil',
      'No garantiza equidad entre procesos',
    ],
    complexity: 'O(n) por decisión',
    ideal: 'Sistemas de tiempo real, servidores con clases de servicio, sistemas embebidos',
    color: '#ffaa00',
  },

  SJF: {
    name: 'Trabajo más Corto',
    full: 'Trabajo más Corto Primero (SJF)',
    letra: 'B',
    description:
      'Selecciona siempre el proceso con el menor tiempo de ráfaga (burst time) ' +
      'entre todos los que han llegado y están en la cola de listos. ' +
      'Demostrado como óptimo en tiempo de espera promedio para el caso no-expropiativo. ' +
      'El gran problema práctico: necesita conocer el burst time de antemano, ' +
      'lo cual no es posible en sistemas reales sin estimaciones (como la media exponencial).',
    preemptive: false,
    pros: [
      'Tiempo de espera promedio óptimo (no-expropiativo)',
      'Maximiza el throughput del sistema',
      'Favorece trabajos cortos y frecuentes',
    ],
    cons: [
      'Inanición severa de procesos largos',
      'Requiere conocer burst time a priori',
      'No apto para sistemas interactivos en tiempo real',
    ],
    complexity: 'O(n log n) por reordenamiento',
    ideal: 'Sistemas batch donde el tiempo de ejecución es conocido o estimable',
    color: '#ff0055',
  },

  FCFS: {
    name: 'FIFO',
    full: 'FIFO — First In, First Out',
    letra: 'C',
    description:
      'El primero en llegar es el primero en ser atendido. Los procesos se encolan ' +
      'estrictamente en orden de llegada y se ejecutan hasta completarse sin interrupciones. ' +
      'Es el más simple de todos los algoritmos de planificación. ' +
      '"Efecto convoy": si el primer proceso es muy largo, todos los demás esperan aunque sean cortos, ' +
      'lo que dispara el tiempo de espera promedio del sistema.',
    preemptive: false,
    pros: [
      'Sin inanición — todos los procesos eventualmente ejecutan',
      'Implementación trivial con una cola simple',
      'Justo en orden de llegada — predecible y determinista',
    ],
    cons: [
      'Efecto convoy — procesos cortos atrapados tras procesos largos',
      'Tiempo de espera promedio muy alto con cargas mixtas',
      'Ineficiente con mezcla de procesos cortos y largos',
    ],
    complexity: 'O(1) por decisión — O(n) total',
    ideal: 'Impresión de documentos, colas de trabajo batch, sistemas simples',
    color: '#00eeff',
  },

  RR: {
    name: 'Round Robin',
    full: 'Round Robin (Turno rotativo)',
    letra: 'D',
    description:
      'Cada proceso recibe un quantum fijo de tiempo de CPU (configurable). ' +
      'Al agotar su quantum, el proceso es interrumpido y regresa al final de la cola circular. ' +
      'Es el algoritmo base de todos los sistemas de tiempo compartido modernos. ' +
      'El quantum es crítico: quantum muy pequeño genera mucho overhead por context switch; ' +
      'quantum muy grande hace que se comporte como FIFO. Rango típico: 10–100 ms en la práctica.',
    preemptive: true,
    pros: [
      'Equitativo — todos los procesos reciben igual tiempo de CPU',
      'Sin inanición garantizado',
      'Buen tiempo de respuesta para procesos interactivos',
    ],
    cons: [
      'Overhead por cambios de contexto frecuentes',
      'Rendimiento muy dependiente del tamaño del quantum',
      'Turnaround alto para procesos largos',
    ],
    complexity: 'O(1) por decisión de planificación',
    ideal: 'Sistemas de tiempo compartido, servidores web, SO de propósito general',
    color: '#aaff00',
  },

  POLICY: {
    name: 'Por Política',
    full: 'Por Política — Colas Multinivel',
    letra: 'E',
    description:
      'También llamada planificación por colas multinivel (Multilevel Queue Scheduling). ' +
      'Los procesos se clasifican en categorías y cada una tiene su propia cola con su propio algoritmo. ' +
      '▸ Cola A (prioridad 1-2): procesos interactivos → RR quantum corto (2). ' +
      '▸ Cola B (prioridad 3): procesos normales → RR quantum medio (4). ' +
      '▸ Cola C (prioridad 4-5): procesos batch → FIFO sin límite. ' +
      'La CPU siempre atiende la cola de mayor nivel antes que las inferiores.',
    preemptive: true,
    pros: [
      'Optimizado para distintos tipos de procesos simultáneamente',
      'Combina las ventajas de múltiples algoritmos',
      'Refleja cómo funcionan los sistemas operativos reales',
    ],
    cons: [
      'Inanición posible en colas de baja prioridad',
      'Complejo de configurar y ajustar',
      'Clasificación incorrecta reduce eficiencia',
    ],
    complexity: 'O(k·n) donde k = número de colas',
    ideal: 'Linux CFS, Windows, macOS — todos usan variantes de este enfoque',
    color: '#aa44ff',
  },
};

// ─────────────────────────────────────────────
//  Helpers internos
// ─────────────────────────────────────────────

function cloneProcs(procs) {
  return procs.map(p => ({ ...p, remaining: p.burst, startTime: undefined, finishTime: undefined }));
}

function makeFrame(tick, running, ready, done, newArrivals = []) {
  return {
    tick,
    running: running ? running.id : null,
    ready:   ready.map(p => p.id),
    done:    done.map(p => p.id),
    newArrivals,
  };
}

function calcStats(procs) {
  return procs.map(p => ({
    id:          p.id,
    arrival:     p.arrival,
    burst:       p.burst,
    startTime:   p.startTime  ?? 0,
    finishTime:  p.finishTime ?? 0,
    turnaround:  (p.finishTime ?? 0) - p.arrival,
    wait:        (p.finishTime ?? 0) - p.arrival - p.burst,
    response:    (p.startTime  ?? 0) - p.arrival,
  }));
}

function getMaxTime(procs) {
  const totalBurst = procs.reduce((s, p) => s + p.burst, 0);
  const maxArrival = procs.length > 0 ? Math.max(...procs.map(p => p.arrival)) : 0;
  return totalBurst + maxArrival + 10;
}

// ─────────────────────────────────────────────
//  Dispatch principal
// ─────────────────────────────────────────────

export function computeSchedule(procs, algo, quantum = 2) {
  const cp = cloneProcs(procs);
  switch (algo) {
    case 'PRIORITY': return schedulePriority(cp);
    case 'SJF':      return scheduleSJF(cp);
    case 'FCFS':     return scheduleFCFS(cp);
    case 'RR':       return scheduleRR(cp, quantum);
    case 'POLICY':   return schedulePolicy(cp);
    default:         return scheduleFCFS(cp);
  }
}

// ─────────────────────────────────────────────
//  A) POR PRIORIDAD (no-expropiativo)
// ─────────────────────────────────────────────
function schedulePriority(procs) {
  const frames   = [];
  const done     = [];
  const readyQ   = [];
  let notArrived = [...procs].sort((a, b) => a.arrival - b.arrival);
  let current    = null;
  const max      = getMaxTime(procs);

  for (let t = 0; t < max; t++) {
    const arrivals = notArrived.filter(p => p.arrival <= t);
    arrivals.forEach(p => readyQ.push(p));
    notArrived = notArrived.filter(p => p.arrival > t);

    if (done.length === procs.length) break;

    if (!current) {
      readyQ.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);
      current = readyQ.shift() || null;
    }

    if (current) {
      if (current.startTime === undefined) current.startTime = t;
      current.remaining--;
      if (current.remaining <= 0) {
        current.finishTime = t + 1;
        done.push(current);
        current = null;
      }
    }

    frames.push(makeFrame(t, current, [...readyQ], done, arrivals.map(p => p.id)));
  }

  return { frames, stats: calcStats(procs) };
}

// ─────────────────────────────────────────────
//  B) SJF — TRABAJO MÁS CORTO PRIMERO (no-expropiativo)
// ─────────────────────────────────────────────
function scheduleSJF(procs) {
  const frames   = [];
  const done     = [];
  const readyQ   = [];
  let notArrived = [...procs].sort((a, b) => a.arrival - b.arrival);
  let current    = null;
  const max      = getMaxTime(procs);

  for (let t = 0; t < max; t++) {
    const arrivals = notArrived.filter(p => p.arrival <= t);
    arrivals.forEach(p => readyQ.push(p));
    notArrived = notArrived.filter(p => p.arrival > t);

    if (done.length === procs.length) break;

    if (!current) {
      readyQ.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
      current = readyQ.shift() || null;
    }

    if (current) {
      if (current.startTime === undefined) current.startTime = t;
      current.remaining--;
      if (current.remaining <= 0) {
        current.finishTime = t + 1;
        done.push(current);
        current = null;
      }
    }

    frames.push(makeFrame(t, current, [...readyQ], done, arrivals.map(p => p.id)));
  }

  return { frames, stats: calcStats(procs) };
}

// ─────────────────────────────────────────────
//  C) FIFO / FCFS
// ─────────────────────────────────────────────
function scheduleFCFS(procs) {
  const frames   = [];
  const done     = [];
  const readyQ   = [];
  let notArrived = [...procs].sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
  const max      = getMaxTime(procs);

  for (let t = 0; t < max; t++) {
    const arrivals = notArrived.filter(p => p.arrival <= t);
    arrivals.forEach(p => readyQ.push(p));
    notArrived = notArrived.filter(p => p.arrival > t);

    if (done.length === procs.length) break;

    const running = readyQ[0] || null;
    if (running) {
      if (running.startTime === undefined) running.startTime = t;
      running.remaining--;
      if (running.remaining <= 0) {
        running.finishTime = t + 1;
        done.push(readyQ.shift());
      }
    }

    frames.push(makeFrame(
      t,
      running,
      readyQ.slice(running && readyQ[0] === running ? 1 : 0),
      done,
      arrivals.map(p => p.id)
    ));
  }

  return { frames, stats: calcStats(procs) };
}

// ─────────────────────────────────────────────
//  D) ROUND ROBIN
// ─────────────────────────────────────────────
function scheduleRR(procs, quantum) {
  const frames   = [];
  const done     = [];
  const readyQ   = [];
  let notArrived = [...procs].sort((a, b) => a.arrival - b.arrival);
  const arrived  = new Set();
  let current    = null;
  let qUsed      = 0;
  const max      = getMaxTime(procs);

  for (let t = 0; t < max; t++) {
    const arrivals = notArrived.filter(p => p.arrival <= t);
    arrivals.forEach(p => {
      if (!arrived.has(p.id)) { readyQ.push(p); arrived.add(p.id); }
    });
    notArrived = notArrived.filter(p => p.arrival > t);

    if (done.length === procs.length) break;

    if (!current || qUsed >= quantum) {
      if (current && current.remaining > 0) readyQ.push(current);
      current = readyQ.shift() || null;
      qUsed   = 0;
    }

    if (current) {
      if (current.startTime === undefined) current.startTime = t;
      current.remaining--;
      qUsed++;
      if (current.remaining <= 0) {
        current.finishTime = t + 1;
        done.push(current);
        current = null;
        qUsed   = 0;
      }
    }

    frames.push(makeFrame(t, current, [...readyQ], done, arrivals.map(p => p.id)));
  }

  return { frames, stats: calcStats(procs) };
}

// ─────────────────────────────────────────────
//  E) POR POLÍTICA — Multinivel (Multilevel Queue)
//     Cola 0 (prioridad 1-2): RR quantum=2
//     Cola 1 (prioridad 3):   RR quantum=4
//     Cola 2 (prioridad 4-5): FCFS
// ─────────────────────────────────────────────
function schedulePolicy(procs) {
  const frames    = [];
  const done      = [];
  const queues    = [[], [], []];
  const quantums  = [2, 4, 9999];
  let notArrived  = [...procs].sort((a, b) => a.arrival - b.arrival);
  const arrived   = new Set();
  let current     = null;
  let curQueueIdx = 0;
  let qUsed       = 0;
  const max       = getMaxTime(procs);

  const queueOf = (p) => {
    if (p.priority <= 2) return 0;
    if (p.priority === 3) return 1;
    return 2;
  };

  const pickNext = () => {
    for (let qi = 0; qi < queues.length; qi++) {
      if (queues[qi].length > 0) {
        curQueueIdx = qi;
        return queues[qi].shift();
      }
    }
    return null;
  };

  for (let t = 0; t < max; t++) {
    const arrivals = notArrived.filter(p => p.arrival <= t);
    arrivals.forEach(p => {
      if (!arrived.has(p.id)) {
        queues[queueOf(p)].push(p);
        arrived.add(p.id);
      }
    });
    notArrived = notArrived.filter(p => p.arrival > t);

    if (done.length === procs.length) break;

    if (!current || qUsed >= quantums[curQueueIdx]) {
      if (current && current.remaining > 0) queues[curQueueIdx].push(current);
      current = pickNext();
      qUsed   = 0;
    }

    if (current) {
      if (current.startTime === undefined) current.startTime = t;
      current.remaining--;
      qUsed++;
      if (current.remaining <= 0) {
        current.finishTime = t + 1;
        done.push(current);
        current = null;
        qUsed   = 0;
      }
    }

    const allReady = queues.flat();
    frames.push(makeFrame(t, current, allReady, done, arrivals.map(p => p.id)));
  }

  return { frames, stats: calcStats(procs) };
}

// ─────────────────────────────────────────────
//  Utilidades públicas
// ─────────────────────────────────────────────

export function generateRandomProcesses(n) {
  const colors = ['#00eeff','#ff0055','#aaff00','#ffaa00','#aa44ff','#ff6600','#00ff88','#ff44aa'];
  return Array.from({ length: n }, (_, i) => ({
    id:       `P${i + 1}`,
    arrival:  i === 0 ? 0 : Math.floor(Math.random() * 6),
    burst:    Math.floor(Math.random() * 8) + 2,
    priority: Math.floor(Math.random() * 5) + 1,
    color:    colors[i % colors.length],
  })).sort((a, b) => a.arrival - b.arrival);
}

export function computeAverageStats(stats) {
  if (!stats || stats.length === 0)
    return { avgWait: 0, avgTurnaround: 0, avgResponse: 0, throughput: 0 };
  const n = stats.length;
  return {
    avgWait:       stats.reduce((s, p) => s + Math.max(0, p.wait),    0) / n,
    avgTurnaround: stats.reduce((s, p) => s + p.turnaround,            0) / n,
    avgResponse:   stats.reduce((s, p) => s + Math.max(0, p.response), 0) / n,
    throughput:    n,
  };
}
