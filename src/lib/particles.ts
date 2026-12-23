import { ThemeConfig } from "./themes";

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  rotation: number;
  vRot: number;
  phase: number;
}

export function createParticles(
  count: number,
  width: number,
  height: number,
  type: ThemeConfig["particleType"]
): Particle[] {
  if (type === "none") return [];
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const isUpward = type === "embers" || type === "dust";
    list.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * (type === "sakura" ? 0.9 : 0.45),
      vy: isUpward
        ? -(0.35 + Math.random() * 0.9)
        : type === "sparkles"
          ? (Math.random() - 0.5) * 0.25
          : 0.6 + Math.random() * 1.1,
      size:
        type === "sakura"
          ? 4 + Math.random() * 5
          : type === "snow"
            ? 2 + Math.random() * 3.5
            : 1.5 + Math.random() * 2.5,
      alpha: 0.35 + Math.random() * 0.55,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.04,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

export function stepAndDrawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  width: number,
  height: number,
  theme: ThemeConfig,
  timeMs: number
): void {
  if (theme.particleType === "none" || particles.length === 0) return;

  for (const p of particles) {
    p.x += p.vx + Math.sin(timeMs * 0.0015 + p.phase) * 0.25;
    p.y += p.vy;
    p.rotation += p.vRot;

    if (p.y > height + 16) {
      p.y = -12;
      p.x = Math.random() * width;
    } else if (p.y < -16) {
      p.y = height + 12;
      p.x = Math.random() * width;
    }
    if (p.x > width + 16) p.x = -12;
    if (p.x < -16) p.x = width + 12;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (theme.particleType === "sakura") {
      ctx.globalAlpha = p.alpha;
      if (p.phase > 4.2) {
        // 5-petal sakura blossom
        const r = p.size * 1.15;
        ctx.fillStyle = theme.particleColor;
        for (let k = 0; k < 5; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.65, r * 0.42, r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = "#ffe4e6";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Falling single petal
        ctx.fillStyle = p.phase > Math.PI ? theme.particleColor : theme.particleSecondaryColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.9, p.size * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme.particleType === "sparkles") {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeMs * 0.003 + p.phase));
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = theme.particleColor;
      const s = p.size * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.25, -s * 0.25);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.25, s * 0.25);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.25, s * 0.25);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.25, -s * 0.25);
      ctx.closePath();
      ctx.fill();
    } else if (theme.particleType === "snow") {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = theme.particleColor;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // dust or embers
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.phase > Math.PI ? theme.particleColor : theme.particleSecondaryColor;
      ctx.shadowColor = theme.particleColor;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
