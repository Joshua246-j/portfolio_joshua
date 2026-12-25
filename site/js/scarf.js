// Real-time WebGL vertex-shader cloth simulation for the samurai's crimson scarf.
// KEY FIX: Expands vertex canvas vertically with padded clip-space margin so travelling waves
// NEVER clip flat at the top/bottom edges, and locks the left collar root seamlessly behind
// traveller-body.webp's wrapped neck fold with zero gap or sliding.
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
  const anchorU = parseFloat(canvas.dataset.pinU || '0.0875');
  const anchorV = parseFloat(canvas.dataset.pinV || '0.3898');
  // Padding factor matched with CSS .scarf-canvas (inset: -38% -6% -38% 0)
  // Maps normalized texture coordinates (0..1) seamlessly inside the padded render box!
  const PAD_Y_SCALE = 1.0 / 1.76; // 1 / (1 + 0.38*2)
  const PAD_X_SCALE = 1.0 / 1.06; // 1 / (1 + 0.06)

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
      uniform float u_pad_x;
      uniform float u_pad_y;
      varying vec2 v_uv;
      varying float v_shade;
      varying float v_rim;

      void main() {
        v_uv = a_uv;
        // Strictly pinned from u=0 through u_anchor_u (behind collar wrap -> ZERO seam!)
        float free = max(0.0, (a_pos.x - u_anchor_u) / max(0.001, 1.0 - u_anchor_u));
        // Smooth quadratic ease so fabric exits the collar tangentially without a kink
        float pin = free * free * (1.35 - 0.35 * free);
        float tip = pow(free, 1.85);

        // Coherent travelling silk wave (primary swell + secondary ripple + slow breath lift)
        float f1 = free * 5.8 - u_time * 2.55;
        float f2 = free * 10.4 - u_time * 4.2 + a_pos.y * 1.9;
        float f3 = free * 2.8 - u_time * 1.1;

        float gustAmp = 1.0 + u_gust * 0.45;
        float w1 = sin(f1) * 0.135;
        float w2 = sin(f2) * 0.036;
        float w3 = cos(f3) * 0.045;
        float dy = (w1 + w2 + w3) * pin * gustAmp;

        // Subtle aerodynamic stretch outward along wind direction
        float dx = (0.012 * cos(f1 * 0.65) + u_gust * 0.025) * tip;

        // Natural trailing tassel fan/billow
        float lift = (a_pos.y - u_anchor_v) * 0.065 * tip * sin(u_time * 1.95 + free * 2.3);

        // Cloth fold shading (lit crests, deeper troughs)
        float slope = cos(f1) * 0.68 + cos(f2) * 0.32;
        v_shade = 1.0 + slope * 0.17 * pin;

        // Warm crimson sun rim catch along upper silhouette
        float upperEdge = clamp(1.0 - a_pos.y * 1.9, 0.0, 1.0);
        v_rim = upperEdge * (0.4 + 0.6 * max(0.0, slope)) * free;

        // Map original (0..1) box centered inside padded WebGL canvas so waves NEVER clip!
        float px = (a_pos.x + dx) * u_pad_x;
        float py = 0.5 + (a_pos.y + dy + lift - 0.5) * u_pad_y;

        gl_Position = vec4(px * 2.0 - 1.0, (1.0 - py) * 2.0 - 1.0, 0.0, 1.0);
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
        if (c.a < 0.02) discard;
        vec3 sunBounce = vec3(0.88, 0.15, 0.22) * (v_rim * 0.14);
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

    const cols = 40;
    const rows = 14;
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
    gl.uniform1f(gl.getUniformLocation(prog, 'u_anchor_u'), anchorU);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_anchor_v'), anchorV);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_pad_x'), PAD_X_SCALE);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_pad_y'), PAD_Y_SCALE);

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
      const cw = canvas.clientWidth || Math.round((img.naturalWidth || 697) * 1.06);
      const ch = canvas.clientHeight || Math.round((img.naturalHeight || 335) * 1.76);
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
    const slices = 42;
    return (t, gust) => {
      const cw = canvas.clientWidth || 720;
      const ch = canvas.clientHeight || 580;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const tw = Math.round(cw * dpr);
      const th = Math.round(ch * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      const innerW = cw * PAD_X_SCALE;
      const innerH = ch * PAD_Y_SCALE;
      const offY = (ch - innerH) * 0.5;
      const sw = img.naturalWidth / slices;
      const dw = innerW / slices;
      for (let i = 0; i < slices; i++) {
        const u = i / slices;
        const free = Math.max(0, (u - anchorU) / Math.max(0.001, 1 - anchorU));
        const pin = free * free * (1.35 - 0.35 * free);
        const amp = (Math.sin(free * 5.8 - t * 2.55) * 0.13 + Math.cos(free * 2.8 - t * 1.1) * 0.04) * (1 + gust * 0.45);
        const dy = amp * innerH * pin;
        ctx.drawImage(img, i * sw, 0, sw + 0.6, img.naturalHeight, i * dw, offY + dy, dw + 0.8, innerH);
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
    const boostLerp = 1 - Math.exp(-4.5 * dt);
    scrollBoost = scrollBoost * (1 - boostLerp) + Math.min(0.85, dy * 0.018) * boostLerp;
    const gust = Math.max(-0.2, Math.min(0.95, Math.sin(elapsed * 0.58) * 0.25 + Math.abs(windBias) * 0.28 + scrollBoost));

    if (drawFrame) drawFrame(elapsed, gust);
    window.CrimsonSound?.setWindEnergy(Math.max(0, Math.min(1, gust * 0.58)));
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
