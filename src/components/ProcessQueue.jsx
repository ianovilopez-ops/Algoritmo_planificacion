import { useEffect, useRef } from 'react';
import styles from './ProcessQueue.module.css';

const PROC_COLORS = {
  P1: '#00eeff', P2: '#ff0055', P3: '#aaff00', P4: '#ffaa00',
  P5: '#aa44ff', P6: '#ff6600', P7: '#00ff88', P8: '#ff44aa',
};

function getColor(pid, processes) {
  const p = processes?.find(pr => pr.id === pid);
  return p ? p.color : '#00eeff';
}

export function ProcessCard({ pid, processes, size = 'normal', glow = false, showDetails = true }) {
  const color = getColor(pid, processes);
  const proc = processes?.find(p => p.id === pid);

  return (
    <div
      className={`${styles.card} ${size === 'large' ? styles.large : ''} ${glow ? styles.glow : ''}`}
      style={{
        '--c': color,
        borderColor: color,
        boxShadow: glow ? `0 0 20px ${color}88, 0 0 40px ${color}33, inset 0 0 20px ${color}11` : `0 0 8px ${color}44`,
      }}
    >
      <div className={styles.cardId} style={{ color }}>{pid}</div>
      {showDetails && proc && (
        <div className={styles.cardInfo}>
          <span>A:{proc.arrival}</span>
          <span>B:{proc.burst}</span>
          <span>P:{proc.priority}</span>
        </div>
      )}
      {glow && <div className={styles.cardPulse} style={{ background: color }} />}
    </div>
  );
}

export function QueuePanel({ title, pids, processes, highlight, accentColor, emptyMsg }) {
  const prevLen = useRef(0);

  return (
    <div className={styles.panel} style={{ '--accent': accentColor || '#00eeff' }}>
      <div className={styles.panelHeader}>
        <div className={styles.panelDot} style={{ background: accentColor, boxShadow: `0 0 8px ${accentColor}` }} />
        <span className={styles.panelTitle}>{title}</span>
        <span className={styles.panelCount}>{pids.length}</span>
      </div>
      <div className={styles.panelBody}>
        {pids.length === 0 ? (
          <div className={styles.empty}>{emptyMsg || '— vacío —'}</div>
        ) : (
          pids.map(pid => (
            <ProcessCard
              key={pid}
              pid={pid}
              processes={processes}
              glow={highlight === pid}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function CPUPanel({ runningPid, processes, tick }) {
  const color = runningPid ? getColor(runningPid, processes) : '#162040';
  const proc = processes?.find(p => p.id === runningPid);

  return (
    <div className={styles.cpuPanel}>
      <div className={styles.cpuHeader}>
        <div className={styles.cpuDot} style={{
          background: runningPid ? '#aaff00' : '#3a4a70',
          boxShadow: runningPid ? '0 0 12px #aaff00' : 'none'
        }} />
        <span className={styles.cpuTitle}>CPU</span>
        <span className={styles.cpuTick} style={{ color: '#ffaa00' }}>T={tick ?? '—'}</span>
      </div>
      <div className={styles.cpuCore} style={{
        borderColor: color,
        boxShadow: runningPid ? `0 0 30px ${color}66, inset 0 0 30px ${color}11` : 'none',
      }}>
        {runningPid ? (
          <>
            <div className={styles.cpuRings}>
              <div className={styles.ring} style={{ borderColor: color + '44' }} />
              <div className={styles.ring2} style={{ borderColor: color + '33' }} />
            </div>
            <div className={styles.cpuPid} style={{ color, textShadow: `0 0 20px ${color}` }}>
              {runningPid}
            </div>
            {proc && (
              <div className={styles.cpuDetails}>
                <div style={{ color: '#3a5a90', fontFamily: 'Share Tech Mono', fontSize: 10 }}>
                  burst:{proc.burst} | prio:{proc.priority}
                </div>
              </div>
            )}
            <div className={styles.cpuActivity}>
              {[...Array(8)].map((_, i) => (
                <div key={i} className={styles.actBar}
                  style={{
                    height: `${20 + Math.random() * 60}%`,
                    background: color,
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
              ))}
            </div>
          </>
        ) : (
          <div className={styles.cpuIdle}>IDLE</div>
        )}
      </div>
    </div>
  );
}
