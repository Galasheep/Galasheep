{
  // Home slideshow: each clip shows for a few seconds, then cross-fades to the next.
  // Local clips are <video>; YouTube / Vimeo clips get a muted background player while they are on screen.
  const hero = document.querySelector('.hero');
  if (hero) {
    const slides = [...hero.querySelectorAll('.slide')], bars = [...hero.querySelectorAll('.bar i')];
    const label = hero.querySelector('.hero-label');
    const secs = (+hero.dataset.seconds || 8) * 1000;
    const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const bgUrl = (e, start) => {
      const [src, id] = e.split(':');
      return src === 'yt'
        ? `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&loop=1&playlist=${id}&start=${start}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`
        : `https://player.vimeo.com/video/${id}?background=1&autoplay=1&muted=1&loop=1&dnt=1#t=${start}s`;
    };
    const fit = f => {                           // cover the slideshow with a 16:9 player
      const w = hero.clientWidth, h = hero.clientHeight, fw = Math.max(w, h * 16 / 9) * 1.2;   // a little larger, so the player's own buttons fall outside the frame
      f.style.width = Math.ceil(fw) + 'px'; f.style.height = Math.ceil(fw * 9 / 16) + 'px';
    };
    const load = s => {
      if (s.dataset.embed && !s.querySelector('iframe')) {
        const f = document.createElement('iframe');
        f.allow = 'autoplay; encrypted-media'; f.tabIndex = -1; f.title = '';
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        f.addEventListener('load', () => setTimeout(() => f.classList.add('ready'), 2000));
        f.src = bgUrl(s.dataset.embed, s.dataset.start || 0);
        fit(f); s.appendChild(f);
      }
      const v = s.querySelector('video');
      if (v) { v.preload = 'auto'; v.currentTime = +s.dataset.start || 0; if (!still) v.play().catch(() => {}); }
    };
    const unload = s => {
      const v = s.querySelector('video'); if (v) v.pause();
      const f = s.querySelector('iframe'); if (f) setTimeout(() => { if (!s.classList.contains('on')) f.remove(); }, 1000);
    };
    let cur = 0, t0 = 0, paused = false, left = secs, pre = false;
    const go = n => {
      unload(slides[cur]);
      cur = (n + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('on', i === cur));
      bars.forEach((b, i) => b.style.setProperty('--p', i < cur ? '100%' : '0%'));
      label.textContent = slides[cur].dataset.label; label.href = slides[cur].dataset.href;
      load(slides[cur]);
      t0 = performance.now(); left = secs; pre = false;
    };
    const tick = now => {
      if (!paused && !still) {
        const p = Math.min(1, (now - t0) / secs);
        bars[cur].style.setProperty('--p', p * 100 + '%');
        if (now - t0 > secs - 4000 && !pre) { pre = true; load(slides[(cur + 1) % slides.length]); }   // start the next player early so it is ready on time
        if (p >= 1) go(cur + 1);
      }
      requestAnimationFrame(tick);
    };
    hero.querySelectorAll('.bar').forEach((b, i) => b.addEventListener('click', () => go(i)));
    addEventListener('resize', () => hero.querySelectorAll('iframe').forEach(fit));
    go(0); requestAnimationFrame(tick);
    // pause while the slideshow is off screen
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      const v = slides[cur].querySelector('video');
      if (e.isIntersecting) { if (paused) { t0 = performance.now() - (secs - left); paused = false; } if (v && !still) v.play().catch(() => {}); }
      else { left = secs - (performance.now() - t0); paused = true; if (v) v.pause(); }
    }).observe(hero);
  }

  // Home work grid: "Selected" shows the chosen projects; a category shows every project in it.
  // The filter lives in the address (#games, #all ...) so the menu links work from every page.
  const cards = [...document.querySelectorAll('.card')];
  if (cards.length) {
    const grid = document.querySelector('.cards'), chips = [...document.querySelectorAll('.chip')];
    const title = document.querySelector('.work-head h2'), count = document.querySelector('.count');
    const feat = cards.filter(c => c.dataset.feat).sort((a, b) => a.dataset.feat - b.dataset.feat);
    const apply = () => {
      let f = location.hash.slice(1);
      if (!chips.some(c => c.dataset.f === f)) f = 'featured';
      if (f === 'work') f = 'featured';
      const chip = chips.find(c => c.dataset.f === f);
      chips.forEach(c => c.classList.toggle('on', c === chip));
      const rank = c => c.dataset.corder !== undefined ? +c.dataset.corder : 1000 + cards.indexOf(c);
      const show = f === 'featured' ? feat : f === 'all' ? cards : cards.filter(c => c.dataset.cat === f).sort((a, b) => rank(a) - rank(b));
      cards.forEach(c => c.hidden = !show.includes(c));
      show.forEach(c => grid.appendChild(c));     // keep the chosen order
      title.textContent = f === 'featured' ? 'Selected Work' : chip.textContent;
      count.textContent = show.length + (show.length === 1 ? ' project' : ' projects');
      const more = document.querySelector('.all-link'); if (more) more.hidden = f !== 'featured';
      document.querySelectorAll('.menu a[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (f === 'featured' || f === 'all' ? 'work' : f)));
    };
    apply();
    addEventListener('hashchange', () => {
      apply();
      document.querySelector('.menu')?.classList.remove('open');
      document.getElementById('work').scrollIntoView();
    });
    if (location.hash && location.hash !== '#work') document.getElementById('work').scrollIntoView();
  }

  // Phone filter buttons: scroll sideways with arrows, the mouse wheel or by dragging; keep the chosen one in view
  const chipBar = document.querySelector('.chips');
  if (chipBar) {
    const wrap = document.createElement('div'); wrap.className = 'chips-wrap';
    chipBar.before(wrap); wrap.appendChild(chipBar);
    const mk = (cls, txt, dir) => {
      const b = document.createElement('button'); b.className = 'chips-arrow ' + cls; b.type = 'button';
      b.setAttribute('aria-label', dir < 0 ? 'Scroll left' : 'Scroll right'); b.innerHTML = txt;
      b.addEventListener('click', () => chipBar.scrollBy({ left: dir * chipBar.clientWidth * .7 }));
      wrap.appendChild(b); return b;
    };
    const L = mk('l', '&#8249;', -1), R = mk('r', '&#8250;', 1);
    const upd = () => {
      const max = chipBar.scrollWidth - chipBar.clientWidth;
      L.hidden = chipBar.scrollLeft <= 4; R.hidden = chipBar.scrollLeft >= max - 4;
    };
    chipBar.addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd); upd();
    chipBar.addEventListener('wheel', e => {
      if (chipBar.scrollWidth <= chipBar.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      chipBar.scrollLeft += e.deltaY; e.preventDefault();
    }, { passive: false });
    let down = null, moved = false;
    chipBar.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = { x: e.clientX, s: chipBar.scrollLeft }; moved = false; } });
    addEventListener('pointermove', e => { if (down) { const d = e.clientX - down.x; if (Math.abs(d) > 4) moved = true; chipBar.style.scrollBehavior = 'auto'; chipBar.scrollLeft = down.s - d; } });
    addEventListener('pointerup', () => { down = null; chipBar.style.scrollBehavior = ''; });
    chipBar.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    const showOn = () => { const on = chipBar.querySelector('.chip.on'); if (on) chipBar.scrollTo({ left: on.offsetLeft - (chipBar.clientWidth - on.offsetWidth) / 2 }); setTimeout(upd, 400); };
    addEventListener('hashchange', showOn); showOn();
  }

  // Contact page: copy the email address
  document.querySelectorAll('button.copy').forEach(b => b.addEventListener('click', () => {
    const done = () => { b.textContent = 'Copied!'; b.classList.add('done'); setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done'); }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, () => {});
  }));

  // Project videos: a thumbnail first; the YouTube/Vimeo player loads only when needed.
  //  - desktop: starts (muted) when the mouse moves over it
  //  - phone: plays (muted) the one that is on screen
  //  - only one video on the page: starts right away (muted)
  //  - a click loads it with sound
  const lites = [...document.querySelectorAll('.embed.lite')];
  const send = (box, cmd) => {
    const f = box.querySelector('iframe');
    if (!f || !f.contentWindow) return;
    const msg = box.dataset.kind === 'yt'
      ? JSON.stringify({ event: 'command', func: cmd === 'play' ? 'playVideo' : 'pauseVideo', args: [] })
      : JSON.stringify({ method: cmd });
    f.contentWindow.postMessage(msg, '*');
  };
  const load = (box, muted) => {
    let f = box.querySelector('iframe');
    if (f) { send(box, 'play'); return; }
    let src = box.dataset.src + '&playsinline=1';
    if (box.dataset.kind === 'yt') src += '&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + (muted ? '&mute=1' : '');
    else src += '&autopause=0' + (muted ? '&muted=1' : '');
    f = document.createElement('iframe');
    f.src = src;
    f.title = 'Video';
    f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write; web-share';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.appendChild(f);
    box.classList.add('on');
  };
  const play = box => load(box, true);
  const pause = box => { if (!box.engaged) send(box, 'pause'); };
  lites.forEach(box => box.addEventListener('click', () => { box.engaged = true; load(box, false); }));
  // a click inside a loaded player moves focus into it: treat that video as "being watched"
  addEventListener('blur', () => setTimeout(() => {
    const b = lites.find(x => x.querySelector('iframe') === document.activeElement);
    if (b) b.engaged = true;
  }));
  if (lites.length === 1) {
    play(lites[0]);
  } else if (matchMedia('(hover:hover)').matches) {
    lites.forEach(box => {
      box.addEventListener('mouseenter', () => play(box));   // keeps playing after the mouse leaves
    });
  } else {
    // phone: play only the video nearest the middle of the screen (at least 60% visible)
    let current = null, tick = false;
    const pick = () => {
      tick = false;
      const vh = innerHeight, mid = vh / 2;
      let best = null, bestD = Infinity;
      lites.forEach(b => {
        const r = b.getBoundingClientRect();
        const vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / r.height;
        const d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (vis >= 0.6 && d < bestD) { best = b; bestD = d; }
      });
      if (best === current) return;
      if (current) pause(current);
      current = best;
      if (best) play(best);
    };
    const later = () => { if (!tick) { tick = true; requestAnimationFrame(pick); } };
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    pick();
  }

  // Thumbnails for Vimeo-only projects
  document.querySelectorAll('img[data-vthumb]').forEach(im => {
    fetch('https://vimeo.com/api/oembed.json?width=1280&url=https://vimeo.com/' + im.dataset.vthumb)
      .then(r => r.json()).then(d => { im.src = d.thumbnail_url; }).catch(() => {});
  });

  // Cards play a muted preview while hovered
  //  - data-video: local mp4
  //  - data-embed: "yt:ID" (YouTube) or "vm:ID" (Vimeo)
  const canHover = matchMedia('(hover:hover)').matches;
  const embedUrl = e => {
    const [src, id] = e.split(':');
    return src === 'yt'
      ? `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&loop=1&playlist=${id}&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`
      : `https://player.vimeo.com/video/${id}?background=1&autoplay=1&muted=1&loop=1&dnt=1`;
  };
  document.querySelectorAll('.card').forEach(card => {
    const t = card.querySelector('.card-media');
    if (!t.dataset.video && !t.dataset.embed) return;
    let el = null, timer = 0;
    const start = () => {
      if (t.dataset.video) {
        if (!el) {
          el = document.createElement('video');
          Object.assign(el, { muted: true, loop: true, playsInline: true, src: t.dataset.video });
          t.appendChild(el);
        }
        el.play().catch(() => {});
      } else {
        timer = setTimeout(() => {           // short delay so passing the mouse over cards doesn't load every player
          const w = t.clientWidth, h = t.clientHeight;
          const fw = Math.max(w, h * 16 / 9);
          el = document.createElement('iframe');
          el.allow = 'autoplay; encrypted-media';
          el.referrerPolicy = 'strict-origin-when-cross-origin';
          el.tabIndex = -1;
          el.style.width = Math.ceil(fw) + 'px';
          el.style.height = Math.ceil(fw * 9 / 16) + 'px';
          el.src = embedUrl(t.dataset.embed);
          t.appendChild(el);
        }, 150);
      }
    };
    const stop = () => {
      clearTimeout(timer);
      if (!el) return;
      if (el.tagName === 'VIDEO') el.pause();
      else { el.remove(); el = null; }
    };
    if (canHover) {
      card.addEventListener('mouseenter', start);
      card.addEventListener('mouseleave', stop);
    }
  });

  // Project pages: autoplay loops only while on screen (saves bandwidth and battery)
  const vids = document.querySelectorAll('.wvid video, .vgrid video');
  if (vids.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: '200px' });
    vids.forEach(v => { v.removeAttribute('autoplay'); io.observe(v); });
  }

  // Transparent videos (Wix "alpha" clips): top half = picture, bottom half = transparency mask.
  // Draw them on a WebGL canvas so the background colour shows through, like on the Wix site.
  document.querySelectorAll('video[data-alpha]').forEach(v => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!gl) { v.style.opacity = 1; return; }
    v.after(c);
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 uv;uniform sampler2D t;void main(){vec3 col=texture2D(t,vec2(uv.x,uv.y*.5)).rgb;float a=texture2D(t,vec2(uv.x,.5+uv.y*.5)).r;gl_FragColor=vec4(col*a,a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const draw = () => {
      if (v.readyState >= 2) {
        if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight / 2; gl.viewport(0, 0, c.width, c.height); }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!v.paused) loop();
    };
    const loop = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
    v.addEventListener('play', loop);
    v.addEventListener('loadeddata', draw);
  });

  // Lightbox for project images
  const lb = document.querySelector('.lb');
  if (lb) {
    const pics = [...document.querySelectorAll('.ph[data-full]')];
    const im = lb.querySelector('img');
    let i = 0;
    const show = n => { i = (n + pics.length) % pics.length; im.src = pics[i].dataset.full; };
    const close = () => { lb.hidden = true; pics[i]?.focus(); };
    pics.forEach((p, n) => p.addEventListener('click', () => { show(n); lb.hidden = false; lb.querySelector('.lb-x').focus(); }));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-p').addEventListener('click', e => { e.stopPropagation(); show(i - 1); });
    lb.querySelector('.lb-n').addEventListener('click', e => { e.stopPropagation(); show(i + 1); });
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });
    if (pics.length < 2) lb.querySelectorAll('.lb-p,.lb-n').forEach(b => b.hidden = true);
  }
}
{
  // Light / dark mode switch (choice remembered in this browser)
  document.querySelectorAll('.theme-btn').forEach(b => b.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
  }));

  // Phone menu (burger button)
  const bt = document.querySelector('.burger'), menu = document.querySelector('.menu');
  if (bt && menu) {
    const set = open => { menu.classList.toggle('open', open); bt.setAttribute('aria-expanded', open); bt.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    bt.addEventListener('click', () => set(!menu.classList.contains('open')));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }
}
