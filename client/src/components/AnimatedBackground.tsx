import { useEffect, useRef } from "react";

// SVG paths (24×24 viewBox) — tasks & achievement themed
const ICON_PATHS: string[] = [
  // badge-check
  "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z",
  // clipboard-check
  "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
  // trending-up
  "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
  // star
  "M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z",
  // lightning-bolt
  "M13 10V3L4 14h7v7l9-11h-7z",
  // check-circle
  "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
  // document-text
  "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  // flag
  "M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9",
  // chart-bar
  "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  // pencil
  "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
];

interface FloatingIcon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  iconIndex: number;
  rotation: number;
  rotSpeed: number;
  pulsePhase: number;
  colorIdx: number;
}

// Teal/green palette matching brand colors
const COLORS = [
  "20, 110, 90",   // teal
  "16, 130, 100",  // green-teal
  "30, 100, 140",  // blue-teal
  "15, 120, 80",   // emerald
  "40, 90, 130",   // blue
];

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let frame = 0;
    const icons: FloatingIcon[] = [];
    const COUNT = 28; // more icons

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < COUNT; i++) {
      icons.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        size: Math.random() * 28 + 22,        // 22–50px — bigger & clearer
        alpha: Math.random() * 0.18 + 0.10,   // 0.10–0.28 — more visible
        iconIndex: Math.floor(Math.random() * ICON_PATHS.length),
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.005,
        pulsePhase: Math.random() * Math.PI * 2,
        colorIdx: Math.floor(Math.random() * COLORS.length),
      });
    }

    const drawIcon = (icon: FloatingIcon, t: number) => {
      const pulse = 1 + 0.06 * Math.sin(t * 0.018 + icon.pulsePhase);
      const scale = (icon.size / 24) * pulse;
      const alpha = icon.alpha * (0.88 + 0.12 * Math.sin(t * 0.012 + icon.pulsePhase));
      const color = COLORS[icon.colorIdx];

      ctx.save();
      ctx.translate(icon.x, icon.y);
      ctx.rotate(icon.rotation);
      ctx.scale(scale, scale);
      ctx.translate(-12, -12);

      ctx.strokeStyle = `rgba(${color}, ${alpha})`;
      ctx.lineWidth = 1.8 / scale;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke(new Path2D(ICON_PATHS[icon.iconIndex]));
      ctx.restore();
    };

    const draw = () => {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const icon of icons) {
        icon.x += icon.vx;
        icon.y += icon.vy;
        icon.rotation += icon.rotSpeed;

        if (icon.x < -icon.size * 2) icon.x = canvas.width + icon.size;
        if (icon.x > canvas.width + icon.size * 2) icon.x = -icon.size;
        if (icon.y < -icon.size * 2) icon.y = canvas.height + icon.size;
        if (icon.y > canvas.height + icon.size * 2) icon.y = -icon.size;

        drawIcon(icon, frame);
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="dhikr-bg">
      <canvas ref={canvasRef} />
    </div>
  );
}
