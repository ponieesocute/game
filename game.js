/* ============================================================
   GAME.JS  (v2)
   File TỔNG - tải trước asset (màn Loading), khởi động game,
   quản lý vòng lặp chính (game loop), máy trạng thái điều phối
   toàn bộ luồng chơi, xử lý input bàn phím, và âm thanh pixel.
   ============================================================ */

// ---- Lấy canvas & context vẽ ----
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false; // giữ cho pixel art sắc nét, không bị mờ

// ---- Trạng thái input bàn phím / chạm ----
const inputState = { left: false, right: false, jumpPressed: false };

// ---- Nhân vật chính (khởi tạo sau khi map.js đã có GROUND_Y) ----
const player = new Player();

// ---- Camera (theo trục X, luôn bám theo nhân vật) ----
let cameraX = 0;

// ---- Máy trạng thái của toàn bộ trải nghiệm ----
// loading -> name -> intro -> playing -> (dead <-> playing) -> chestWalk -> chestReady
// -> chestOpening -> congrats -> card -> preAsk -> ask -> ending
let gameState = "loading";

// ---- Thời gian ----
let lastTimestamp = 0;
let elapsedTime = 0;

// ---- Hiệu ứng confetti (chỉ dùng ở màn ending khi chọn "Rất sẵn lòng") ----
let confettiParticles = [];

/* ============================================================
   ÂM THANH PIXEL NHẸ (Web Audio API - không cần file mp3 ngoài)
   ============================================================ */
const AudioManager = {
  ctx: null,
  musicTimer: null,
  musicStep: 0,

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.startBackgroundMusic();
  },

  _tone(freq, duration, type = "sine", volume = 0.06, delay = 0) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    const startAt = this.ctx.currentTime + delay;
    osc.start(startAt);
    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    osc.stop(startAt + duration);
  },

  startBackgroundMusic() {
    const melody = [523, 587, 659, 587, 523, 494, 523, 0];
    const playStep = () => {
      const note = melody[this.musicStep % melody.length];
      if (note > 0) this._tone(note, 0.35, "triangle", 0.035);
      this.musicStep++;
    };
    playStep();
    this.musicTimer = setInterval(playStep, 420);
  },

  playPickup() {
    this._tone(880, 0.12, "square", 0.05);
    this._tone(1175, 0.14, "square", 0.04, 0.06);
  },

  playJump() {
    this._tone(440, 0.1, "square", 0.04);
  },

  playDeath() {
    this._tone(300, 0.15, "sawtooth", 0.05);
    this._tone(200, 0.25, "sawtooth", 0.05, 0.12);
  },

  playChestOpen() {
    this._tone(660, 0.15, "triangle", 0.06);
    this._tone(880, 0.15, "triangle", 0.06, 0.12);
    this._tone(1100, 0.25, "triangle", 0.06, 0.24);
  },

  playYay() {
    [660, 784, 988, 1318].forEach((f, i) => this._tone(f, 0.18, "square", 0.05, i * 0.09));
  },
};

/* ============================================================
   KHỞI ĐỘNG THẬT SỰ: tải trước toàn bộ ảnh pixel art, hiện %
   trên màn Loading, xong mới gắn sự kiện & bắt đầu vòng lặp.
   ============================================================ */
function boot() {
  AssetLoader.loadAll((loaded, total) => {
    UIModule.setLoadingProgress(loaded, total);
  }).then(() => {
    UIModule.finishLoading(() => {
      gameState = "name";
      wireGameEvents();
      requestAnimationFrame(gameLoop);
    });
  });
}

function wireGameEvents() {
  UIModule.initNameEntry((name) => {
    AudioManager.init(); // âm thanh chỉ được phép bắt đầu sau tương tác người dùng
    startIntro(name);
  });

  UIModule.setupBackpack();
  UIModule.setupTouchControls(inputState);

  window.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "a", "A"].includes(e.key)) inputState.left = true;
    if (["ArrowRight", "d", "D"].includes(e.key)) inputState.right = true;
    if (["ArrowUp", "w", "W", " "].includes(e.key)) inputState.jumpPressed = true;
  });
  window.addEventListener("keyup", (e) => {
    if (["ArrowLeft", "a", "A"].includes(e.key)) inputState.left = false;
    if (["ArrowRight", "d", "D"].includes(e.key)) inputState.right = false;
    if (["ArrowUp", "w", "W", " "].includes(e.key)) inputState.jumpPressed = false;
  });
}

/* ============================================================
   LUỒNG MÀN INTRO
   ============================================================ */
function startIntro(name) {
  gameState = "intro";
  const introLines = [
    "Mỗi khoảnh khắc bên bạn đều là một phần không thể quên của Ponie. ❤️",
    "Cảm ơn bạn vì đã luôn đồng hành cùng Ponie.",
    "Sẵn sàng đồng hành cùng Ponie thêm một lần nữa chứ?",
  ];
  UIModule.playDialogueSequence(introLines, () => {
    gameState = "playing";
    UIModule.showHUD();
  });
}

/* ============================================================
   XỬ LÝ CHẾT / THỬ LẠI
   ============================================================ */
function handleDeath() {
  gameState = "dead";
  AudioManager.playDeath();
  UIModule.showDeathScreen(() => {
    player.reset();
    Inventory.reset();
    MapModule.reset();
    gameState = "playing";
  });
}

/* ============================================================
   LUỒNG SAU KHI ĐỦ 10/10 VẬT PHẨM
   ============================================================ */
function handleInventoryComplete() {
  gameState = "chestWalk";
  UIModule.hideHUD();
  player.startAutopilotTo(chest.x - 40);
}

function handleChestOpen() {
  gameState = "chestOpening";
  chest.opened = true;
  AudioManager.playChestOpen();
  setTimeout(() => {
    gameState = "congrats";
    UIModule.showCongrats(() => {
      gameState = "card";
      UIModule.showInvitationCard(UIModule.playerName, () => {
        startPreAskDialogue();
      });
    });
  }, 900);
}

function startPreAskDialogue() {
  gameState = "preAsk";
  UIModule.playDialogueSequence(
    ["Mình sẽ rất vui nếu có bạn ở đó 🌼"],
    () => {
      gameState = "ask";
      UIModule.showAskAttend((answer) => {
        finishGame(answer);
      });
    }
  );
}

function finishGame(answer) {
  gameState = "ending";
  saveResponse(UIModule.playerName, answer);
  player.setWaving(true);

  if (answer === "yes") {
    AudioManager.playYay();
    spawnConfetti();
  }

  UIModule.showEnding(answer);
}

/* ============================================================
   CONFETTI PIXEL (chỉ khi người chơi chọn tham dự)
   ============================================================ */
function spawnConfetti() {
  const colors = ["#FF9F5A", "#FF6F59", "#FFD84D", "#8FCB6E", "#BEE9FF"];
  confettiParticles = [];
  for (let i = 0; i < 60; i++) {
    confettiParticles.push({
      x: Math.random() * CANVAS_WIDTH,
      y: -Math.random() * 200,
      vy: 80 + Math.random() * 80,
      vx: (Math.random() - 0.5) * 60,
      size: 5 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI,
    });
  }
}

function updateConfetti(dt) {
  confettiParticles.forEach((p) => {
    p.y += p.vy * dt;
    p.x += p.vx * dt;
    p.rotation += dt * 3;
    if (p.y > CANVAS_HEIGHT + 20) {
      p.y = -20;
      p.x = Math.random() * CANVAS_WIDTH;
    }
  });
}

function drawConfetti() {
  confettiParticles.forEach((p) => {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    ctx.restore();
  });
}

/* ============================================================
   KIỂM TRA VA CHẠM TRONG LÚC CHƠI (nhặt đồ + chướng ngại vật)
   ============================================================ */
function updateGameplayCollisions() {
  const worldItems = itemPositions.filter((pos) => !ITEM_LIST[pos.id].collected);
  worldItems.forEach((pos) => {
    const baseY = pos.onPlatform ? platforms[pos.platformIndex].y : GROUND_Y;
    const ix = pos.x;
    const iy = baseY - ITEM_SIZE - 6;
    const hit =
      player.x < ix + ITEM_SIZE &&
      player.x + player.width > ix &&
      player.y < iy + ITEM_SIZE &&
      player.y + player.height > iy;
    if (hit) {
      const collected = Inventory.collectItem(pos.id);
      if (collected) {
        AudioManager.playPickup();
        const screenX = pos.x - cameraX;
        const screenY = iy;
        UIModule.showPickupPopup(collected, screenX, screenY);
        if (Inventory.isComplete()) {
          handleInventoryComplete();
        }
      }
    }
  });

  if (player.hasFallenIntoHole()) {
    handleDeath();
    return;
  }

  if (MapModule.checkRockHit(player.x, player.y, player.width, player.height)) {
    handleDeath();
    return;
  }

  if (MapModule.checkPlantHit(player.x, player.y, player.width, player.height)) {
    handleDeath();
    return;
  }
}

/* ============================================================
   CẬP NHẬT CAMERA (luôn bám theo nhân vật, giới hạn trong world)
   ============================================================ */
function updateCamera() {
  const targetX = player.x + player.width / 2 - CANVAS_WIDTH / 2;
  cameraX += (targetX - cameraX) * 0.12; // camera mượt, hơi trễ theo nhân vật
  cameraX = Math.max(0, Math.min(cameraX, WORLD_WIDTH - CANVAS_WIDTH));
}

/* ============================================================
   VÒNG LẶP CHÍNH CỦA GAME
   ============================================================ */
function gameLoop(timestamp) {
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05) || 0;
  lastTimestamp = timestamp;
  elapsedTime += dt;

  if (gameState === "playing") {
    if (inputState.jumpPressed && player.onGround) AudioManager.playJump();
    player.update(dt, inputState);
    if (inputState.jumpPressed && !player.onGround) inputState.jumpPressed = false;
    MapModule.updateRocks(dt);
    updateGameplayCollisions();
    updateCamera();
  } else if (gameState === "chestWalk") {
    player.update(dt, inputState);
    MapModule.updateRocks(dt);
    updateCamera();
    if (!player.autopilot) {
      gameState = "chestReady";
      UIModule.showChestButton(handleChestOpen);
    }
  } else if (gameState === "ending") {
    player.updateWaveTimer(dt);
    if (confettiParticles.length) updateConfetti(dt);
  }

  drawFrame();

  requestAnimationFrame(gameLoop);
}

function drawFrame() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  if (gameState === "loading") return; // chưa có gì để vẽ, đợi asset tải xong

  MapModule.drawBackground(ctx, cameraX, elapsedTime);
  MapModule.drawHoles(ctx, cameraX);
  MapModule.drawGround(ctx, cameraX, elapsedTime);
  MapModule.drawScenery(ctx, cameraX);
  MapModule.drawPlatforms(ctx, cameraX);

  const showWorldObjects = ["playing", "chestWalk", "chestReady", "chestOpening", "congrats", "card", "preAsk", "ask", "ending"];
  if (showWorldObjects.includes(gameState)) {
    MapModule.drawItems(ctx, cameraX, elapsedTime);
    MapModule.drawPlants(ctx, cameraX, elapsedTime);
    MapModule.drawRocks(ctx, cameraX);
  }

  const showChest = ["chestWalk", "chestReady", "chestOpening", "congrats", "card", "preAsk", "ask", "ending"];
  if (showChest.includes(gameState)) {
    MapModule.drawChest(ctx, cameraX, gameState === "chestOpening" || chest.opened);
  }

  if (gameState !== "name") {
    player.draw(ctx, cameraX, elapsedTime);
  }

  if (gameState === "ending" && confettiParticles.length) {
    drawConfetti();
  }
}

// ---- Bắt đầu: tải asset trước, KHÔNG chạy game loop cho tới khi xong ----
boot();
