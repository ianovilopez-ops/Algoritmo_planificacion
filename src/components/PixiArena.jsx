import { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';
import { ALGO_META } from '../engine/scheduler';

const LANE_H = 56;
const LANE_GAP = 10;
const LEFT_PAD = 90;
const RIGHT_PAD = 30;
const TOP_PAD = 50;

const hexColor = (cssStr) => {
  const hex = cssStr.replace('#', '');
  return parseInt(hex, 16);
};

export default function PixiArena({
  processes,
  schedule,
  currentFrame,
  frameIndex,
  algo,
  status,
}) {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const layersRef = useRef({});
  const blockTrackRef = useRef({}); // track drawn blocks per process

  useEffect(() => {
    if (!containerRef.current) return;

    const app = new PIXI.Application({
      resizeTo: containerRef.current,
      backgroundColor: 0x03050f,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
      antialias: true,
    });

    containerRef.current.appendChild(app.view);
    appRef.current = app;

    // Layers
    const bgLayer = new PIXI.Container();
    const timelineLayer = new PIXI.Container();
    const blocksLayer = new PIXI.Container();
    const labelsLayer = new PIXI.Container();
    const fxLayer = new PIXI.Container();
    const cursorLayer = new PIXI.Container();

    app.stage.addChild(bgLayer);
    app.stage.addChild(timelineLayer);
    app.stage.addChild(blocksLayer);
    app.stage.addChild(labelsLayer);
    app.stage.addChild(fxLayer);
    app.stage.addChild(cursorLayer);

    layersRef.current = { bgLayer, timelineLayer, blocksLayer, labelsLayer, fxLayer, cursorLayer };

    // Grid background
    const drawBg = () => {
      bgLayer.removeChildren();
      const W = app.screen.width, H = app.screen.height;

      const grid = new PIXI.Graphics();
      grid.lineStyle(1, 0x162040, 0.5);
      for (let x = 0; x < W; x += 40) { grid.moveTo(x, 0); grid.lineTo(x, H); }
      for (let y = 0; y < H; y += 40) { grid.moveTo(0, y); grid.lineTo(W, y); }
      bgLayer.addChild(grid);

      // Corner brackets
      const c = new PIXI.Graphics();
      c.lineStyle(2, 0x00eeff, 0.35);
      const cs = 16;
      c.moveTo(0, cs).lineTo(0, 0).lineTo(cs, 0);
      c.moveTo(W - cs, 0).lineTo(W, 0).lineTo(W, cs);
      c.moveTo(0, H - cs).lineTo(0, H).lineTo(cs, H);
      c.moveTo(W - cs, H).lineTo(W, H).lineTo(W, H - cs);
      bgLayer.addChild(c);

      // Title
      const title = new PIXI.Text(`// ${ALGO_META[algo]?.full || algo} — TIMELINE`, {
        fontFamily: 'Share Tech Mono',
        fontSize: 11,
        fill: 0x3a5a90,
        letterSpacing: 2,
      });
      title.x = 10;
      title.y = 10;
      bgLayer.addChild(title);
    };

    drawBg();

    app.renderer.on('resize', drawBg);

    // Particle ticker
    const particles = [];
    app.ticker.add(() => {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.alpha -= 0.04;
        if (p.alpha <= 0) {
          fxLayer.removeChild(p);
          particles.splice(i, 1);
        }
      }
    });
    appRef.current._particles = particles;

    return () => {
      app.destroy(true, { children: true });
      appRef.current = null;
    };
  }, []);

  // Redraw algo label when algo changes
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;
    const { bgLayer } = layersRef.current;
    if (!bgLayer) return;
    // Remove old title, redraw
    bgLayer.removeChildren();
    const W = app.screen.width, H = app.screen.height;
    const grid = new PIXI.Graphics();
    grid.lineStyle(1, 0x162040, 0.5);
    for (let x = 0; x < W; x += 40) { grid.moveTo(x, 0); grid.lineTo(x, H); }
    for (let y = 0; y < H; y += 40) { grid.moveTo(0, y); grid.lineTo(W, y); }
    bgLayer.addChild(grid);
    const c = new PIXI.Graphics();
    c.lineStyle(2, 0x00eeff, 0.35);
    const cs = 16;
    c.moveTo(0, cs).lineTo(0, 0).lineTo(cs, 0);
    c.moveTo(W - cs, 0).lineTo(W, 0).lineTo(W, cs);
    c.moveTo(0, H - cs).lineTo(0, H).lineTo(cs, H);
    c.moveTo(W - cs, H).lineTo(W, H).lineTo(W, H - cs);
    bgLayer.addChild(c);
    const title = new PIXI.Text(`// ${ALGO_META[algo]?.full || algo} — TIMELINE`, {
      fontFamily: 'Share Tech Mono', fontSize: 11, fill: 0x3a5a90, letterSpacing: 2,
    });
    title.x = 10; title.y = 10;
    bgLayer.addChild(title);
  }, [algo]);

  // Draw process lanes when processes or schedule changes
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;
    const { timelineLayer, labelsLayer } = layersRef.current;
    timelineLayer.removeChildren();
    labelsLayer.removeChildren();
    blockTrackRef.current = {};

    const W = app.screen.width;
    const totalTicks = schedule ? schedule.frames.length : 20;

    processes.forEach((proc, i) => {
      const y = TOP_PAD + i * (LANE_H + LANE_GAP);
      const laneColor = hexColor(proc.color);

      // Lane BG
      const bg = new PIXI.Graphics();
      bg.beginFill(0x080d1c, 0.9);
      bg.lineStyle(1, laneColor, 0.2);
      bg.drawRoundedRect(LEFT_PAD, y, W - LEFT_PAD - RIGHT_PAD, LANE_H, 4);
      bg.endFill();
      timelineLayer.addChild(bg);

      // Subtle lane gradient line at top
      const topLine = new PIXI.Graphics();
      topLine.lineStyle(1, laneColor, 0.5);
      topLine.moveTo(LEFT_PAD, y);
      topLine.lineTo(W - RIGHT_PAD, y);
      timelineLayer.addChild(topLine);

      // Process label
      const label = new PIXI.Text(proc.id, {
        fontFamily: 'Orbitron',
        fontSize: 13,
        fontWeight: '700',
        fill: laneColor,
      });
      label.x = 10;
      label.y = y + LANE_H / 2 - label.height / 2;
      labelsLayer.addChild(label);

      // Burst info
      const info = new PIXI.Text(`B:${proc.burst} P:${proc.priority}`, {
        fontFamily: 'Share Tech Mono',
        fontSize: 9,
        fill: 0x3a5a90,
      });
      info.x = 10;
      info.y = y + LANE_H / 2 + 6;
      labelsLayer.addChild(info);

      // Arrival tick marker
      const arrX = LEFT_PAD + (proc.arrival / totalTicks) * (W - LEFT_PAD - RIGHT_PAD);
      const arr = new PIXI.Graphics();
      arr.lineStyle(1, 0xffffff, 0.2);
      arr.moveTo(arrX, y);
      arr.lineTo(arrX, y + LANE_H);
      timelineLayer.addChild(arr);

      // Small arrival label
      const arrLbl = new PIXI.Text(`A:${proc.arrival}`, {
        fontFamily: 'Share Tech Mono', fontSize: 8, fill: 0x3a5a90,
      });
      arrLbl.x = arrX + 2;
      arrLbl.y = y + 2;
      timelineLayer.addChild(arrLbl);
    });

    // Time axis ticks
    const axisY = TOP_PAD + processes.length * (LANE_H + LANE_GAP) + 4;
    const axis = new PIXI.Graphics();
    axis.lineStyle(1, 0x162040, 1);
    axis.moveTo(LEFT_PAD, axisY);
    axis.lineTo(W - RIGHT_PAD, axisY);
    timelineLayer.addChild(axis);

    const tickCount = Math.min(totalTicks, 20);
    for (let t = 0; t <= tickCount; t++) {
      const tx = LEFT_PAD + (t / tickCount) * (W - LEFT_PAD - RIGHT_PAD);
      const tick = new PIXI.Graphics();
      tick.lineStyle(1, 0x1e2f55, 1);
      tick.moveTo(tx, axisY);
      tick.lineTo(tx, axisY + 5);
      timelineLayer.addChild(tick);
      const tLbl = new PIXI.Text(`${Math.round((t / tickCount) * totalTicks)}`, {
        fontFamily: 'Share Tech Mono', fontSize: 8, fill: 0x3a5a90,
      });
      tLbl.x = tx - tLbl.width / 2;
      tLbl.y = axisY + 7;
      timelineLayer.addChild(tLbl);
    }

  }, [processes, schedule]);

  // Draw blocks frame by frame
  useEffect(() => {
    const app = appRef.current;
    if (!app || !currentFrame || !schedule) return;
    const { blocksLayer, cursorLayer, fxLayer } = layersRef.current;
    const W = app.screen.width;
    const totalTicks = schedule.frames.length;
    const tick = currentFrame.tick;

    // Draw execution block for currently running process
    if (currentFrame.running) {
      const procIdx = processes.findIndex(p => p.id === currentFrame.running);
      if (procIdx !== -1) {
        const proc = processes[procIdx];
        const laneColor = hexColor(proc.color);
        const y = TOP_PAD + procIdx * (LANE_H + LANE_GAP);
        const xStart = LEFT_PAD + (tick / totalTicks) * (W - LEFT_PAD - RIGHT_PAD);
        const blockW = Math.max(2, (1 / totalTicks) * (W - LEFT_PAD - RIGHT_PAD));

        const block = new PIXI.Graphics();
        // Glow underlay
        block.beginFill(laneColor, 0.15);
        block.drawRect(xStart, y + 2, blockW, LANE_H - 4);
        block.endFill();
        // Main block
        block.beginFill(laneColor, 0.75);
        block.drawRect(xStart + 1, y + 6, Math.max(1, blockW - 1), LANE_H - 12);
        block.endFill();
        blocksLayer.addChild(block);

        // Spawn particles
        const particles = app._particles;
        for (let i = 0; i < 4; i++) {
          const g = new PIXI.Graphics();
          g.beginFill(laneColor, 0.9);
          g.drawCircle(0, 0, Math.random() * 2 + 1);
          g.endFill();
          g.x = xStart + blockW;
          g.y = y + LANE_H / 2;
          g.vx = (Math.random() - 0.5) * 2.5;
          g.vy = (Math.random() - 1.2) * 2;
          g.alpha = 0.9;
          fxLayer.addChild(g);
          particles.push(g);
        }
      }
    }

    // Cursor line
    cursorLayer.removeChildren();
    const curX = LEFT_PAD + ((tick + 1) / totalTicks) * (W - LEFT_PAD - RIGHT_PAD);
    const totalH = TOP_PAD + processes.length * (LANE_H + LANE_GAP) + 20;

    const cursor = new PIXI.Graphics();
    cursor.lineStyle(2, 0x00eeff, 0.9);
    cursor.moveTo(curX, TOP_PAD - 4);
    cursor.lineTo(curX, totalH);
    cursorLayer.addChild(cursor);

    // Glow around cursor
    const glowBar = new PIXI.Graphics();
    glowBar.beginFill(0x00eeff, 0.04);
    glowBar.drawRect(curX - 4, TOP_PAD, 10, totalH - TOP_PAD);
    glowBar.endFill();
    cursorLayer.addChild(glowBar);

    // Tick label
    const tickLbl = new PIXI.Text(`T=${tick}`, {
      fontFamily: 'Orbitron', fontSize: 10, fill: 0x00eeff,
    });
    tickLbl.x = curX - tickLbl.width / 2;
    tickLbl.y = TOP_PAD - 20;
    cursorLayer.addChild(tickLbl);

  }, [currentFrame, schedule, processes]);

  // Reset blocks when status goes to idle
  useEffect(() => {
    if (status === 'idle' || status === 'running') {
      const { blocksLayer, cursorLayer } = layersRef.current;
      if (status === 'idle') {
        blocksLayer?.removeChildren();
        cursorLayer?.removeChildren();
      }
    }
  }, [status]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', position: 'relative' }}
    />
  );
}
