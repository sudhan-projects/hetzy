
/* TINY US — single-player pixel boss battle. No libraries required. */
(() => {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const W = 960, H = 540, FLOOR = 430;
  const $ = id => document.getElementById(id);

  const heroImage = new Image();
  heroImage.src = 'assets/game/hero.png';

  const bossImage = new Image();
  bossImage.src = 'assets/game/boss.png';

  const ui = {
    heroBar: $('heroBar'),
    bossBar: $('bossBar'),
    heroHp: $('heroHp'),
    bossHp: $('bossHp'),
    message: $('gameMessage'),
    overlay: $('tinyOverlay'),
    overlayTitle: $('tinyOverlayTitle'),
    overlayText: $('tinyOverlayText'),
    overlayCake: $('tinyOverlayCake'),
    retry: $('tinyRetryBtn')
  };

  const keys = { left: false, right: false };

  let state = 'ready';
  let lastTime = 0;
  let elapsed = 0;
  let lastHeroHit = -999;
  let lastBossShot = 0;

  let particles = [];
  let projectiles = [];
  let shake = 0;
  let victoryTimer = 0;

  const hero = {
    x: 130,
    y: FLOOR - 132,
    w: 104,
    h: 132,
    hp: 5,
    maxHp: 5,
    vy: 0,
    grounded: true,
    invulnerable: 0,
    facing: 1
  };

  const boss = {
    x: 750,
    y: FLOOR - 178,
    w: 108,
    h: 178,
    hp: 100,
    maxHp: 100,
    bob: 0,
    hurt: 0
  };

  function resizeCanvas() {
    ctx.imageSmoothingEnabled = false;
  }

  function setMessage(message) {
    if (ui.message) ui.message.textContent = message;
  }

  function updateHud() {
    if (ui.heroHp) {
      ui.heroHp.textContent = `${hero.hp}/${hero.maxHp}`;
    }

    if (ui.bossHp) {
      ui.bossHp.textContent = `${boss.hp}/${boss.maxHp}`;
    }

    if (ui.heroBar) {
      ui.heroBar.style.width =
        `${hero.hp / hero.maxHp * 100}%`;
    }

    if (ui.bossBar) {
      ui.bossBar.style.width =
        `${boss.hp / boss.maxHp * 100}%`;
    }
  }

  function overlay(title, message, cake = false) {
    if (!ui.overlay) return;

    if (ui.overlayTitle) {
      ui.overlayTitle.textContent = title;
    }

    if (ui.overlayText) {
      ui.overlayText.textContent = message;
    }

    if (ui.overlayCake) {
      ui.overlayCake.hidden = !cake;
    }

    if (ui.retry) {
      ui.retry.textContent = cake ? 'Play again ♡' : 'Try again';
    }

    ui.overlay.hidden = false;
  }

  function resetGame() {
    hero.x = 130;
    hero.y = FLOOR - hero.h;
    hero.hp = 5;
    hero.vy = 0;
    hero.grounded = true;
    hero.invulnerable = 0;

    boss.x = 730;
    boss.hp = 100;
    boss.hurt = 0;
    boss.bob = 0;

    particles = [];
    projectiles = [];
    shake = 0;
    elapsed = 0;
    lastHeroHit = -999;
    lastBossShot = 0;

    state = 'playing';

    if (ui.overlay) ui.overlay.hidden = true;

    updateHud();

    setMessage(
      'Move close, dodge the purple orbs, and hit the boss!'
    );
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(x),
      Math.round(y),
      Math.round(w),
      Math.round(h)
    );
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(str, x, y, size, color, align = 'left') {
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawBackground(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);

    sky.addColorStop(0, '#21183e');
    sky.addColorStop(0.65, '#48305f');
    sky.addColorStop(1, '#9b5f83');

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    circle(790, 92, 43, '#ffe8c4');
    circle(808, 79, 39, '#302044');

    for (let i = 0; i < 58; i++) {
      const x = (i * 173 + Math.sin(t * 0.0005 + i) * 12) % W;
      const y = (i * 67) % 260;

      rect(
        x,
        y,
        3,
        3,
        i % 3 === 0 ? '#ffd9ee' : '#d9d0ff'
      );
    }

    // Castle silhouette
    rect(0, 275, W, 155, '#302044');

    for (let x = 0; x < W; x += 170) {
      rect(x + 18, 230, 90, 200, '#39264e');
      rect(x + 5, 220, 116, 22, '#51345f');
      rect(x + 34, 195, 16, 38, '#51345f');
      rect(x + 81, 195, 16, 38, '#51345f');
      rect(x + 51, 320, 24, 55, '#211832');
    }

    // Glowing windows
    for (let x = 55; x < W; x += 170) {
      rect(x, 290, 12, 24, '#f6b5ca');
      rect(x + 65, 290, 12, 24, '#f6b5ca');
    }

    // Foreground platform
    rect(0, FLOOR, W, H - FLOOR, '#35264d');
    rect(0, FLOOR, W, 13, '#9b668d');

    for (let x = 0; x < W; x += 48) {
      rect(x, FLOOR + 23, 30, 5, '#61436f');
      rect(x + 18, FLOOR + 46, 18, 4, '#51385f');
    }

    // Decorative flowers and crystals
    for (let x = 35; x < W; x += 115) {
      rect(x, FLOOR - 10, 5, 10, '#8ed0a7');
      circle(x + 2, FLOOR - 16, 5, '#f3a9d0');
      circle(x + 9, FLOOR - 19, 4, '#f5d3e5');
    }
  }

  function drawCharacter(img, obj, isBoss, t) {
    const moving =
      !isBoss &&
      (keys.left || keys.right) &&
      hero.grounded;

    const bob = isBoss
      ? Math.sin(t * 0.004) * 5
      : (
          moving
            ? Math.abs(Math.sin(t * 0.018)) * 5
            : Math.sin(t * 0.003) * 2
        );

    const hurt = isBoss && boss.hurt > 0;

    const inv =
      !isBoss &&
      hero.invulnerable > 0 &&
      Math.floor(t / 90) % 2 === 0;

    if (inv) return;

    ctx.save();

    if (shake > 0 && isBoss) {
      ctx.translate(
        (Math.random() - 0.5) * shake,
        (Math.random() - 0.5) * shake
      );
    }

    const drawW = obj.w;
    const drawH = obj.h;

    if (img.complete && img.naturalWidth) {
      ctx.imageSmoothingEnabled = false;

      if (isBoss && hurt) {
        ctx.filter = 'brightness(1.8) saturate(1.4)';
      }

      ctx.drawImage(
        img,
        obj.x,
        obj.y + bob,
        drawW,
        drawH
      );

      ctx.filter = 'none';
    } else {
      // Fallback while sprite images load
      rect(
        obj.x + 20,
        obj.y + 20,
        drawW - 40,
        drawH - 20,
        isBoss ? '#24151c' : '#2a1838'
      );

      circle(
        obj.x + drawW / 2,
        obj.y + 35,
        25,
        isBoss ? '#b97858' : '#e8b08e'
      );
    }

    if (!isBoss && moving) {
      rect(obj.x + 25, obj.y + drawH - 7, 12, 5, '#ffe0f1');
      rect(obj.x + 65, obj.y + drawH - 7, 12, 5, '#ffe0f1');
    }

    ctx.restore();
  }

  function spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1.5 + Math.random() * 5;

      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 1,
        life: 35 + Math.random() * 25,
        max: 60,
        size: 3 + Math.random() * 5,
        color
      });
    }
  }

  function drawParticles(dt) {
    particles = particles.filter(p => p.life > 0);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= dt * 0.06;

      rect(p.x, p.y, p.size, p.size, p.color);
    }
  }

  function attack() {
    if (state !== 'playing' || elapsed - lastHeroHit < 480) {
      return;
    }

    lastHeroHit = elapsed;

    const heroCenter = hero.x + hero.w / 2;
    const bossCenter = boss.x + boss.w / 2;

    if (Math.abs(heroCenter - bossCenter) < 205) {
      boss.hp = Math.max(0, boss.hp - 20);
      boss.hurt = 220;
      shake = 8;

      spawnBurst(
        boss.x + 45,
        boss.y + 65,
        '#ffc5ed',
        18
      );

      spawnBurst(
        boss.x + 70,
        boss.y + 75,
        '#bda4ff',
        10
      );

      setMessage([
        'A direct hit! The boss is wobbling!',
        'Nice move! Keep attacking!',
        'The final boss is almost finished!'
      ][Math.floor(Math.random() * 3)]);

      updateHud();

      if (boss.hp === 0) {
        state = 'victory';
        victoryTimer = 0;

        spawnBurst(
          boss.x + 60,
          boss.y + 70,
          '#ffb6df',
          90
        );

        spawnBurst(
          boss.x + 60,
          boss.y + 70,
          '#ffe7a6',
          70
        );

        setMessage(
          'BOSS DEFEATED! A birthday surprise is appearing…'
        );
      }
    } else {
      setMessage(
        'Get closer to the boss before using your magic attack!'
      );
    }
  }

  function bossShot() {
    const fromX = boss.x + 20;
    const fromY = boss.y + 68;
    const targetX = hero.x + hero.w / 2;
    const targetY = hero.y + 65;

    const dx = targetX - fromX;
    const dy = targetY - fromY;
    const len = Math.hypot(dx, dy) || 1;

    projectiles.push({
      x: fromX,
      y: fromY,
      vx: dx / len * 5.2,
      vy: dy / len * 5.2,
      r: 13
    });

    spawnBurst(fromX, fromY, '#b99aff', 8);
  }

  // Main game update
  function update(dt) {
    elapsed += dt;

    if (shake > 0) {
      shake = Math.max(0, shake - dt * 0.035);
    }

    if (boss.hurt > 0) {
      boss.hurt -= dt;
    }

    if (state === 'playing') {
      const speed = dt * 0.34;

      if (keys.left) {
        hero.x -= speed;
        hero.facing = -1;
      }

      if (keys.right) {
        hero.x += speed;
        hero.facing = 1;
      }

      hero.x = Math.max(10, Math.min(590, hero.x));

      // Correct jump physics
      const delta = dt / 1000;

      if (!hero.grounded) {
        hero.vy += 1800 * delta;
        hero.y += hero.vy * delta;

        if (hero.y >= FLOOR - hero.h) {
          hero.y = FLOOR - hero.h;
          hero.vy = 0;
          hero.grounded = true;
        }
      }

      if (elapsed - lastBossShot > 2100) {
        lastBossShot = elapsed;
        bossShot();

        setMessage(
          'The boss is charging a purple attack — dodge it!'
        );
      }

      projectiles = projectiles.filter(
        p =>
          p.x > -30 &&
          p.x < W + 30 &&
          p.y > -30 &&
          p.y < H + 30
      );

      for (const p of projectiles) {
        p.x += p.vx * (dt * 0.06);
        p.y += p.vy * (dt * 0.06);

        if (
          hero.invulnerable <= 0 &&
          Math.hypot(
            p.x - (hero.x + hero.w / 2),
            p.y - (hero.y + hero.h / 2)
          ) < 42
        ) {
          p.x = -100;
          hero.hp = Math.max(0, hero.hp - 1);
          hero.invulnerable = 1050;

          spawnBurst(
            hero.x + 50,
            hero.y + 60,
            '#ffb4d5',
            15
          );

          updateHud();

          setMessage('You got hit! Dodge the next purple orb!');

          if (hero.hp === 0) {
            hero.hp = 5;
            updateHud();

            setMessage(
              'Quick recovery! You get another chance — keep going!'
            );
          }
        }
      }

      if (hero.invulnerable > 0) {
        hero.invulnerable -= dt;
      }
    }

    if (state === 'victory') {
      victoryTimer += dt;

      if (victoryTimer > 1700) {
        if (ui.overlayCake) {
          ui.overlayCake.hidden = false;
        }

        if (ui.overlayTitle) {
          ui.overlayTitle.textContent = 'UNNODA CAKE EDUTHUKKO HETZYY KUTTY !';
        }

        if (ui.overlayText) {
          ui.overlayText.textContent =
            'Ennala mudinja chinna cake, Mudinja saaptu kaami 😹💌';
        }

        if (ui.retry) {
          ui.retry.textContent = 'Play again ♡';
        }

        if (ui.overlay) {
          ui.overlay.hidden = false;
        }
      }
    }
  }

  function draw(dt) {
    drawBackground(elapsed);

    // Stage lighting
    const glow = ctx.createRadialGradient(
      480, 390, 20,
      480, 390, 430
    );

    glow.addColorStop(0, '#f5a5d21c');
    glow.addColorStop(1, '#00000000');

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Boss magic projectiles
    for (const p of projectiles) {
      circle(p.x, p.y, p.r + 7, '#8c5bce55');
      circle(p.x, p.y, p.r, '#9c75f6');
      circle(p.x - 4, p.y - 4, 4, '#f1d8ff');
    }

    drawCharacter(heroImage, hero, false, elapsed);
    drawCharacter(bossImage, boss, true, elapsed);

    // Hero magic slash
    if (elapsed - lastHeroHit < 180) {
      ctx.save();

      ctx.globalAlpha =
        1 - (elapsed - lastHeroHit) / 180;

      ctx.strokeStyle = '#ffd4f1';
      ctx.lineWidth = 9;
      ctx.beginPath();

      ctx.arc(
        hero.x + hero.w + 12,
        hero.y + 65,
        43,
        -0.9,
        0.9
      );

      ctx.stroke();
      ctx.restore();
    }

    drawParticles(dt);

    // Labels
    text(
      'HETZY',
      hero.x + hero.w / 2,
      FLOOR + 38,
      13,
      '#ffe8f6',
      'center'
    );

    text(
      'THE FINAL BOSS',
      boss.x + boss.w / 2,
      FLOOR + 38,
      13,
      '#f0d9ff',
      'center'
    );

    if (state === 'victory') {
      // Pixel explosion around boss
      for (let i = 0; i < 7; i++) {
        const a = elapsed * 0.004 + i * Math.PI * 2 / 7;

        circle(
          boss.x + 60 + Math.cos(a) * 95,
          boss.y + 70 + Math.sin(a) * 75,
          5,
          '#ffe4a6'
        );
      }
    }
  }

  // Animation loop
  function frame(now) {
    const dt = Math.min(34, now - lastTime || 16);
    lastTime = now;

    const gameScreen = $('tiny-us');

    if (gameScreen && gameScreen.classList.contains('active')) {
      update(dt);
      draw(dt);
    }

    requestAnimationFrame(frame);
  }

  // Hold-to-move buttons
  function bindHold(id, dir) {
    const button = $(id);

    if (!button) return;

    button.addEventListener('pointerdown', e => {
      e.preventDefault();
      keys[dir] = true;

      if (button.setPointerCapture) {
        button.setPointerCapture(e.pointerId);
      }
    });

    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(
      eventName => {
        button.addEventListener(eventName, () => {
          keys[dir] = false;
        });
      }
    );
  }

  bindHold('leftBtn', 'left');
  bindHold('rightBtn', 'right');

  // One shared jump function
  function jump() {
    if (state !== 'playing' || !hero.grounded) {
      return;
    }

    hero.vy = -650;
    hero.grounded = false;
  }

  // Jump button: touch, mouse and keyboard activation
  const jumpButton = $('jumpBtn');

  if (jumpButton) {
    jumpButton.addEventListener('pointerdown', e => {
      e.preventDefault();
      jump();
    });

    jumpButton.addEventListener('click', jump);
  }

  // Attack button
  const attackButton = $('attackBtn');

  if (attackButton) {
    attackButton.addEventListener('click', attack);
  }

  // Optional start button
  const startButton = $('tinyStartBtn');

  if (startButton) {
    startButton.addEventListener('click', resetGame);
  }

  // Retry button
  const retryButton = $('tinyRetryBtn');

  if (retryButton) {
    retryButton.addEventListener('click', resetGame);
  }

  // Keyboard controls
  window.addEventListener('keydown', e => {
    const key = e.key;

    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(key)
    ) {
      e.preventDefault();
    }

    if (key === 'ArrowLeft' || key.toLowerCase() === 'a') {
      keys.left = true;
    }

    if (key === 'ArrowRight' || key.toLowerCase() === 'd') {
      keys.right = true;
    }

    // Up Arrow, Spacebar and W jump
    if (
      key === 'ArrowUp' ||
      key === ' ' ||
      key.toLowerCase() === 'w'
    ) {
      jump();
    }

    if (
      key.toLowerCase() === 'f' ||
      key === 'Enter'
    ) {
      attack();
    }
  });

  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
      keys.left = false;
    }

    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
      keys.right = false;
    }
  });

  updateHud();
  resizeCanvas();

  overlay(
    'READY, HERO?',
    'Move with A/D or the arrow buttons. Jump over the boss magic and press ATTACK when you are close enough.'
  );

  requestAnimationFrame(frame);
})();
