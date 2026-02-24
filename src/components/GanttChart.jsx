import styles from './GanttChart.module.css';

export default function GanttChart({ blocks, processes, currentTick, totalTicks }) {
  if (!blocks || blocks.length === 0) {
    return (
      <div className={styles.empty}>
        <span>— DIAGRAMA DE GANTT —</span>
        <span className={styles.hint}>Inicia la simulación para ver el diagrama</span>
      </div>
    );
  }

  const getColor = (pid) => {
    const p = processes?.find(pr => pr.id === pid);
    return p ? p.color : '#162040';
  };

  const total = totalTicks || blocks.reduce((s, b) => s + b.duration, 0);
  const progress = currentTick !== undefined ? (currentTick / total) : 1;

  return (
    <div className={styles.wrapper}>
      <div className={styles.label}>
        <span>DIAGRAMA DE GANTT</span>
        <span className={styles.progress}>{Math.round(progress * 100)}%</span>
      </div>
      <div className={styles.track}>
        {blocks.map((block, i) => {
          const color = getColor(block.pid);
          const width = (block.duration / total) * 100;
          const blockEnd = block.tick + block.duration;
          const revealed = currentTick !== undefined ? Math.min(1, Math.max(0, (currentTick - block.tick + 1) / block.duration)) : 1;

          return (
            <div
              key={i}
              className={styles.block}
              style={{
                width: `${width}%`,
                background: block.pid ? `${color}22` : '#0a0f20',
                borderRight: `1px solid ${color}55`,
                position: 'relative',
                overflow: 'hidden',
              }}
              title={`${block.pid || 'IDLE'}: T${block.tick}–T${blockEnd}`}
            >
              {/* Fill bar */}
              <div
                className={styles.fill}
                style={{
                  width: `${revealed * 100}%`,
                  background: block.pid ? `${color}55` : '#162040',
                  boxShadow: block.pid ? `0 0 8px ${color}66` : 'none',
                  transition: 'width 0.1s linear',
                }}
              />
              {width > 4 && (
                <span className={styles.blockLabel} style={{ color }}>
                  {block.pid || '—'}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {/* Tick markers */}
      <div className={styles.ticks}>
        {blocks.map((block, i) => (
          <div
            key={i}
            className={styles.tick}
            style={{ width: `${(block.duration / total) * 100}%` }}
          >
            <span>{block.tick}</span>
          </div>
        ))}
        <div className={styles.tickEnd}>
          <span>{total}</span>
        </div>
      </div>
    </div>
  );
}
