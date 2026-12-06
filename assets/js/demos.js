/*
 * GameDemos — demo game playable berbasis canvas untuk materi GodotQuest.
 * Bukan Godot Engine: demo ini dibuat khusus untuk mengilustrasikan input,
 * gerakan, collision, fisika, skor, HUD, dan timer di materi terkait.
 */
const GameDemos = (() => {
  'use strict';

  const WIDTH = 640;
  const HEIGHT = 360;
  const activeInstances = new Set();

  const COLORS = {
    bg: '#070d18',
    panel: '#0d192b',
    line: 'rgba(148, 178, 255, 0.16)',
    text: '#e9f0ff',
    muted: '#8294b5',
    cyan: '#67e8f9',
    blue: '#4da3ff',
    green: '#4ade80',
    amber: '#fbbf24',
    pink: '#fb7ab8',
    violet: '#9d8cff'
  };

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function highlightCode(code) {
    if (typeof CodeEditor !== 'undefined' && typeof CodeEditor.highlight === 'function') {
      return CodeEditor.highlight(code);
    }
    return esc(code);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('Clipboard tidak tersedia');
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function drawGrid(ctx, step = 32, alpha = 0.05) {
    ctx.save();
    ctx.strokeStyle = `rgba(120, 170, 255, ${alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < WIDTH; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, HEIGHT);
    }
    for (let y = step; y < HEIGHT; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(WIDTH, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawTree(ctx, x, baseY, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 3, baseY - height * 0.42, 6, height * 0.42);
    for (let layer = 0; layer < 3; layer += 1) {
      const layerWidth = width * (1 - layer * 0.24);
      const layerY = baseY - height * (0.24 + layer * 0.22);
      ctx.beginPath();
      ctx.moveTo(x, layerY - height * 0.3);
      ctx.lineTo(x - layerWidth / 2, layerY);
      ctx.lineTo(x + layerWidth / 2, layerY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function makeParticles(state, x, y, count, color, speed = 120) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const force = rand(speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force - 30,
        life: rand(0.25, 0.55),
        maxLife: 0.55,
        color,
        size: rand(1.5, 3.5)
      });
    }
  }

  function updateParticles(state, dt) {
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 280 * dt;
      particle.vx *= 0.98;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);
  }

  function drawParticles(ctx, state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  /* ====================================================================== */
  /* Demo 1 — Platformer                                                    */
  /* ====================================================================== */

  const platformer = {
    label: 'Platformer',
    title: 'Platformer mini: gerak & lompat',
    description:
      'Gerakkan karakter, lompat antar platform, dan capai bendera. Atur SPEED, JUMP_VELOCITY, dan GRAVITY untuk merasakan efeknya langsung.',
    controls: 'A / D atau ← / → bergerak · W / ↑ / Space lompat',
    startText: 'Tekan Mulai, lalu gunakan keyboard atau tombol sentuh.',
    note:
      'Di Godot, platform memakai StaticBody2D + CollisionShape2D, sedangkan player memakai CharacterBody2D dan move_and_slide().',
    code: `extends Node2D

const SPEED = 200.0
const JUMP_VELOCITY = -520.0
const GRAVITY = 1500.0

var pos = Vector2(42, 304)
var vel = Vector2.ZERO
var on_ground = false

var platforms = [
    Rect2(0, 332, 640, 28),
    Rect2(84, 278, 118, 12),
    Rect2(250, 224, 120, 12),
    Rect2(432, 170, 132, 12),
]
var flag = Rect2(516, 118, 30, 52)

func _physics_process(delta):
    var input_x = Input.get_axis("kiri", "kanan")
    vel.x = input_x * SPEED
    vel.y += GRAVITY * delta

    if Input.is_action_just_pressed("lompat") and on_ground:
        vel.y = JUMP_VELOCITY

    pos += vel * delta
    on_ground = false

    for platform in platforms:
        var body = Rect2(pos, Vector2(20, 28))
        if body.intersects(platform):
            if vel.y > 0:
                pos.y = platform.position.y - 28
                vel.y = 0
                on_ground = true
            elif vel.y < 0:
                pos.y = platform.position.y + platform.size.y
                vel.y = 0

    if Rect2(pos, Vector2(20, 28)).intersects(flag):
        set_physics_process(false)
    queue_redraw()

func _draw():
    draw_rect(Rect2(0, 0, 640, 360), Color("#081323"))
    for platform in platforms:
        draw_rect(platform, Color("#4da3ff"))
    draw_rect(flag, Color("#fb7ab8"))
    draw_circle(pos + Vector2(10, 14), 14, Color("#67e8f9"))`,
    settings: `<label class="demo-range">SPEED
        <input type="range" min="120" max="320" step="10" value="200" data-demo-speed>
        <output data-demo-speed-out>200</output>
      </label>
      <label class="demo-range">JUMP_VELOCITY
        <input type="range" min="-700" max="-480" step="10" value="-520" data-demo-jump>
        <output data-demo-jump-out>-520</output>
      </label>
      <label class="demo-range">GRAVITY
        <input type="range" min="800" max="1800" step="50" value="1500" data-demo-gravity>
        <output data-demo-gravity-out>1500</output>
      </label>
      <label class="demo-toggle"><input type="checkbox" data-demo-hitbox> Hitbox</label>`,
    touch: `<div class="demo-touch demo-touch-platformer">
      <div class="demo-touch-group">
        <button type="button" class="demo-key" data-demo-key="left" aria-label="Gerak kiri">←</button>
        <button type="button" class="demo-key" data-demo-key="right" aria-label="Gerak kanan">→</button>
      </div>
      <button type="button" class="demo-key demo-key-wide" data-demo-key="jump" aria-label="Lompat">Lompat</button>
    </div>`,

    init(state, options) {
      state.speed = state.speed ?? options.speed ?? 200;
      state.jumpVelocity = state.jumpVelocity ?? options.jumpVelocity ?? -520;
      state.gravity = state.gravity ?? options.gravity ?? 1500;
      state.showHitbox = state.showHitbox ?? false;
      state.platforms = [
        { x: 0, y: 332, w: 640, h: 28, ground: true },
        { x: 84, y: 278, w: 118, h: 12 },
        { x: 250, y: 224, w: 120, h: 12 },
        { x: 432, y: 170, w: 132, h: 12 }
      ];
      state.player = {
        x: 42,
        y: 304,
        w: 20,
        h: 28,
        vx: 0,
        vy: 0,
        onGround: true,
        coyote: 0.1,
        jumpBuffer: 0,
        facing: 1
      };
      state.flag = { x: 516, y: 118, w: 30, h: 52, baseY: 170 };
      state.stars = Array.from({ length: 38 }, () => ({
        x: rand(0, WIDTH),
        y: rand(0, 230),
        size: rand(1, 2.2),
        alpha: rand(0.18, 0.8),
        phase: rand(0, Math.PI * 2)
      }));
      state.particles = [];
      state.time = 0;
      state.finished = false;
    },

    update(state, dt, input, api) {
      if (state.finished) return;
      state.time += dt;
      const p = state.player;
      const left = input.held.has('left');
      const right = input.held.has('right');
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      const speed = state.speed;
      const accel = dir ? Math.max(1100, speed * 7.5) : Math.max(1800, speed * 9);
      const target = dir * speed;

      if (p.vx < target) p.vx = Math.min(target, p.vx + accel * dt);
      else if (p.vx > target) p.vx = Math.max(target, p.vx - accel * dt);
      if (dir !== 0) p.facing = dir;

      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
      if (input.pressed.has('jump') || input.pressed.has('up')) p.jumpBuffer = 0.15;

      if (p.jumpBuffer > 0 && p.coyote > 0) {
        p.vy = state.jumpVelocity;
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuffer = 0;
        makeParticles(state, p.x + p.w / 2, p.y + p.h, 8, 'rgba(103,232,249,.8)', 90);
      }

      const jumpCut = state.jumpVelocity * 0.45;
      if (p.vy < jumpCut && !input.held.has('jump') && !input.held.has('up')) {
        p.vy = jumpCut;
      }

      p.vy = Math.min(900, p.vy + state.gravity * dt);

      const wasGrounded = p.onGround;
      p.x += p.vx * dt;
      for (const plat of state.platforms) {
        if (aabb(p, plat)) {
          if (p.vx > 0) p.x = plat.x - p.w;
          else if (p.vx < 0) p.x = plat.x + plat.w;
          p.vx = 0;
        }
      }
      p.x = clamp(p.x, 4, WIDTH - p.w - 4);

      p.onGround = false;
      const previousY = p.y;
      p.y += p.vy * dt;
      for (const plat of state.platforms) {
        const horizontallyOverlapping = p.x + p.w > plat.x && p.x < plat.x + plat.w;
        if (!horizontallyOverlapping) continue;

        if (p.vy > 0) {
          const wasAbove = previousY + p.h <= plat.y + 0.01;
          const isBelow = p.y + p.h >= plat.y;
          if (wasAbove && isBelow) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
            continue;
          }
        } else if (p.vy < 0) {
          const wasBelow = previousY >= plat.y + plat.h - 0.01;
          const isAbove = p.y <= plat.y + plat.h;
          if (wasBelow && isAbove) {
            p.y = plat.y + plat.h;
            p.vy = 0;
            continue;
          }
        }

        if (aabb(p, plat)) {
          if (p.vy > 0) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.onGround = true;
          } else if (p.vy < 0) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      }

      if (!wasGrounded && p.onGround) {
        makeParticles(state, p.x + p.w / 2, p.y + p.h, 6, 'rgba(148,178,255,.6)', 70);
      }

      if (p.y > HEIGHT + 80) {
        p.x = 42;
        p.y = 304;
        p.vx = 0;
        p.vy = 0;
      }

      const flag = state.flag;
      if (
        p.x + p.w > flag.x &&
        p.x < flag.x + flag.w &&
        p.y + p.h > flag.y &&
        p.y < flag.baseY
      ) {
        state.finished = true;
        api.finish(
          'Sampai tujuan!',
          `Kamu mencapai bendera dalam ${state.time.toFixed(1)} detik. Coba lagi dan pecahkan rekormu.`,
          'Main lagi'
        );
      }

      updateParticles(state, dt);
    },

    draw(ctx, state, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, '#0a1526');
      sky.addColorStop(0.7, '#0a192d');
      sky.addColorStop(1, '#0c2037');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      for (const star of state.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(time * 2 + star.phase);
        ctx.globalAlpha = star.alpha * twinkle;
        ctx.fillStyle = '#9bd8ff';
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.shadowColor = 'rgba(103,232,249,.9)';
      ctx.shadowBlur = 28;
      ctx.fillStyle = 'rgba(165,243,252,.9)';
      circle(ctx, 558, 70, 18);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = 'rgba(23,48,80,.55)';
      ctx.beginPath();
      ctx.moveTo(0, 332);
      ctx.lineTo(90, 235);
      ctx.lineTo(178, 305);
      ctx.lineTo(270, 220);
      ctx.lineTo(370, 315);
      ctx.lineTo(470, 250);
      ctx.lineTo(575, 320);
      ctx.lineTo(640, 270);
      ctx.lineTo(640, 360);
      ctx.lineTo(0, 360);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(12,27,46,.85)';
      ctx.beginPath();
      ctx.moveTo(0, 360);
      ctx.lineTo(0, 322);
      ctx.lineTo(70, 287);
      ctx.lineTo(160, 335);
      ctx.lineTo(245, 300);
      ctx.lineTo(335, 345);
      ctx.lineTo(455, 300);
      ctx.lineTo(560, 340);
      ctx.lineTo(640, 310);
      ctx.lineTo(640, 360);
      ctx.closePath();
      ctx.fill();

      drawGrid(ctx, 40, 0.035);

      for (const plat of state.platforms) {
        ctx.fillStyle = plat.ground ? '#0f1e33' : '#13263f';
        roundRect(ctx, plat.x, plat.y, plat.w, plat.h, plat.ground ? 0 : 6);
        ctx.fill();
        ctx.fillStyle = plat.ground ? 'rgba(74,222,128,.45)' : 'rgba(103,232,249,.45)';
        ctx.fillRect(plat.x + 4, plat.y, plat.w - 8, 2);
        ctx.fillStyle = 'rgba(148,178,255,.12)';
        for (let x = plat.x + 14; x < plat.x + plat.w - 10; x += 28) {
          ctx.fillRect(x, plat.y + 7, 10, 2);
        }
      }

      const flag = state.flag;
      const wave = Math.sin(time * 4) * 3;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(flag.x, flag.baseY);
      ctx.lineTo(flag.x, flag.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251,122,184,.9)';
      ctx.beginPath();
      ctx.moveTo(flag.x + 2, flag.y);
      ctx.lineTo(flag.x + 30 + wave, flag.y + 12);
      ctx.lineTo(flag.x + 2, flag.y + 23);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(251,122,184,.18)';
      circle(ctx, flag.x + 4, flag.y + 12, 22);
      ctx.fill();

      drawParticles(ctx, state);

      const p = state.player;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#02060d';
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h + 4, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(77,163,255,.65)';
      ctx.shadowBlur = 16;
      const body = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      body.addColorStop(0, '#8be9ff');
      body.addColorStop(1, '#3b82f6');
      ctx.fillStyle = body;
      roundRect(ctx, p.x, p.y, p.w, p.h, 7);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      if (p.facing >= 0) {
        ctx.moveTo(p.x - 5, p.y + 9);
        ctx.lineTo(p.x + 1, p.y + 12);
        ctx.lineTo(p.x - 7, p.y + 16);
      } else {
        ctx.moveTo(p.x + p.w + 5, p.y + 9);
        ctx.lineTo(p.x + p.w - 1, p.y + 12);
        ctx.lineTo(p.x + p.w + 7, p.y + 16);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#04101f';
      const eyeOffset = p.facing >= 0 ? 11 : 6;
      ctx.fillRect(p.x + eyeOffset, p.y + 9, 3, 4);
      ctx.fillRect(p.x + eyeOffset + 5, p.y + 9, 3, 4);

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(180,205,235,.72)';
      ctx.fillText('CAPAI BENDERA →', 18, 26);
      ctx.textAlign = 'right';
      ctx.fillText(`WAKTU ${state.time.toFixed(1)}s`, WIDTH - 18, 26);

      if (state.showHitbox) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(74,222,128,.85)';
        for (const plat of state.platforms) ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = 'rgba(251,191,36,.9)';
        ctx.strokeRect(state.flag.x, state.flag.y, state.flag.w, state.flag.baseY - state.flag.y);
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(77,163,255,.95)';
        ctx.strokeRect(p.x, p.y, p.w, p.h);
        ctx.restore();
      }
    },

    bindControls(root, state, api) {
      const speed = root.querySelector('[data-demo-speed]');
      const speedOut = root.querySelector('[data-demo-speed-out]');
      const jump = root.querySelector('[data-demo-jump]');
      const jumpOut = root.querySelector('[data-demo-jump-out]');
      const gravity = root.querySelector('[data-demo-gravity]');
      const gravityOut = root.querySelector('[data-demo-gravity-out]');
      const toggle = root.querySelector('[data-demo-hitbox]');

      if (speed) {
        speed.value = String(state.speed);
        if (speedOut) speedOut.textContent = String(state.speed);
        speed.addEventListener('input', () => {
          state.speed = Number(speed.value);
          if (speedOut) speedOut.textContent = String(state.speed);
        });
      }

      if (jump) {
        jump.value = String(state.jumpVelocity);
        if (jumpOut) jumpOut.textContent = String(state.jumpVelocity);
        jump.addEventListener('input', () => {
          state.jumpVelocity = Number(jump.value);
          if (jumpOut) jumpOut.textContent = String(state.jumpVelocity);
        });
      }

      if (gravity) {
        gravity.value = String(state.gravity);
        if (gravityOut) gravityOut.textContent = String(state.gravity);
        gravity.addEventListener('input', () => {
          state.gravity = Number(gravity.value);
          if (gravityOut) gravityOut.textContent = String(state.gravity);
        });
      }

      if (toggle) {
        toggle.checked = state.showHitbox;
        toggle.addEventListener('change', () => {
          state.showHitbox = toggle.checked;
          api.render();
        });
      }
    }
  };

  /* ====================================================================== */
  /* Demo 2 — Pendar Rimba                                                */
  /* ====================================================================== */

  function spawnPendar(state, avoidPlayer = true) {
    let x = 320;
    let y = 200;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      x = rand(48, WIDTH - 48);
      y = rand(90, HEIGHT - 50);
      if (!avoidPlayer) break;
      if (Math.hypot(x - state.player.x, y - state.player.y) > 85) break;
    }
    return { x, y, r: 9, phase: rand(0, Math.PI * 2) };
  }

  const pendarCollector = {
    label: 'Pendar Rimba',
    title: 'Pendar Rimba',
    description:
      'Kumpulkan pendar sebelum waktu habis. Ubah SPEED dan nilai pendar += untuk melihat pengaruhnya pada skor dan HUD.',
    controls: 'WASD atau ← ↑ ↓ → untuk bergerak',
    startText: 'Tekan Mulai, lalu gerakkan karakter untuk mengumpulkan pendar.',
    note:
      'Di project Godot, pendar adalah Area2D dengan signal body_entered. Skor, timer, dan layar Game Over ditampilkan lewat HUD.',
    code: `extends Node2D

const SPEED = 225.0
const PENDAR_VALUE = 10
const TIME_LIMIT = 30.0

var player = Vector2(320, 255)
var pendar = []
var score = 0
var time_left = TIME_LIMIT
var game_over = false

func _ready():
    for i in range(6):
        pendar.append(random_position())

func _process(delta):
    if game_over:
        return

    time_left -= delta
    if time_left <= 0:
        game_over = true
        return

    var direction = Input.get_vector("kiri", "kanan", "atas", "bawah")
    player += direction * SPEED * delta
    player = player.clamp(Vector2(34, 82), Vector2(606, 326))

    for i in range(pendar.size()):
        if player.distance_to(pendar[i]) < 23:
            score += PENDAR_VALUE
            pendar[i] = random_position()

    queue_redraw()

func random_position():
    return Vector2(randf_range(48, 592), randf_range(90, 310))

func _draw():
    draw_rect(Rect2(0, 0, 640, 360), Color("#04120f"))
    draw_circle(Vector2(548, 72), 22, Color("#e2ffef"))
    for p in pendar:
        draw_circle(p, 9, Color("#86efac"))
    draw_circle(player, 14, Color("#34d399"))`,
    settings: `<label class="demo-range">SPEED
        <input type="range" min="120" max="400" step="10" value="225" data-demo-speed>
        <output data-demo-speed-out>225</output>
      </label>
      <label class="demo-range">pendar +=
        <input type="range" min="5" max="50" step="5" value="10" data-demo-pendar-value>
        <output data-demo-pendar-value-out>+10</output>
      </label>`,
    touch: `<div class="demo-touch demo-touch-pendar">
      <div class="demo-touch-group">
        <button type="button" class="demo-key" data-demo-key="left" aria-label="Kiri">←</button>
        <button type="button" class="demo-key" data-demo-key="up" aria-label="Atas">↑</button>
        <button type="button" class="demo-key" data-demo-key="down" aria-label="Bawah">↓</button>
        <button type="button" class="demo-key" data-demo-key="right" aria-label="Kanan">→</button>
      </div>
    </div>`,

    init(state, options) {
      state.speed = state.speed ?? options.speed ?? 225;
      state.pendarValue = state.pendarValue ?? options.pendarValue ?? 10;
      state.timeLimit = options.timeLimit || 30;
      state.timeLeft = state.timeLimit;
      state.score = 0;
      state.collected = 0;
      state.t = 0;
      state.finished = false;
      state.player = { x: 320, y: 255, r: 14, trail: [], dirX: 0, dirY: 0 };
      state.pendar = [];
      state.particles = [];
      state.ambient = Array.from({ length: 26 }, () => ({
        x: rand(16, WIDTH - 16),
        y: rand(58, HEIGHT - 20),
        r: rand(0.8, 2.1),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.15, 0.45)
      }));
      for (let i = 0; i < 6; i += 1) state.pendar.push(spawnPendar(state));
    },

    update(state, dt, input, api) {
      if (state.finished) return;
      state.t += dt;
      state.timeLeft = Math.max(0, state.timeLeft - dt);

      if (state.timeLeft <= 0) {
        state.finished = true;
        api.finish(
          'Waktu habis!',
          `Skor akhir: ${state.score} · ${state.collected} pendar terkumpul.`,
          'Main lagi'
        );
        return;
      }

      const p = state.player;
      let dx = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
      let dy = (input.held.has('down') ? 1 : 0) - (input.held.has('up') ? 1 : 0);

      if (dx !== 0 || dy !== 0) {
        const length = Math.hypot(dx, dy) || 1;
        dx /= length;
        dy /= length;
        p.dirX = dx;
        p.dirY = dy;
        p.x += dx * state.speed * dt;
        p.y += dy * state.speed * dt;
      }

      p.x = clamp(p.x, 34, WIDTH - 34);
      p.y = clamp(p.y, 82, HEIGHT - 34);

      p.trail.forEach((point) => {
        point.life -= dt;
      });
      p.trail = p.trail.filter((point) => point.life > 0);
      p.trail.push({ x: p.x, y: p.y, life: 0.28 });

      for (const mote of state.pendar) {
        const bobY = mote.y + Math.sin(state.t * 3 + mote.phase) * 3;
        if (Math.hypot(p.x - mote.x, p.y - bobY) < p.r + mote.r + 2) {
          state.score += state.pendarValue;
          state.collected += 1;
          makeParticles(state, mote.x, bobY, 12, 'rgba(167,243,208,.95)', 150);
          const replacement = spawnPendar(state);
          mote.x = replacement.x;
          mote.y = replacement.y;
          mote.phase = replacement.phase;
        }
      }

      updateParticles(state, dt);
    },

    draw(ctx, state, time) {
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, '#04120f');
      sky.addColorStop(0.62, '#071b18');
      sky.addColorStop(1, '#04100f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const haze = ctx.createRadialGradient(548, 72, 8, 548, 72, 330);
      haze.addColorStop(0, 'rgba(167,243,208,.16)');
      haze.addColorStop(1, 'rgba(167,243,208,0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.save();
      ctx.shadowColor = 'rgba(190,242,219,.65)';
      ctx.shadowBlur = 28;
      ctx.fillStyle = 'rgba(226,255,239,.85)';
      circle(ctx, 548, 72, 22);
      ctx.fill();
      ctx.restore();

      drawTree(ctx, 28, HEIGHT - 18, 66, 250, 'rgba(3,14,11,.92)');
      drawTree(ctx, 96, HEIGHT - 18, 46, 205, 'rgba(4,18,14,.85)');
      drawTree(ctx, 610, HEIGHT - 18, 72, 295, 'rgba(3,12,10,.92)');
      drawTree(ctx, 552, HEIGHT - 18, 40, 180, 'rgba(4,18,14,.8)');

      ctx.fillStyle = '#071913';
      ctx.fillRect(0, HEIGHT - 18, WIDTH, 18);
      ctx.strokeStyle = 'rgba(74,222,128,.22)';
      ctx.lineWidth = 1;
      for (let x = 8; x < WIDTH; x += 18) {
        const h = 3 + ((x * 7) % 5);
        ctx.beginPath();
        ctx.moveTo(x, HEIGHT - 18);
        ctx.lineTo(x + 2, HEIGHT - 18 - h);
        ctx.stroke();
      }

      for (const mote of state.ambient) {
        const driftX = mote.x + Math.sin(time * mote.speed + mote.phase) * 7;
        const driftY = mote.y + Math.cos(time * mote.speed * 0.8 + mote.phase) * 5;
        ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(time * 1.6 + mote.phase));
        ctx.fillStyle = '#a7f3d0';
        circle(ctx, driftX, driftY, mote.r);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.setLineDash([2, 10]);
      ctx.strokeStyle = 'rgba(110,231,183,.16)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, 10, 58, WIDTH - 20, HEIGHT - 76, 24);
      ctx.stroke();
      ctx.restore();

      const p = state.player;
      for (const point of p.trail) {
        ctx.globalAlpha = Math.max(0, point.life / 0.28) * 0.16;
        ctx.fillStyle = '#6ee7b7';
        circle(ctx, point.x, point.y, p.r * (0.5 + (1 - point.life / 0.28) * 0.5));
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const mote of state.pendar) {
        const y = mote.y + Math.sin(time * 3 + mote.phase) * 3;
        const flap = Math.sin(time * 12 + mote.phase) * 0.6;
        ctx.save();
        ctx.translate(mote.x, y);
        ctx.rotate(Math.sin(time * 2 + mote.phase) * 0.12);

        ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#d1fae5';
        ctx.beginPath();
        ctx.ellipse(-6, -2, 6, 2.6, flap, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(6, -2, 6, 2.6, -flap, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.shadowColor = 'rgba(110,231,183,.9)';
        ctx.shadowBlur = 16;
        const glow = ctx.createRadialGradient(-2, -2, 1, 0, 0, mote.r);
        glow.addColorStop(0, '#f0fdf4');
        glow.addColorStop(0.45, '#86efac');
        glow.addColorStop(1, 'rgba(5,46,34,.85)');
        ctx.fillStyle = glow;
        circle(ctx, 0, 0, mote.r);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#fef9c3';
        circle(ctx, mote.x - 1, y - 1, 1.8);
        ctx.fill();
      }

      drawParticles(ctx, state);

      ctx.save();
      ctx.shadowColor = 'rgba(52,211,153,.8)';
      ctx.shadowBlur = 20;
      const body = ctx.createRadialGradient(p.x - 4, p.y - 6, 2, p.x, p.y, p.r);
      body.addColorStop(0, '#ecfdf5');
      body.addColorStop(0.42, '#6ee7b7');
      body.addColorStop(1, '#047857');
      ctx.fillStyle = body;
      circle(ctx, p.x, p.y, p.r);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#04120e';
      const lookX = p.dirX * 3;
      const lookY = p.dirY * 3;
      ctx.beginPath();
      ctx.arc(p.x - 4 + lookX, p.y - 2 + lookY, 2, 0, Math.PI * 2);
      ctx.arc(p.x + 4 + lookX, p.y - 2 + lookY, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(4,14,12,.78)';
      ctx.fillRect(0, 0, WIDTH, 48);
      ctx.fillStyle = 'rgba(110,231,183,.16)';
      ctx.fillRect(0, 46, WIDTH, 2);
      ctx.fillStyle = 'rgba(110,231,183,.8)';
      ctx.fillRect(0, 46, WIDTH * (state.timeLeft / state.timeLimit), 2);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(190,242,219,.65)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('SKOR', 22, 19);
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(String(state.score).padStart(3, '0'), 22, 40);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(190,242,219,.5)';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillText(`${state.pendarValue} POIN / PENDAR`, WIDTH / 2, 22);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(190,242,219,.65)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText('WAKTU', WIDTH - 22, 19);
      const seconds = Math.ceil(state.timeLeft);
      ctx.fillStyle = state.timeLeft <= 5 ? '#fda4af' : '#bae6fd';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(`00:${String(seconds).padStart(2, '0')}`, WIDTH - 22, 40);
    },

    bindControls(root, state, api) {
      const speed = root.querySelector('[data-demo-speed]');
      const speedOut = root.querySelector('[data-demo-speed-out]');
      const pendarValue = root.querySelector('[data-demo-pendar-value]');
      const pendarValueOut = root.querySelector('[data-demo-pendar-value-out]');

      if (speed) {
        speed.value = String(state.speed);
        if (speedOut) speedOut.textContent = String(state.speed);
        speed.addEventListener('input', () => {
          state.speed = Number(speed.value);
          if (speedOut) speedOut.textContent = String(state.speed);
        });
      }

      if (pendarValue) {
        pendarValue.value = String(state.pendarValue);
        if (pendarValueOut) pendarValueOut.textContent = `+${state.pendarValue}`;
        pendarValue.addEventListener('input', () => {
          state.pendarValue = Number(pendarValue.value);
          if (pendarValueOut) pendarValueOut.textContent = `+${state.pendarValue}`;
          api.render();
        });
      }
    }
  };

  /* ====================================================================== */
  /* Demo 3 — Ruang Gravitasi                                               */
  /* ====================================================================== */

  function createBall(state, x, y, radius, color, vx, vy) {
    return {
      x,
      y,
      r: radius,
      color,
      vx: vx == null ? rand(-160, 160) : vx,
      vy: vy == null ? rand(-120, 40) : vy,
      trail: []
    };
  }

  function addBall(state, x, y) {
    if (state.balls.length >= 12) state.balls.shift();
    const radius = clamp(state.spawnRadius ?? 14, 6, 32);
    const colors = [COLORS.cyan, COLORS.violet, COLORS.amber, COLORS.pink, COLORS.green, COLORS.blue];
    state.balls.push(
      createBall(
        state,
        clamp(x, 30, WIDTH - 30),
        clamp(y, 30, HEIGHT - 60),
        radius,
        colors[Math.floor(Math.random() * colors.length)]
      )
    );
  }

  const gravityLab = {
    label: 'Gravitasi',
    title: 'Ruang Gravitasi',
    description:
      'Jatuhkan orb dan atur GRAVITY, material.bounce, serta RADIUS. Aktifkan vektor untuk melihat arah dan besar kecepatan.',
    controls: 'Klik area demo untuk menjatuhkan orb baru',
    startText: 'Tekan Mulai, lalu ubah gravitasi, bounce, dan radius orb di ruang gelap.',
    note:
      'Di Godot, orb seperti ini biasanya memakai RigidBody2D + CollisionShape2D dan PhysicsMaterial dengan properti bounce.',
    code: `extends Node2D

class Orb:
    var pos
    var vel
    var radius
    var color

    func _init(p, v, r, c):
        pos = p
        vel = v
        radius = r
        color = c

var gravity = 900.0
var bounce = 0.82
var next_radius = 14.0
var orbs = []

func _ready():
    add_orb(Vector2(180, 90), 17, Color("#67e8f9"))
    add_orb(Vector2(330, 70), 23, Color("#9d8cff"))
    add_orb(Vector2(480, 130), 12, Color("#fbbf24"))
    add_orb(Vector2(250, 150), 14, Color("#fb7ab8"))

func add_orb(start_pos, radius, color):
    var velocity = Vector2(randf_range(-120, 120), 0)
    orbs.append(Orb.new(start_pos, velocity, radius, color))

func _physics_process(delta):
    for orb in orbs:
        orb.vel.y += gravity * delta
        orb.pos += orb.vel * delta

        if orb.pos.x - orb.radius < 16:
            orb.pos.x = 16 + orb.radius
            orb.vel.x = abs(orb.vel.x) * bounce
        elif orb.pos.x + orb.radius > 624:
            orb.pos.x = 624 - orb.radius
            orb.vel.x = -abs(orb.vel.x) * bounce

        if orb.pos.y + orb.radius > 338:
            orb.pos.y = 338 - orb.radius
            orb.vel.y = -abs(orb.vel.y) * bounce

    queue_redraw()

func _input(event):
    if event is InputEventMouseButton and event.pressed:
        add_orb(event.position, next_radius, Color("#67e8f9"))

func _draw():
    draw_rect(Rect2(0, 0, 640, 360), Color("#050912"))
    draw_line(Vector2(0, 338), Vector2(640, 338), Color("#67e8f9"), 2)
    for orb in orbs:
        draw_circle(orb.pos, orb.radius, orb.color)`,
    settings: `<label class="demo-range">GRAVITY
        <input type="range" min="200" max="1600" step="50" value="900" data-demo-gravity>
        <output data-demo-gravity-out>900</output>
      </label>
      <label class="demo-range">material.bounce
        <input type="range" min="30" max="98" step="1" value="82" data-demo-bounce>
        <output data-demo-bounce-out>0.82</output>
      </label>
      <label class="demo-range">RADIUS
        <input type="range" min="6" max="32" step="1" value="14" data-demo-radius>
        <output data-demo-radius-out>14</output>
      </label>
      <label class="demo-toggle"><input type="checkbox" data-demo-vectors checked> Vektor</label>`,
    actions: `<button type="button" class="demo-btn" data-demo-add-ball>Tambah orb</button>`,

    init(state) {
      state.gravity = state.gravity ?? 900;
      state.restitution = state.restitution ?? 0.82;
      state.spawnRadius = state.spawnRadius ?? 14;
      state.showVectors = state.showVectors ?? true;
      state.t = 0;
      state.stars = Array.from({ length: 52 }, () => ({
        x: rand(0, WIDTH),
        y: rand(0, HEIGHT),
        size: rand(0.8, 2.2),
        alpha: rand(0.12, 0.7),
        phase: rand(0, Math.PI * 2)
      }));
      state.balls = [
        createBall(state, 180, 90, 17, COLORS.cyan, 95, 0),
        createBall(state, 330, 70, 23, COLORS.violet, -70, 30),
        createBall(state, 480, 130, 12, COLORS.amber, 135, -40),
        createBall(state, 250, 150, 14, COLORS.pink, -110, -10)
      ];
      state.sparks = [];
    },

    update(state, dt) {
      state.t += dt;
      const left = 16;
      const right = WIDTH - 16;
      const top = 16;
      const floor = HEIGHT - 22;
      const e = state.restitution;

      for (const ball of state.balls) {
        ball.vy += state.gravity * dt;
        ball.vx *= 0.999;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 14) ball.trail.shift();

        if (ball.x - ball.r < left) {
          ball.x = left + ball.r;
          ball.vx = Math.abs(ball.vx) * e;
          ball.vy *= 0.995;
        } else if (ball.x + ball.r > right) {
          ball.x = right - ball.r;
          ball.vx = -Math.abs(ball.vx) * e;
          ball.vy *= 0.995;
        }

        if (ball.y - ball.r < top) {
          ball.y = top + ball.r;
          ball.vy = Math.abs(ball.vy) * e;
        }

        if (ball.y + ball.r > floor) {
          ball.y = floor - ball.r;
          if (Math.abs(ball.vy) < 35) {
            ball.vy = 0;
          } else {
            ball.vy = -Math.abs(ball.vy) * e;
            state.sparks.push({
              x: ball.x,
              y: floor,
              vx: rand(-70, 70),
              vy: rand(-80, -20),
              life: rand(0.2, 0.4),
              color: ball.color
            });
          }
          ball.vx *= 0.995;
        }
      }

      for (let i = 0; i < state.balls.length; i += 1) {
        for (let j = i + 1; j < state.balls.length; j += 1) {
          const a = state.balls[i];
          const b = state.balls[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let distance = Math.hypot(dx, dy);
          const minDistance = a.r + b.r;
          if (distance === 0) {
            dx = 0.01;
            dy = 0;
            distance = 0.01;
          }
          if (distance >= minDistance) continue;

          const nx = dx / distance;
          const ny = dy / distance;
          const overlap = minDistance - distance;
          const massA = a.r * a.r;
          const massB = b.r * b.r;
          const total = massA + massB;

          a.x -= nx * overlap * (massB / total);
          a.y -= ny * overlap * (massB / total);
          b.x += nx * overlap * (massA / total);
          b.y += ny * overlap * (massA / total);

          const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (relative >= 0) continue;
          const impulse = (-(1 + e) * relative) / (1 / massA + 1 / massB);
          a.vx -= (impulse / massA) * nx;
          a.vy -= (impulse / massA) * ny;
          b.vx += (impulse / massB) * nx;
          b.vy += (impulse / massB) * ny;

          if (Math.abs(relative) > 120) {
            state.sparks.push({
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
              vx: rand(-50, 50),
              vy: rand(-50, 50),
              life: 0.3,
              color: '#dbeafe'
            });
          }
        }
      }

      for (const spark of state.sparks) {
        spark.life -= dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.vy += 200 * dt;
      }
      state.sparks = state.sparks.filter((spark) => spark.life > 0);
    },

    draw(ctx, state, time) {
      const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bg.addColorStop(0, '#050912');
      bg.addColorStop(1, '#081426');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const nebula = ctx.createRadialGradient(100, 70, 10, 100, 70, 330);
      nebula.addColorStop(0, 'rgba(157,140,255,.13)');
      nebula.addColorStop(0.5, 'rgba(77,163,255,.05)');
      nebula.addColorStop(1, 'rgba(77,163,255,0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      for (const star of state.stars) {
        const twinkle = 0.4 + 0.6 * Math.sin(time * 1.7 + star.phase);
        ctx.globalAlpha = Math.max(0.03, star.alpha * twinkle);
        ctx.fillStyle = '#dbeafe';
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.globalAlpha = 0.16;
      const planet = ctx.createRadialGradient(88, 68, 8, 110, 92, 62);
      planet.addColorStop(0, '#67e8f9');
      planet.addColorStop(0.6, '#4c1d95');
      planet.addColorStop(1, 'rgba(12,20,35,.2)');
      ctx.fillStyle = planet;
      circle(ctx, 110, 92, 60);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = 'rgba(148,178,255,.08)';
      ctx.fillRect(0, HEIGHT - 22, WIDTH, 22);
      ctx.fillStyle = 'rgba(103,232,249,.5)';
      ctx.fillRect(0, HEIGHT - 22, WIDTH, 2);
      ctx.fillStyle = 'rgba(77,163,255,.12)';
      ctx.fillRect(0, 0, 2, HEIGHT);
      ctx.fillRect(WIDTH - 2, 0, 2, HEIGHT);

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(103,232,249,.35)';
      ctx.lineWidth = 1.5;
      circle(ctx, WIDTH - 58, 74, state.spawnRadius);
      ctx.stroke();
      ctx.restore();
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(148,178,255,.45)';
      ctx.fillText(`orb baru · r=${state.spawnRadius}`, WIDTH - 18, 22);

      for (const ball of state.balls) {
        for (let i = 0; i < ball.trail.length; i += 1) {
          const point = ball.trail[i];
          const alpha = (i / ball.trail.length) * 0.2;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = ball.color;
          circle(ctx, point.x, point.y, ball.r * (0.35 + (i / ball.trail.length) * 0.4));
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.save();
        ctx.shadowColor = ball.color;
        ctx.shadowBlur = 18;
        const gradient = ctx.createRadialGradient(
          ball.x - ball.r * 0.4,
          ball.y - ball.r * 0.45,
          1,
          ball.x,
          ball.y,
          ball.r
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.22, ball.color);
        gradient.addColorStop(1, 'rgba(6,12,22,.9)');
        ctx.fillStyle = gradient;
        circle(ctx, ball.x, ball.y, ball.r);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = 'rgba(255,255,255,.5)';
        circle(ctx, ball.x - ball.r * 0.35, ball.y - ball.r * 0.4, ball.r * 0.16);
        ctx.fill();

        if (state.showVectors) {
          const vx = ball.vx * 0.08;
          const vy = ball.vy * 0.08;
          const length = Math.hypot(vx, vy);
          if (length > 4) {
            const scale = Math.min(1, 46 / length);
            const ex = ball.x + vx * scale;
            const ey = ball.y + vy * scale;
            ctx.strokeStyle = 'rgba(226,240,255,.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(ball.x, ball.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.fillStyle = 'rgba(226,240,255,.55)';
            circle(ctx, ex, ey, 2);
            ctx.fill();
          }
        }
      }

      for (const spark of state.sparks) {
        ctx.globalAlpha = Math.max(0, spark.life / 0.4);
        ctx.fillStyle = spark.color;
        ctx.fillRect(spark.x, spark.y, 2.5, 2.5);
      }
      ctx.globalAlpha = 1;

      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(180,205,235,.55)';
      ctx.fillText(`g = ${state.gravity} px/s²`, 18, HEIGHT - 34);
      ctx.textAlign = 'right';
      ctx.fillText(
        `e = ${state.restitution.toFixed(2)} · r = ${state.spawnRadius} · klik untuk orb baru`,
        WIDTH - 18,
        HEIGHT - 34
      );

      if (state.showVectors) {
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(148,178,255,.4)';
        ctx.fillText('garis putih = vektor kecepatan', 18, 24);
      }
    },

    bindControls(root, state, api) {
      const gravity = root.querySelector('[data-demo-gravity]');
      const gravityOut = root.querySelector('[data-demo-gravity-out]');
      const bounce = root.querySelector('[data-demo-bounce]');
      const bounceOut = root.querySelector('[data-demo-bounce-out]');
      const radius = root.querySelector('[data-demo-radius]');
      const radiusOut = root.querySelector('[data-demo-radius-out]');
      const vectors = root.querySelector('[data-demo-vectors]');
      const addButton = root.querySelector('[data-demo-add-ball]');

      if (gravity) {
        gravity.value = String(state.gravity);
        if (gravityOut) gravityOut.textContent = String(state.gravity);
        gravity.addEventListener('input', () => {
          state.gravity = Number(gravity.value);
          if (gravityOut) gravityOut.textContent = String(state.gravity);
          api.render();
        });
      }

      if (bounce) {
        bounce.value = String(Math.round(state.restitution * 100));
        if (bounceOut) bounceOut.textContent = state.restitution.toFixed(2);
        bounce.addEventListener('input', () => {
          state.restitution = Number(bounce.value) / 100;
          if (bounceOut) bounceOut.textContent = state.restitution.toFixed(2);
          api.render();
        });
      }

      if (radius) {
        radius.value = String(state.spawnRadius);
        if (radiusOut) radiusOut.textContent = String(state.spawnRadius);
        radius.addEventListener('input', () => {
          state.spawnRadius = Number(radius.value);
          if (radiusOut) radiusOut.textContent = String(state.spawnRadius);
          api.render();
        });
      }

      if (vectors) {
        vectors.checked = state.showVectors;
        vectors.addEventListener('change', () => {
          state.showVectors = vectors.checked;
          api.render();
        });
      }

      if (addButton) {
        addButton.addEventListener('click', () => {
          addBall(state, rand(120, WIDTH - 120), rand(50, 160));
          api.render();
        });
      }
    },

    onCanvasPointer(state, event, canvas, api) {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
      const y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
      addBall(state, x, y);
      makeParticles({ particles: state.sparks }, x, y, 6, 'rgba(148,178,255,.6)', 60);
      api.render();
    }
  };

  const DEMOS = {
    platformer,
    pendar: pendarCollector,
    gravity: gravityLab
  };

  const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    Space: 'jump'
  };

  /* ====================================================================== */
  /* Markup & mounting                                                      */
  /* ====================================================================== */

  function markup(config) {
    if (!config || !DEMOS[config.type]) return '';
    const def = DEMOS[config.type];
    const title = config.title || def.title;
    const text = config.text || def.description;
    const note = config.note || def.note || '';
    const options = config.options || {};

    return `<section class="demo-embed" data-demo-embed data-demo-type="${config.type}" data-demo-options="${esc(
      JSON.stringify(options)
    )}">
      <div class="demo-head">
        <span class="demo-pill">▶ Demo interaktif</span>
        <span class="demo-kind">${esc(def.label)}</span>
      </div>
      <h3 class="demo-title">${esc(title)}</h3>
      <p class="demo-text">${esc(text)}</p>

      <div class="demo-stage" tabindex="0" role="application" aria-label="Demo ${esc(def.label)}: ${esc(title)}">
        <canvas class="demo-canvas" width="${WIDTH}" height="${HEIGHT}"></canvas>
        <div class="demo-overlay" data-demo-overlay>
          <div class="demo-overlay-card">
            <span class="demo-overlay-icon" aria-hidden="true">▶</span>
            <strong data-demo-overlay-title>${esc(title)}</strong>
            <span data-demo-overlay-text>${esc(def.startText)}</span>
            <button type="button" class="btn btn-primary btn-sm" data-demo-start>Mulai demo</button>
          </div>
        </div>
      </div>
      ${def.touch || ''}
      ${def.settings ? `<div class="demo-settings">${def.settings}</div>` : ''}

      <div class="demo-toolbar">
        <span class="demo-controls">${esc(def.controls)}</span>
        <div class="demo-actions">
          ${def.actions || ''}
          ${def.code ? '<button type="button" class="demo-btn" data-demo-view-code>View Code</button>' : ''}
          <button type="button" class="demo-btn" data-demo-fullscreen aria-pressed="false">⤢ Full size</button>
          <button type="button" class="demo-btn" data-demo-pause disabled>Jeda</button>
          <button type="button" class="demo-btn" data-demo-restart>Ulangi</button>
        </div>
      </div>
      ${note ? `<p class="demo-note">${esc(note)}</p>` : ''}
      ${
        def.code
          ? `<dialog class="demo-code-dialog" data-demo-code-dialog aria-label="Kode demo ${esc(title)}">
              <div class="demo-code-panel">
                <div class="demo-code-head">
                  <div>
                    <span class="demo-code-kicker">GDScript · versi sederhana</span>
                    <h3>${esc(title)}</h3>
                  </div>
                  <button type="button" class="demo-code-close" data-demo-code-close aria-label="Tutup kode">✕</button>
                </div>
                <p class="demo-code-note">Fokus ke fungsi inti demo. Objek digambar dengan <code>draw_*</code> dan warna mengikuti demo; nilai konstanta mengikuti pengaturan awal. Tanpa aset atau scene tambahan.</p>
                <pre class="demo-code-pre"><code>${highlightCode(def.code)}</code></pre>
                <div class="demo-code-actions">
                  <button type="button" class="btn btn-primary btn-sm" data-demo-copy-code>Salin kode</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-demo-code-close>Tutup</button>
                </div>
              </div>
            </dialog>`
          : ''
      }
    </section>`;
  }

  function mount(root) {
    if (!root || root.dataset.demoMounted) return null;
    const type = root.dataset.demoType;
    const def = DEMOS[type];
    if (!def) return null;

    let options = {};
    try {
      options = JSON.parse(root.dataset.demoOptions || '{}');
    } catch (error) {
      options = {};
    }

    const stage = root.querySelector('.demo-stage');
    const canvas = root.querySelector('.demo-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (!stage || !canvas || !ctx) return null;

    const overlay = root.querySelector('[data-demo-overlay]');
    const overlayTitle = root.querySelector('[data-demo-overlay-title]');
    const overlayText = root.querySelector('[data-demo-overlay-text]');
    const overlayButton = root.querySelector('[data-demo-start]');
    const pauseButton = root.querySelector('[data-demo-pause]');
    const restartButton = root.querySelector('[data-demo-restart]');
    const fullscreenButton = root.querySelector('[data-demo-fullscreen]');
    const viewCodeButton = root.querySelector('[data-demo-view-code]');
    const codeDialog = root.querySelector('[data-demo-code-dialog]');
    const copyCodeButton = root.querySelector('[data-demo-copy-code]');

    const state = {};
    def.init(state, options);

    const input = { held: new Set(), pressed: new Set() };
    let mode = 'ready';
    let rafId = 0;
    let lastTime = 0;
    let expanded = false;
    let escapeHandler = null;
    let restoreScroll = 0;
    let codePausedDemo = false;

    function draw(now = performance.now()) {
      def.draw(ctx, state, now / 1000);
    }

    function setOverlay(title, text, buttonLabel) {
      if (!overlay) return;
      overlay.hidden = false;
      if (overlayTitle) overlayTitle.textContent = title;
      if (overlayText) overlayText.textContent = text;
      if (overlayButton) overlayButton.textContent = buttonLabel;
    }

    function hideOverlay() {
      if (overlay) overlay.hidden = true;
    }

    function loop(now) {
      if (mode !== 'running') return;
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 1 / 30);
      lastTime = now;
      def.update(state, dt, input, api);
      input.pressed.clear();
      draw(now);
      if (mode === 'running') rafId = requestAnimationFrame(loop);
    }

    function beginLoop() {
      cancelAnimationFrame(rafId);
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    function startGame() {
      if (mode !== 'ready') return;
      mode = 'running';
      hideOverlay();
      if (pauseButton) {
        pauseButton.disabled = false;
        pauseButton.textContent = 'Jeda';
      }
      if (stage.focus) stage.focus({ preventScroll: true });
      beginLoop();
    }

    function pauseGame() {
      if (mode !== 'running') return;
      mode = 'paused';
      cancelAnimationFrame(rafId);
      draw();
      setOverlay('Dijeda', 'Waktu berhenti. Lanjutkan saat kamu siap.', 'Lanjutkan');
      if (pauseButton) pauseButton.textContent = 'Lanjutkan';
      if (overlayButton) overlayButton.focus({ preventScroll: true });
    }

    function resumeGame() {
      if (mode !== 'paused') return;
      mode = 'running';
      hideOverlay();
      if (pauseButton) pauseButton.textContent = 'Jeda';
      if (stage.focus) stage.focus({ preventScroll: true });
      beginLoop();
    }

    function restartGame() {
      def.init(state, options);
      input.held.clear();
      input.pressed.clear();
      mode = 'running';
      hideOverlay();
      if (pauseButton) {
        pauseButton.disabled = false;
        pauseButton.textContent = 'Jeda';
      }
      if (stage.focus) stage.focus({ preventScroll: true });
      draw();
      beginLoop();
    }

    function setExpanded(next) {
      if (next === expanded) return;
      if (next) restoreScroll = window.scrollY;
      expanded = next;
      root.classList.toggle('is-fullscreen', expanded);
      document.documentElement.classList.toggle('demo-fullscreen-open', expanded);
      document.body.classList.toggle('demo-fullscreen-open', expanded);
      if (fullscreenButton) {
        fullscreenButton.textContent = expanded ? '✕ Tutup' : '⤢ Full size';
        fullscreenButton.setAttribute('aria-pressed', String(expanded));
      }

      if (expanded) {
        escapeHandler = (event) => {
          if (event.key === 'Escape' || event.code === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setExpanded(false);
          }
        };
        document.addEventListener('keydown', escapeHandler, true);
        if (stage.focus) stage.focus({ preventScroll: true });
      } else {
        if (escapeHandler) document.removeEventListener('keydown', escapeHandler, true);
        escapeHandler = null;
        draw();
        window.scrollTo(0, restoreScroll);
      }
    }

    const api = {
      render() {
        draw();
      },
      finish(title, text, buttonLabel) {
        if (mode === 'finished') return;
        mode = 'finished';
        cancelAnimationFrame(rafId);
        draw();
        setOverlay(title, text || 'Demo selesai.', buttonLabel || 'Main lagi');
        if (pauseButton) {
          pauseButton.textContent = 'Selesai';
          pauseButton.disabled = true;
        }
        if (overlayButton) overlayButton.focus({ preventScroll: true });
      }
    };

    function handleOverlayAction() {
      if (mode === 'ready') startGame();
      else if (mode === 'paused') resumeGame();
      else if (mode === 'finished') restartGame();
    }

    if (overlay) {
      overlay.addEventListener('click', handleOverlayAction);
    }

    if (pauseButton) {
      pauseButton.addEventListener('click', () => {
        if (mode === 'running') pauseGame();
        else if (mode === 'paused') resumeGame();
      });
    }

    if (restartButton) {
      restartButton.addEventListener('click', restartGame);
    }

    if (fullscreenButton) {
      fullscreenButton.addEventListener('click', () => setExpanded(!expanded));
    }

    if (viewCodeButton && codeDialog) {
      viewCodeButton.addEventListener('click', () => {
        codePausedDemo = mode === 'running';
        if (codePausedDemo) pauseGame();

        if (typeof codeDialog.showModal === 'function') {
          codeDialog.showModal();
        } else {
          codeDialog.setAttribute('open', '');
        }

        const codeScroller = codeDialog.querySelector('.demo-code-pre');
        if (codeScroller) codeScroller.scrollTop = 0;
      });

      codeDialog.querySelectorAll('[data-demo-code-close]').forEach((button) => {
        button.addEventListener('click', () => codeDialog.close());
      });

      codeDialog.addEventListener('click', (event) => {
        if (event.target === codeDialog) codeDialog.close();
      });

      codeDialog.addEventListener('close', () => {
        if (!root.isConnected) return;
        if (codePausedDemo && mode === 'paused') resumeGame();
        codePausedDemo = false;
        if (copyCodeButton) copyCodeButton.textContent = 'Salin kode';
      });

      if (copyCodeButton) {
        copyCodeButton.addEventListener('click', async () => {
          try {
            await copyText(def.code);
            copyCodeButton.textContent = 'Tersalin ✓';
            UI.toast('Kode demo disalin ke clipboard.');
            setTimeout(() => {
              if (copyCodeButton) copyCodeButton.textContent = 'Salin kode';
            }, 1800);
          } catch (error) {
            UI.toast('Gagal menyalin kode. Pilih kode lalu salin secara manual.', 'error');
          }
        });
      }
    }

    stage.addEventListener('pointerdown', () => {
      if (mode === 'running' && stage.focus) stage.focus({ preventScroll: true });
    });

    stage.addEventListener('keydown', (event) => {
      if (event.code === 'Escape') {
        event.preventDefault();
        if (mode === 'running') pauseGame();
        else if (mode === 'paused') resumeGame();
        return;
      }

      if (mode !== 'running') {
        if (event.code === 'Enter' || event.code === 'Space') {
          event.preventDefault();
          handleOverlayAction();
        }
        return;
      }

      const key = KEYMAP[event.code];
      if (!key) return;
      event.preventDefault();
      if (!event.repeat) {
        input.held.add(key);
        input.pressed.add(key);
      }
    });

    stage.addEventListener('keyup', (event) => {
      const key = KEYMAP[event.code];
      if (!key) return;
      event.preventDefault();
      input.held.delete(key);
    });

    stage.addEventListener('blur', () => {
      input.held.clear();
    });

    root.querySelectorAll('[data-demo-key]').forEach((button) => {
      const key = button.dataset.demoKey;
      const press = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (mode === 'ready') startGame();
        else if (mode === 'paused') resumeGame();
        else if (mode === 'finished') restartGame();
        input.held.add(key);
        input.pressed.add(key);
      };
      const release = (event) => {
        event.preventDefault();
        input.held.delete(key);
      };
      button.addEventListener('pointerdown', press);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('pointerleave', release);
    });

    canvas.addEventListener('pointerdown', (event) => {
      if (mode !== 'running' || !def.onCanvasPointer) return;
      event.preventDefault();
      def.onCanvasPointer(state, event, canvas, api);
    });

    if (def.bindControls) def.bindControls(root, state, api);

    root.dataset.demoMounted = '1';
    draw();

    const instance = {
      type,
      state,
      start: startGame,
      pause: pauseGame,
      restart: restartGame,
      getMode: () => mode,
      isExpanded: () => expanded,
      toggleFullscreen: () => setExpanded(!expanded),
      destroy() {
        cancelAnimationFrame(rafId);
        if (escapeHandler) document.removeEventListener('keydown', escapeHandler, true);
        root.classList.remove('is-fullscreen');
        document.documentElement.classList.remove('demo-fullscreen-open');
        document.body.classList.remove('demo-fullscreen-open');
        activeInstances.delete(instance);
      }
    };

    stage.__demo = instance;
    activeInstances.add(instance);
    return instance;
  }

  function mountAll(scope = document) {
    scope.querySelectorAll('[data-demo-embed]').forEach((root) => {
      mount(root);
    });
  }

  function destroyAll() {
    activeInstances.forEach((instance) => instance.destroy());
    activeInstances.clear();
  }

  return {
    markup,
    mount,
    mountAll,
    destroyAll,
    activeCount: () => activeInstances.size,
    types: Object.keys(DEMOS)
  };
})();

if (typeof window !== 'undefined') {
  window.GameDemos = GameDemos;
}
