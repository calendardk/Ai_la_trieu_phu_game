/**
 * StageDirector — Dựng sân khấu trường quay 2026 nguyên bản bằng HTML5 Canvas 2D chất lượng cao:
 * - Sân khấu tròn bóng loáng phản chiếu ánh sáng
 * - Hai ghế đối diện với hai bàn & màn hình
 * - Logo tròn phát sáng lớn phía sau
 * - Khán đài tối và các vòm đèn đỏ đặc trưng
 * - Tia sáng xanh/tím/vàng phản ứng đúng trạng thái (không chạy ngẫu nhiên gây rối)
 */

const MOOD_PALETTES = {
  lobby: { beamA: 'rgba(42, 128, 255, 0.22)', beamB: 'rgba(130, 74, 240, 0.18)', arch: 'rgba(230, 48, 72, 0.55)', floor: '#102d6e', speed: 0.22 },
  intro: { beamA: 'rgba(90, 175, 255, 0.36)', beamB: 'rgba(255, 200, 76, 0.28)', arch: 'rgba(255, 62, 88, 0.85)', floor: '#18429e', speed: 0.72 },
  interview: { beamA: 'rgba(60, 150, 255, 0.24)', beamB: 'rgba(110, 95, 245, 0.2)', arch: 'rgba(220, 46, 70, 0.62)', floor: '#133785', speed: 0.26 },
  rules: { beamA: 'rgba(55, 145, 255, 0.26)', beamB: 'rgba(165, 90, 255, 0.22)', arch: 'rgba(235, 52, 74, 0.7)', floor: '#143b8c', speed: 0.3 },
  q_low: { beamA: 'rgba(48, 138, 255, 0.22)', beamB: 'rgba(92, 78, 235, 0.18)', arch: 'rgba(210, 40, 66, 0.52)', floor: '#0e2c6b', speed: 0.2 },
  q_mid: { beamA: 'rgba(84, 96, 255, 0.26)', beamB: 'rgba(182, 54, 224, 0.22)', arch: 'rgba(240, 42, 72, 0.72)', floor: '#102460', speed: 0.28 },
  q_high: { beamA: 'rgba(176, 48, 255, 0.26)', beamB: 'rgba(255, 58, 92, 0.22)', arch: 'rgba(255, 36, 68, 0.88)', floor: '#16174f', speed: 0.32 },
  suspense: { beamA: 'rgba(255, 140, 28, 0.26)', beamB: 'rgba(225, 38, 86, 0.24)', arch: 'rgba(255, 52, 68, 0.95)', floor: '#1c1842', speed: 0.14 },
  correct: { beamA: 'rgba(28, 230, 142, 0.34)', beamB: 'rgba(72, 180, 255, 0.24)', arch: 'rgba(44, 226, 144, 0.78)', floor: '#0c4a46', speed: 0.36 },
  wrong: { beamA: 'rgba(220, 38, 56, 0.26)', beamB: 'rgba(110, 28, 60, 0.2)', arch: 'rgba(220, 28, 48, 0.85)', floor: '#2a0f22', speed: 0.12 },
  victory: { beamA: 'rgba(255, 212, 76, 0.42)', beamB: 'rgba(42, 235, 160, 0.32)', arch: 'rgba(255, 204, 68, 0.95)', floor: '#1c4d78', speed: 0.6 }
};

export class StageDirector {
  constructor(canvasEl, frameEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.frameEl = frameEl;
    this.mood = 'lobby';
    this.camera = 'wide';
    this.t = 0;
    this.particles = [];
    this.running = true;
    this.rafId = null;
    this.lastFrameTs = 0;
    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    this._render = this._render.bind(this);
    this._onVisibilityChange = () => {
      if (document.hidden) {
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      } else if (this.running && !this.rafId) {
        this.lastFrameTs = 0;
        this.rafId = requestAnimationFrame(this._render);
      }
    };
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    this.rafId = requestAnimationFrame(this._render);
  }

  setMood(mood) {
    if (MOOD_PALETTES[mood]) {
      this.mood = mood;
    }
  }

  setCamera(camera) {
    this.camera = camera;
    const classes = ['camera-wide', 'camera-host', 'camera-player', 'camera-question', 'camera-suspense', 'camera-victory'];
    this.frameEl.classList.remove(...classes);
    this.frameEl.classList.add(`camera-${camera}`);
  }

  triggerCelebration(intensity = 70) {
    const colors = ['#ffd970', '#34e696', '#60a5fa', '#ffffff', '#ff9f1c'];
    for (let i = 0; i < intensity; i++) {
      this.particles.push({
        x: 800 + (Math.random() - 0.5) * 900,
        y: -20 - Math.random() * 220,
        vx: (Math.random() - 0.5) * 2.6,
        vy: 2.2 + Math.random() * 3.8,
        size: 5 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        color: colors[i % colors.length],
        life: 1
      });
    }
  }

  _render(now = performance.now()) {
    this.rafId = null;
    if (!this.running || document.hidden) return;
    if (this.reducedMotion && this.lastFrameTs && now - this.lastFrameTs < 200) {
      this.rafId = requestAnimationFrame(this._render);
      return;
    }
    this.lastFrameTs = now;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const pal = MOOD_PALETTES[this.mood] || MOOD_PALETTES.lobby;
    this.t += 0.016 * pal.speed;

    // 1. Nền trường quay tối sâu
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.36, 40, W * 0.5, H * 0.5, W * 0.72);
    bg.addColorStop(0, '#10275e');
    bg.addColorStop(0.55, '#071330');
    bg.addColorStop(1, '#02050f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Khán đài vòng cung tối nhiều tầng
    ctx.save();
    for (let tier = 0; tier < 4; tier++) {
      const rx = 740 - tier * 72;
      const ry = 250 - tier * 24;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.54 + tier * 20, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = `rgba(38, 72, 140, ${0.18 + tier * 0.05})`;
      ctx.lineWidth = 24;
      ctx.stroke();
    }
    ctx.restore();

    // 3. Các vòm đèn đỏ rực đặc trưng trường quay Ai là triệu phú 2026
    ctx.save();
    const archConfigs = [
      { rx: 690, ry: 410, lw: 10, alpha: 0.5 },
      { rx: 560, ry: 340, lw: 7, alpha: 0.72 },
      { rx: 430, ry: 270, lw: 5, alpha: 0.42 }
    ];
    for (const a of archConfigs) {
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.62, a.rx, a.ry, 0, Math.PI * 1.04, Math.PI * 1.96);
      ctx.strokeStyle = pal.arch;
      ctx.globalAlpha = a.alpha;
      ctx.lineWidth = a.lw;
      ctx.shadowColor = pal.arch;
      ctx.shadowBlur = 24;
      ctx.stroke();
    }
    ctx.restore();

    // 4. Tia sáng volumetric xanh/tím quét nhịp nhàng theo trạng thái
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const beamOrigins = [
      { x: W * 0.14, y: 0, baseAngle: 0.32, color: pal.beamA },
      { x: W * 0.34, y: 0, baseAngle: 0.12, color: pal.beamB },
      { x: W * 0.66, y: 0, baseAngle: -0.12, color: pal.beamB },
      { x: W * 0.86, y: 0, baseAngle: -0.32, color: pal.beamA }
    ];
    beamOrigins.forEach((b, idx) => {
      const sway = Math.sin(this.t * 1.4 + idx * 1.6) * 0.11;
      const angle = b.baseAngle + sway;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, 0, H * 0.95);
      grad.addColorStop(0, b.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(22, 0);
      ctx.lineTo(145, H * 0.98);
      ctx.lineTo(-145, H * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    // 5. Logo tròn lớn phát sáng phía sau ghế nóng
    ctx.save();
    ctx.translate(W * 0.5, H * 0.34);
    const logoGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 175);
    logoGlow.addColorStop(0, 'rgba(65, 148, 255, 0.42)');
    logoGlow.addColorStop(0.55, 'rgba(30, 82, 200, 0.2)');
    logoGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = logoGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 175, 0, Math.PI * 2);
    ctx.fill();

    // Vòng logo quay chậm
    ctx.save();
    ctx.rotate(this.t * 0.35);
    ctx.strokeStyle = 'rgba(176, 212, 255, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 212, 108, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.fillStyle = 'rgba(225, 240, 255, 0.28)';
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AI LÀ TRIỆU PHÚ', 0, -4);
    ctx.fillStyle = 'rgba(255, 217, 112, 0.42)';
    ctx.font = '700 13px "Segoe UI", sans-serif';
    ctx.fillText('VIỆT NAM · 2026', 0, 18);
    ctx.restore();

    // 6. Sàn sân khấu tròn bóng loáng có phản chiếu ánh sáng
    ctx.save();
    const floorGrad = ctx.createRadialGradient(W * 0.5, H * 0.72, 40, W * 0.5, H * 0.76, 620);
    floorGrad.addColorStop(0, pal.floor);
    floorGrad.addColorStop(0.55, '#071436');
    floorGrad.addColorStop(1, '#020612');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.76, 650, 185, 0, 0, Math.PI * 2);
    ctx.fill();

    // Viền sàn phát sáng
    ctx.strokeStyle = 'rgba(140, 192, 255, 0.52)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Vòng sàn trung tâm phản chiếu
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.76, 360, 96, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 206, 86, 0.34)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 7. Hai bàn & màn hình đối diện nhau trên sàn trung tâm
    this._drawHotSeatDesk(ctx, W * 0.36, H * 0.64, 1);
    this._drawHotSeatDesk(ctx, W * 0.64, H * 0.64, -1);
    ctx.restore();

    // 8. Pháo giấy vàng chúc mừng (chỉ hiện khi đạt mốc/chiến thắng)
    if (this.particles.length > 0) {
      ctx.save();
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > H + 30) {
          this.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
        ctx.restore();
      }
      ctx.restore();
    }

    this.rafId = requestAnimationFrame(this._render);
  }

  _drawHotSeatDesk(ctx, x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    // Chân bệ ghế nóng
    const ped = ctx.createLinearGradient(0, -10, 0, 95);
    ped.addColorStop(0, '#2a4a82');
    ped.addColorStop(1, '#08132b');
    ctx.fillStyle = ped;
    ctx.beginPath();
    ctx.moveTo(-26, 12);
    ctx.lineTo(26, 12);
    ctx.lineTo(42, 82);
    ctx.lineTo(-42, 82);
    ctx.closePath();
    ctx.fill();

    // Màn hình câu hỏi trên bệ ghế
    ctx.fillStyle = '#0d2c6b';
    ctx.strokeStyle = '#9ec7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-34 * dir, -12);
    ctx.lineTo(26 * dir, -24);
    ctx.lineTo(30 * dir, 14);
    ctx.lineTo(-30 * dir, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ánh phản xạ màn hình xuống mặt sàn
    const refl = ctx.createRadialGradient(0, 88, 6, 0, 88, 56);
    refl.addColorStop(0, 'rgba(92, 168, 255, 0.3)');
    refl.addColorStop(1, 'rgba(92, 168, 255, 0)');
    ctx.fillStyle = refl;
    ctx.beginPath();
    ctx.ellipse(0, 88, 58, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
