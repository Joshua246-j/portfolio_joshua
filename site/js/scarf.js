// Real-time WebGL vertex-shader cloth simulation for the samurai's crimson scarf
// Tucked seamlessly behind traveller-body.webp's opaque wrapped collar — zero seam or gap.
// Features multi-harmonic travelling waves, crest/trough silk lighting, and warm sun rim catch.
(() => {
  const canvas = document.getElementById('scarf-canvas');
  const fallbackImg = document.getElementById('scarf-fallback');
  if (!canvas) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0;
  let running = true;
  let ready = false;
  let windBias = 0;
  let scrollBoost = 0;
  let lastScrollY = scrollY;
  let lastFrame = performance.now();
  let elapsed = 0;
  let glCleanup = null;
  let drawFrame = null;

  const scarfSrc = canvas.dataset.src || 'art/traveller-scarf.webp';
  const anchorU = parseFloat(canvas.dataset.pinU || '0.062');
  const anchorV = parseFloat(canvas.dataset.pinV || '0.35');
  const img = new Image();
  img.decoding = 'async';

  function showStaticFallback(show) {
    if (fallbackImg) fallbackImg.style.opacity = show ? '1' : '0';
    canvas.style.opacity = show ? '0' : '1';
  }

  function initWebGL() {
    let gl = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        powerPreference: 'default',
      });
    } catch {
      return null;
    }
    if (!gl) return null;

    const vertSrc = `
      attribute vec2 a_pos;
      attribute vec2 a_uv;
      uniform float u_time;
      uniform float u_gust;
      uniform float u_anchor_u;
      uniform float u_anchor_v;
      varying vec2 v_uv;
      varying float v_shade;
      varying float v_rim;

      void main() {
        v_uv = a_uv;
        // Firmly pinned from u=0 up past the collar overlap (u_anchor_u), loosening smoothly to trailing tips
        float free = max(0.0, (a_pos.x - u_anchor_u) / max(0.001, 1.0 - u_anchor_u));
        float pin = pow(free, 1.38);
        float tip = pow(free, 2.05);

        float f1 = free * 6.8 - u_time * 2.95;
        float f2 = free * 12.6 - u_time * 4.85 + a_pos.y * 2.2;
        float f3 = free * 3.8 - u_time * 1.35;

        float gustAmp = 1.0 + u_gust * 0.62;
        float w1 = sin(f1) * 0.095;
        float w2 = sin(f2) * 0.028;
        float w3 = cos(f3) * 0.036;
        float dy = (w1 + w2 + w3) * pin * gustAmp;

        // Longitudinal billow away from neck on stronger mountain gusts
        float dx = (cos(f1 * 0.72) * 0.014 + u_gust * 0.022) * tip;

        // Organic silk fold crest/trough shading
        float slope = cos(f1) * 0.62 + cos(f2) * 0.38;
        v_shade = 1.0 + slope * 0.16 * pin;

        // Subtle warm crimson rim light catch along the upper edge facing the red sun
        float upperEdge = clamp(1.0 - a_pos.y * 1.85, 0.0, 1.0);
        v_rim = upperEdge * (0.45 + 0.55 * max(0.0, slope)) * free;

        float lift = (a_pos.y - u_anchor_v) * 0.036 * tip * sin(u_time * 2.05 + free * 2.0);
        vec2 p = vec2(a_pos.x + dx, a_pos.y + dy + lift);

        gl_Position = vec4(p.x * 2.0 - 1.0, (1.0 - p.y) * 2.0 - 1.0, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 v_uv;
      varying float v_shade;
      varying float v_rim;
      uniform sampler2D u_tex;

      void main() {
        vec4 c = texture2D(u_tex, v_uv);
        if (c.a < 0.015) discard;
        vec3 sunBounce = vec3(0.86, 0.14, 0.22) * (v_rim * 0.14);
        vec3 lit = clamp(c.rgb * v_shade + sunBounce, 0.0, 1.0);
        gl_FragColor = vec4(lit, c.a);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    gl.useProgram(prog);

    const cols = 32;
    const rows = 12;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const v = r / rows;
        pos.push(u, v);
        uv.push(u, v);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i0 = r * (cols + 1) + c;
        const i1 = i0 + 1;
        const i2 = (r + 1) * (cols + 1) + c;
        const i3 = i2 + 1;
        idx.push(i0, i2, i1, i1, i2, i3);
      }
    }

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    const aUv = gl.getAttribLocation(prog, 'a_uv');
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uGust = gl.getUniformLocation(prog, 'u_gust');
    const uAnchorU = gl.getUniformLocation(prog, 'u_anchor_u');
    const uAnchorV = gl.getUniformLocation(prog, 'u_anchor_v');
    gl.uniform1f(uAnchorU, anchorU);
    gl.uniform1f(uAnchorV, anchorV);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    glCleanup = () => {
      gl.deleteTexture(tex);
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(prog);
    };

    return (t, gust) => {
      const cw = canvas.clientWidth || img.naturalWidth || 680;
      const ch = canvas.clientHeight || img.naturalHeight || 316;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const tw = Math.round(cw * dpr);
      const th = Math.round(ch * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uGust, gust);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  function initCanvas2D() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const slices = 38;
    return (t, gust) => {
      const cw = canvas.clientWidth || img.naturalWidth || 680;
      const ch = canvas.clientHeight || img.naturalHeight || 316;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const tw = Math.round(cw * dpr);
      const th = Math.round(ch * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const sw = img.naturalWidth / slices;
      const dw = cw / slices;
      for (let i = 0; i < slices; i++) {
        const u = i / slices;
        const free = Math.max(0, (u - anchorU) / Math.max(0.001, 1 - anchorU));
        const pin = Math.pow(free, 1.38);
        const amp = (Math.sin(free * 6.8 - t * 2.95) * 0.09 + Math.cos(free * 3.8 - t * 1.35) * 0.032) * (1 + gust * 0.6);
        const dy = amp * ch * pin;
        ctx.drawImage(img, i * sw, 0, sw + 0.6, img.naturalHeight, i * dw, dy, dw + 0.8, ch);
      }
    };
  }

  function render(now) {
    if (!running || !ready || reduced.matches) {
      raf = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    elapsed += dt;

    const dy = Math.abs(scrollY - lastScrollY);
    lastScrollY = scrollY;
    const boostLerp = 1 - Math.exp(-5.0 * dt);
    scrollBoost = scrollBoost * (1 - boostLerp) + Math.min(1.45, dy * 0.03) * boostLerp;
    const gust = Math.max(-0.35, Math.min(1.25, Math.sin(elapsed * 0.68) * 0.35 + Math.abs(windBias) * 0.34 + scrollBoost));

    if (drawFrame) drawFrame(elapsed, gust);
    window.CrimsonSound?.setWindEnergy(Math.max(0, Math.min(1, gust * 0.65)));
    raf = requestAnimationFrame(render);
  }

  function start() {
    if (!ready || reduced.matches) {
      showStaticFallback(true);
      return;
    }
    if (!drawFrame) {
      drawFrame = initWebGL();
      canvas.dataset.renderer = drawFrame ? 'webgl' : 'canvas2d';
      if (!drawFrame) drawFrame = initCanvas2D();
    }
    if (!drawFrame) {
      showStaticFallback(true);
      return;
    }
    // Render frame 0 synchronously before revealing canvas so scarf never flashes faint/blank
    drawFrame(elapsed, 0);
    showStaticFallback(false);
    running = true;
    lastFrame = performance.now();
    if (!raf) raf = requestAnimationFrame(render);
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    drawFrame = null;
    if (glCleanup) glCleanup();
    glCleanup = null;
    showStaticFallback(true);
  });

  img.onload = () => {
    ready = true;
    start();
  };
  img.src = scarfSrc;

  const hero = document.getElementById('prologue');
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting;
        running = Boolean(visible) && !reduced.matches;
        if (running && ready && !raf) {
          lastFrame = performance.now();
          raf = requestAnimationFrame(render);
        }
      },
      { threshold: 0.02 },
    ).observe(hero);
  }

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      windBias = (e.clientX / innerWidth - 0.5) * 2;
    },
    { passive: true },
  );

  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      running = false;
      showStaticFallback(true);
    } else {
      start();
    }
  });

  addEventListener('pagehide', () => {
    if (glCleanup) glCleanup();
  });
})();
