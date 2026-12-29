'use client';

import { useRef, useState } from 'react';
import type { Dictionary } from '@/dictionaries';
import type { Tool } from '../world/views';
import Pause, { type MotionWords } from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';

/** Same order as the tool names in the dictionaries. */
const TOOLS: Tool[] = ['bare', 'boom', 'blade', 'mill'];

/** The tracked platform between the rows. Drag to turn it, choose the tool at its back. It never turns by itself. */
export default function Machine({ d, ui }: { d: Dictionary['farms']; ui: MotionWords }) {
  const view = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState(1);
  const { live, paused, pause, turn } = useWorld(view, 'machine', { tool: TOOLS[tool] });
  return (
    <div className="mach">
      <div ref={view} className="mach-view" data-grab role="img" aria-label={`${d.machineTitle}: ${d.tools[tool]}`} suppressHydrationWarning>
        <Still name={`machine-${TOOLS[tool]}`} alt="" mid />
        <canvas aria-hidden="true" />
        <Pause d={ui} live={live} paused={paused} onClick={pause} />
      </div>
      <div className="mach-bar">
        <div className="seg" role="group" aria-label={d.toolLabel}>
          {d.tools.map((t, i) => <button key={t} type="button" aria-pressed={tool === i} onClick={() => setTool(i)}>{t}</button>)}
        </div>
        {/* arrows point where they turn the machine, in every reading direction */}
        <div className="mach-turn needs-motion" dir="ltr">
          <button type="button" aria-label={d.turnLeft} onClick={() => turn(-0.7)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" aria-label={d.turnRight} onClick={() => turn(0.7)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
