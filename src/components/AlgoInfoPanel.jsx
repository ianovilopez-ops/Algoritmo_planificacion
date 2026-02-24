import { useState } from 'react';
import { ALGO_META } from '../engine/scheduler';
import styles from './AlgoInfoPanel.module.css';

const ALGO_ORDER = ['PRIORITY', 'SJF', 'FCFS', 'RR', 'POLICY'];

export default function AlgoInfoPanel({ onSelect, currentAlgo }) {
  const [expanded, setExpanded] = useState(null);

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.label}>// ALGORITMOS</span>
        <span className={styles.labelSub}>Sistema Operativo</span>
      </div>

      <div className={styles.list}>
        {ALGO_ORDER.map(key => {
          const m       = ALGO_META[key];
          const isActive = key === currentAlgo;
          const isOpen   = expanded === key;

          return (
            <div key={key}
              className={`${styles.item} ${isActive ? styles.active : ''}`}
              style={{ '--c': m.color }}>

              <div className={styles.itemHeader}
                onClick={() => { onSelect(key); setExpanded(isOpen ? null : key); }}>
                <div className={styles.itemLeft}>
                  <div className={styles.letra} style={{
                    color:        m.color,
                    borderColor:  m.color + '55',
                    boxShadow:    isActive ? `0 0 10px ${m.color}44` : 'none',
                  }}>
                    {m.letra}
                  </div>
                  <div>
                    <div className={styles.itemName} style={{ color: isActive ? m.color : '#7090d0' }}>
                      {m.name}
                    </div>
                    <div className={styles.itemFull}>{m.full}</div>
                  </div>
                </div>
                <div className={styles.itemRight}>
                  <span className={`${styles.badge} ${m.preemptive ? styles.badgeRed : styles.badgeBlue}`}>
                    {m.preemptive ? 'EXP' : 'N-EXP'}
                  </span>
                  <span className={styles.chevron}>{isOpen ? '▲' : '▼'}</span>
                </div>
              </div>

              {isOpen && (
                <div className={styles.details}>
                  <p className={styles.desc}>{m.description}</p>

                  <div className={styles.prosCons}>
                    <div>
                      <div className={styles.prosTitle}>✓ VENTAJAS</div>
                      {m.pros.map((p, i) => (
                        <div key={i} className={styles.pro}>› {p}</div>
                      ))}
                    </div>
                    <div>
                      <div className={styles.consTitle}>✕ DESVENTAJAS</div>
                      {m.cons.map((c, i) => (
                        <div key={i} className={styles.con}>› {c}</div>
                      ))}
                    </div>
                  </div>

                  <div className={styles.metaBox}>
                    <div className={styles.metaRow}>
                      <span className={styles.metaKey}>COMPLEJIDAD</span>
                      <span className={styles.metaVal} style={{ color: m.color }}>{m.complexity}</span>
                    </div>
                    <div className={styles.metaRow}>
                      <span className={styles.metaKey}>IDEAL PARA</span>
                      <span className={styles.metaVal}>{m.ideal}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
