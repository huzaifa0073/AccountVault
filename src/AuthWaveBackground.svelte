<script>
  import { onMount } from 'svelte';

  export let theme = 'light';

  let canvas;
  let redrawTheme;

  $: if (redrawTheme) redrawTheme(theme);

  onMount(() => {
    const context = canvas.getContext('2d', { alpha: false });
    const host = canvas.closest('.auth-shell');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(pointer: fine)');

    if (!context || !host) return;

    let width = 1;
    let height = 1;
    let pixelRatio = 1;
    let frame = 0;
    let visible = document.visibilityState === 'visible';
    let targetX = 0.5;
    let targetY = 0.5;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let lastFrame = 0;
    const startedAt = performance.now();

    const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
    const ease = (from, to, amount) => from + (to - from) * amount;

    let randomState = 1847;
    const random = () => {
      randomState = (randomState * 16807) % 2147483647;
      return (randomState - 1) / 2147483646;
    };

    const particles = Array.from({ length: 38 }, (_, index) => ({
      x: random(),
      y: random(),
      radius: index % 11 === 0 ? 2.4 + random() * 2.6 : 0.45 + random() * 1.45,
      drift: 0.3 + random() * 0.9,
      phase: random() * Math.PI * 2,
      hue: index % 3
    }));

    const fillBackdrop = (isDark, time) => {
      const base = context.createLinearGradient(0, 0, width, height);

      if (isDark) {
        base.addColorStop(0, '#050a14');
        base.addColorStop(0.48, '#07101f');
        base.addColorStop(1, '#030711');
      } else {
        base.addColorStop(0, '#f8fbff');
        base.addColorStop(0.52, '#f4f7ff');
        base.addColorStop(1, '#fbfcff');
      }

      context.fillStyle = base;
      context.fillRect(0, 0, width, height);

      const pointerGlow = context.createRadialGradient(
        pointerX * width,
        pointerY * height,
        0,
        pointerX * width,
        pointerY * height,
        Math.max(width, height) * 0.46
      );
      pointerGlow.addColorStop(0, isDark ? 'rgba(19, 119, 255, 0.12)' : 'rgba(75, 146, 255, 0.1)');
      pointerGlow.addColorStop(0.48, isDark ? 'rgba(70, 64, 255, 0.045)' : 'rgba(116, 105, 255, 0.045)');
      pointerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = pointerGlow;
      context.fillRect(0, 0, width, height);

      const cornerGlow = context.createRadialGradient(
        width * 0.12,
        height * 0.84,
        0,
        width * 0.12,
        height * 0.84,
        Math.max(width, height) * 0.62
      );
      cornerGlow.addColorStop(0, isDark ? 'rgba(0, 154, 255, 0.11)' : 'rgba(95, 178, 255, 0.1)');
      cornerGlow.addColorStop(0.58, isDark ? 'rgba(27, 80, 194, 0.035)' : 'rgba(126, 144, 255, 0.035)');
      cornerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = cornerGlow;
      context.fillRect(0, 0, width, height);

      const pulse = reducedMotion.matches ? 0 : Math.sin(time * 0.27) * 0.012;
      context.globalAlpha = 0.82 + pulse;
    };

    const drawOrbits = (isDark, time) => {
      context.save();
      context.lineWidth = 0.75;
      context.strokeStyle = isDark ? 'rgba(83, 150, 255, 0.14)' : 'rgba(74, 110, 236, 0.085)';

      const orbitCount = width < 620 ? 3 : 5;
      for (let index = 0; index < orbitCount; index += 1) {
        const drift = reducedMotion.matches ? 0 : Math.sin(time * 0.11 + index) * 7;
        context.beginPath();
        context.ellipse(
          width * (0.51 + (index - 2) * 0.018),
          height * 0.48 + drift,
          width * (0.46 + index * 0.075),
          height * (0.27 + index * 0.052),
          -0.15 + index * 0.035,
          Math.PI * (1.04 + index * 0.035),
          Math.PI * (1.91 + index * 0.022)
        );
        context.stroke();
      }
      context.restore();
    };

    const drawRibbon = (configuration, isDark, time, compact) => {
      const lineCount = compact ? configuration.mobileLines : configuration.lines;
      const step = compact ? 17 : 13;
      const pointerRadius = Math.max(width * 0.17, 130);
      const pointerPixelX = pointerX * width;
      const pointerPixelY = pointerY * height;

      context.save();
      context.globalCompositeOperation = isDark ? 'lighter' : 'source-over';

      for (let line = 0; line < lineCount; line += 1) {
        const centeredLine = line - (lineCount - 1) / 2;
        const lineProgress = lineCount <= 1 ? 0.5 : line / (lineCount - 1);
        const lineAlpha = (0.42 + Math.sin(lineProgress * Math.PI) * 0.58) * configuration.alpha;
        const hue = configuration.hueStart + (configuration.hueEnd - configuration.hueStart) * lineProgress;

        context.beginPath();
        for (let x = -step; x <= width + step; x += step) {
          const unit = x / Math.max(width, 1);
          const envelope = Math.pow(Math.max(0, Math.sin(Math.PI * clamp(unit, 0, 1))), 0.72);
          const motion = reducedMotion.matches ? 0 : time * configuration.speed;
          const primaryWave = Math.sin(unit * Math.PI * 2 * configuration.frequency + configuration.phase + motion);
          const secondaryWave = Math.sin(unit * Math.PI * 2 * 0.84 - configuration.phase * 0.55 - motion * 0.56);
          const lineBreath = Math.sin(unit * Math.PI * 2 * 1.34 + line * 0.085 + motion * 0.34);
          const parallax = (pointerY - 0.5) * height * configuration.parallax;
          let y =
            height * configuration.baseY +
            height * configuration.amplitude * (primaryWave * 0.72 + secondaryWave * 0.28) * envelope +
            height * configuration.tilt * (unit - 0.5) +
            centeredLine * configuration.spacing * (0.72 + envelope * 0.48) +
            lineBreath * 3.2 +
            parallax;

          const pointerDistance = (x - pointerPixelX) / pointerRadius;
          const pointerInfluence = Math.exp(-(pointerDistance * pointerDistance) * 2.2);
          y += (pointerPixelY - y) * pointerInfluence * configuration.magnetism;

          if (x === -step) context.moveTo(x, y);
          else context.lineTo(x, y);
        }

        context.lineWidth = line % 6 === 0 ? 1.25 : 0.72;
        context.strokeStyle = `hsla(${hue}, ${isDark ? 96 : 84}%, ${isDark ? 66 : 56}%, ${lineAlpha})`;
        if (isDark && line % 6 === 0) {
          context.shadowColor = `hsla(${hue}, 100%, 64%, 0.42)`;
          context.shadowBlur = 9;
        } else {
          context.shadowBlur = 0;
        }
        context.stroke();
      }

      context.restore();
    };

    const drawParticles = (isDark, time, compact) => {
      const particleCount = compact ? 20 : particles.length;
      const colors = isDark
        ? ['rgba(44, 174, 255, 0.78)', 'rgba(93, 108, 255, 0.68)', 'rgba(171, 98, 255, 0.62)']
        : ['rgba(71, 154, 255, 0.38)', 'rgba(102, 112, 255, 0.3)', 'rgba(158, 103, 255, 0.28)'];

      context.save();
      for (let index = 0; index < particleCount; index += 1) {
        const particle = particles[index];
        const motion = reducedMotion.matches ? 0 : time * particle.drift;
        const x = particle.x * width + Math.sin(motion * 0.23 + particle.phase) * 13;
        const y = particle.y * height + Math.cos(motion * 0.19 + particle.phase) * 9;
        const flicker = reducedMotion.matches ? 1 : 0.68 + Math.sin(motion * 1.7 + particle.phase) * 0.28;

        context.beginPath();
        context.arc(x, y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = colors[particle.hue];
        context.globalAlpha = clamp(flicker, 0.22, 0.96);
        context.shadowColor = colors[particle.hue];
        context.shadowBlur = particle.radius > 2 ? 12 : 5;
        context.fill();
      }
      context.restore();
    };

    const render = (now, force = false) => {
      if (!force && !reducedMotion.matches && now - lastFrame < 20) {
        frame = window.requestAnimationFrame(render);
        return;
      }
      lastFrame = now;

      pointerX = ease(pointerX, targetX, reducedMotion.matches ? 1 : 0.075);
      pointerY = ease(pointerY, targetY, reducedMotion.matches ? 1 : 0.075);

      const isDark = theme === 'dark';
      const time = reducedMotion.matches ? 0 : (now - startedAt) / 1000;
      const compact = width < 620;

      context.save();
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      fillBackdrop(isDark, time);
      drawOrbits(isDark, time);

      const ribbons = [
        {
          baseY: 0.7,
          amplitude: 0.19,
          frequency: 1.04,
          phase: -0.62,
          speed: 0.16,
          tilt: -0.16,
          spacing: 3.35,
          alpha: isDark ? 0.17 : 0.085,
          hueStart: 198,
          hueEnd: 224,
          lines: 23,
          mobileLines: 14,
          magnetism: 0.046,
          parallax: 0.025
        },
        {
          baseY: 0.4,
          amplitude: 0.17,
          frequency: 0.9,
          phase: 1.02,
          speed: -0.13,
          tilt: 0.1,
          spacing: 3.1,
          alpha: isDark ? 0.13 : 0.065,
          hueStart: 214,
          hueEnd: 246,
          lines: 19,
          mobileLines: 11,
          magnetism: 0.035,
          parallax: -0.018
        },
        {
          baseY: 0.79,
          amplitude: 0.15,
          frequency: 1.22,
          phase: 2.4,
          speed: 0.11,
          tilt: 0.18,
          spacing: 3,
          alpha: isDark ? 0.14 : 0.07,
          hueStart: 236,
          hueEnd: 270,
          lines: 18,
          mobileLines: 10,
          magnetism: 0.04,
          parallax: 0.018
        }
      ];

      ribbons.forEach((ribbon) => drawRibbon(ribbon, isDark, time, compact));
      drawParticles(isDark, time, compact);
      context.restore();

      if (!reducedMotion.matches && visible) frame = window.requestAnimationFrame(render);
      else frame = 0;
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      render(performance.now(), true);
    };

    const handlePointerMove = (event) => {
      if (reducedMotion.matches || !finePointer.matches) return;
      const bounds = host.getBoundingClientRect();
      targetX = clamp((event.clientX - bounds.left) / Math.max(bounds.width, 1), 0, 1);
      targetY = clamp((event.clientY - bounds.top) / Math.max(bounds.height, 1), 0, 1);
    };

    const resetPointer = () => {
      targetX = 0.5;
      targetY = 0.5;
    };

    const startAnimation = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      if (!reducedMotion.matches && visible) frame = window.requestAnimationFrame(render);
      else render(performance.now(), true);
    };

    const handleVisibility = () => {
      visible = document.visibilityState === 'visible';
      startAnimation();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    host.addEventListener('pointermove', handlePointerMove, { passive: true });
    host.addEventListener('pointerleave', resetPointer);
    document.addEventListener('visibilitychange', handleVisibility);
    reducedMotion.addEventListener?.('change', startAnimation);
    finePointer.addEventListener?.('change', resetPointer);
    redrawTheme = () => render(performance.now(), true);
    resize();
    startAnimation();

    return () => {
      redrawTheme = null;
      resizeObserver.disconnect();
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('pointerleave', resetPointer);
      document.removeEventListener('visibilitychange', handleVisibility);
      reducedMotion.removeEventListener?.('change', startAnimation);
      finePointer.removeEventListener?.('change', resetPointer);
      if (frame) window.cancelAnimationFrame(frame);
    };
  });
</script>

<div class="auth-wave-background" aria-hidden="true">
  <canvas bind:this={canvas} class="auth-wave-canvas"></canvas>
</div>
