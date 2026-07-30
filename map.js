/* ============================================================
   MAP.JS  (v2 - dùng ảnh pixel art thật + cảnh vật chủ đề
   "hành trình đại học": cổng trường, thư viện, tháp đồng hồ,
   đài phun nước, cây, ghế đá, đèn đường, cờ...)

   Chịu trách nhiệm DUY NHẤT cho: dữ liệu bản đồ (mặt đất, hố,
   bệ nhảy, vật phẩm, chướng ngại vật, rương quà, cảnh vật trang
   trí), việc VẼ toàn bộ thế giới game lên canvas, và các hàm
   kiểm tra va chạm liên quan tới địa hình.
   ============================================================ */

// ---- Kích thước canvas logic (được game.js dùng lại) ----
const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 540;

// ---- Thế giới dài khoảng 4.5 màn hình ----
const WORLD_WIDTH = 4500;
const GROUND_Y = 460; // toạ độ y của mặt đất (mọi thứ đứng trên đường này)

/* ------------------------------------------------------------
   MẶT ĐẤT: các đoạn đất liền [x1, x2]. Khoảng trống giữa các
   đoạn chính là HỐ (rơi xuống sẽ chết).
------------------------------------------------------------ */
const groundSegments = [
  [0, 700],
  [770, 1500],
  [1570, 2300],
  [2370, 3100],
  [3170, 3900],
  [3970, WORLD_WIDTH],
];

/* ------------------------------------------------------------
   BỆ NHẢY nhỏ lơ lửng (để lấy vài vật phẩm cần nhảy lên)
------------------------------------------------------------ */
const platforms = [
  { x: 1640, y: 350, w: 140, h: 24 },
  { x: 3240, y: 350, w: 140, h: 24 },
];

/* ------------------------------------------------------------
   10 VẬT PHẨM BẮT BUỘC - toạ độ khớp với ITEM_LIST trong inventory.js
------------------------------------------------------------ */
const itemPositions = [
  { id: 0, x: 150, onPlatform: false },
  { id: 1, x: 550, onPlatform: false },
  { id: 2, x: 950, onPlatform: false },
  { id: 3, x: 1710, onPlatform: true, platformIndex: 0 },
  { id: 4, x: 1950, onPlatform: false },
  { id: 5, x: 2500, onPlatform: false },
  { id: 6, x: 3310, onPlatform: true, platformIndex: 1 },
  { id: 7, x: 3550, onPlatform: false },
  { id: 8, x: 4050, onPlatform: false },
  { id: 9, x: 4400, onPlatform: false },
];

const ITEM_SIZE = 30;         // hitbox va chạm (giữ nguyên logic cũ)
const ITEM_DRAW_SIZE = 38;    // kích thước vẽ ảnh vật phẩm (to hơn 1 chút cho rõ)

/* ------------------------------------------------------------
   CHƯỚNG NGẠI VẬT
------------------------------------------------------------ */
const rockSpawners = [
  { x: 1150, interval: 2.4, timer: 1.0, active: null },
  { x: 2800, interval: 2.4, timer: 1.6, active: null },
];
const ROCK_SIZE = 30;
const ROCK_SPEED = 260; // px/giây

const plants = [
  { x: 1250, w: 40, h: 52 },
  { x: 2950, w: 40, h: 52 },
];

/* ------------------------------------------------------------
   RƯƠNG QUÀ - xuất hiện sau khi đủ 10/10 vật phẩm
------------------------------------------------------------ */
const chest = { x: WORLD_WIDTH - 40, w: 56, h: 50, opened: false };

/* ------------------------------------------------------------
   MÂY (trang trí, trôi nhẹ trên bầu trời) - dùng ảnh scCloud
------------------------------------------------------------ */
const clouds = [
  { x: 100, y: 70, scale: 1.4, speed: 6 },
  { x: 420, y: 40, scale: 1.0, speed: 4 },
  { x: 780, y: 100, scale: 1.6, speed: 5 },
  { x: 1200, y: 60, scale: 1.2, speed: 6 },
  { x: 1700, y: 90, scale: 1.1, speed: 4 },
  { x: 2200, y: 50, scale: 1.5, speed: 5 },
  { x: 2700, y: 80, scale: 1.2, speed: 6 },
  { x: 3200, y: 55, scale: 1.4, speed: 4 },
  { x: 3700, y: 95, scale: 1.1, speed: 5 },
  { x: 4200, y: 65, scale: 1.5, speed: 6 },
];

/* ------------------------------------------------------------
   CẢNH VẬT NỀN - chủ đề "hành trình đại học" đặt dọc theo map:
   cổng trường (nhập học) -> thư viện/giảng đường -> tháp đồng hồ
   & đài phun nước (ôn thi) -> cây cối/ghế đá -> cờ mừng tốt
   nghiệp trước rương quà. Chỉ trang trí, KHÔNG va chạm.
------------------------------------------------------------ */
const sceneryItems = [
  { type: "scGate", x: 40, scale: 1.7 },
  { type: "scTree", x: 260, scale: 1.3 },
  { type: "scBench", x: 440, scale: 1.2 },
  { type: "scLamp", x: 610, scale: 1.4 },

  { type: "scTree", x: 830, scale: 1.5 },
  { type: "scLibrary", x: 1060, scale: 2.1 },
  { type: "scLamp", x: 1310, scale: 1.3 },
  { type: "scBush", x: 1440, scale: 1.3 },

  { type: "scClocktower", x: 1660, scale: 1.8 },
  { type: "scFountain", x: 1900, scale: 1.8 },
  { type: "scBench", x: 2110, scale: 1.2 },
  { type: "scTree", x: 2240, scale: 1.4 },

  { type: "scLamp", x: 2430, scale: 1.3 },
  { type: "scTree", x: 2610, scale: 1.5 },
  { type: "scBush", x: 2810, scale: 1.3 },
  { type: "scFlag", x: 3010, scale: 1.4 },

  { type: "scTree", x: 3230, scale: 1.4 },
  { type: "scLamp", x: 3460, scale: 1.3 },
  { type: "scBench", x: 3660, scale: 1.2 },
  { type: "scFlag", x: 3840, scale: 1.4 },

  { type: "scFlag", x: 4010, scale: 1.5 },
  { type: "scTree", x: 4160, scale: 1.4 },
  { type: "scFlag", x: 4310, scale: 1.5 },
  { type: "scGate", x: 4460, scale: 1.7 },
];

const DRAW_SCALE = 3; // hệ số phóng to chung cho ảnh cảnh vật pixel (giữ nét sắc)

const MapModule = {

  /** Reset trạng thái động của map (đá rơi, rương) khi chơi lại. */
  reset() {
    rockSpawners.forEach((r) => {
      r.timer = 1.0;
      r.active = null;
    });
    chest.opened = false;
  },

  /** Trả về true nếu toạ độ x nằm trên một đoạn đất liền (không phải hố). */
  isSolidGroundAt(x) {
    return groundSegments.some(([x1, x2]) => x >= x1 && x <= x2);
  },

  /** Kiểm tra va chạm với các bệ nhảy, trả về bệ đang đứng lên (hoặc null). */
  getPlatformUnder(playerX, playerY, playerW) {
    for (const p of platforms) {
      const withinX = playerX + playerW > p.x && playerX < p.x + p.w;
      const withinY = playerY >= p.y - 4 && playerY <= p.y + 14;
      if (withinX && withinY) return p;
    }
    return null;
  },

  /** Cập nhật đá rơi mỗi khung hình. dt tính bằng giây. */
  updateRocks(dt) {
    rockSpawners.forEach((spawner) => {
      if (spawner.active) {
        spawner.active.y += ROCK_SPEED * dt;
        if (spawner.active.y > GROUND_Y) {
          spawner.active = null;
          spawner.timer = spawner.interval;
        }
      } else {
        spawner.timer -= dt;
        if (spawner.timer <= 0) {
          spawner.active = { y: -ROCK_SIZE };
        }
      }
    });
  },

  /** Kiểm tra nhân vật có đang chạm đá rơi nào không. */
  checkRockHit(playerX, playerY, playerW, playerH) {
    for (const spawner of rockSpawners) {
      if (!spawner.active) continue;
      const rx = spawner.x - ROCK_SIZE / 2;
      const ry = spawner.active.y;
      const hit =
        playerX < rx + ROCK_SIZE &&
        playerX + playerW > rx &&
        playerY < ry + ROCK_SIZE &&
        playerY + playerH > ry;
      if (hit) return true;
    }
    return false;
  },

  /** Kiểm tra nhân vật có chạm cây ăn thịt không. */
  checkPlantHit(playerX, playerY, playerW, playerH) {
    for (const plant of plants) {
      const px = plant.x - plant.w / 2;
      const py = GROUND_Y - plant.h;
      const hit =
        playerX < px + plant.w &&
        playerX + playerW > px &&
        playerY < py + plant.h &&
        playerY + playerH > py;
      if (hit) return true;
    }
    return false;
  },

  /** Kiểm tra nhân vật có chạm rương quà không. */
  isNearChest(playerX) {
    return Math.abs(playerX - chest.x) < 60;
  },

  // ============================================================
  //  VẼ TOÀN BỘ THẾ GIỚI
  // ============================================================

  /** Vẽ bầu trời gradient ấm áp + mây pixel trôi + đồi xa. */
  drawBackground(ctx, cameraX, elapsed) {
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    sky.addColorStop(0, "#BEE9FF");
    sky.addColorStop(1, "#FFE9C7");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Đồi xa (parallax nhẹ, trang trí)
    ctx.fillStyle = "#CDEBA4";
    const hillOffset = -cameraX * 0.5;
    for (let i = 0; i < 12; i++) {
      const hx = i * 420 + hillOffset;
      ctx.fillRect(hx, GROUND_Y - 30, 260, 30);
    }

    // Mây ảnh pixel, trôi chậm theo thời gian, parallax theo camera
    const cloudImg = IMAGES.scCloud;
    if (cloudImg && cloudImg.complete) {
      clouds.forEach((c) => {
        const drift = (elapsed * c.speed) % (WORLD_WIDTH + 300);
        const screenX = c.x + drift - cameraX * 0.3 - 150;
        const dw = cloudImg.naturalWidth * c.scale;
        const dh = cloudImg.naturalHeight * c.scale;
        if (screenX + dw < 0 || screenX > CANVAS_WIDTH) return;
        ctx.drawImage(cloudImg, screenX, c.y, dw, dh);
      });
    }
  },

  /** Vẽ mặt đất pixel (đất nâu + dải cỏ hoạ tiết ở trên). */
  drawGround(ctx, cameraX, elapsed) {
    const groundImg = IMAGES.tileGround;
    groundSegments.forEach(([x1, x2]) => {
      const sx = x1 - cameraX;
      const width = x2 - x1;
      if (sx + width < 0 || sx > CANVAS_WIDTH) return;

      // Lớp đất nâu nền
      ctx.fillStyle = "#B5793F";
      ctx.fillRect(sx, GROUND_Y, width, CANVAS_HEIGHT - GROUND_Y);

      // Dải texture cỏ + đất pixel, lặp lại ngang bằng ảnh thật
      if (groundImg && groundImg.complete) {
        const tileW = groundImg.naturalWidth * 3;
        const tileH = groundImg.naturalHeight * 3;
        for (let tx = 0; tx < width + tileW; tx += tileW) {
          const drawX = sx + tx;
          if (drawX + tileW < 0 || drawX > CANVAS_WIDTH) continue;
          ctx.drawImage(groundImg, drawX, GROUND_Y - 6, tileW, tileH);
        }
      }

      // Ngọn cỏ rung nhẹ thêm phía trên dải texture (điểm nhấn sống động)
      ctx.fillStyle = "#5A9950";
      for (let i = 6; i < width; i += 26) {
        const sway = Math.sin(elapsed * 3 + i) * 2;
        ctx.fillRect(sx + i + sway, GROUND_Y - 18, 4, 8);
      }
    });
  },

  /** Vẽ hố (vực sâu tối màu). */
  drawHoles(ctx, cameraX) {
    ctx.fillStyle = "#402713";
    for (let i = 0; i < groundSegments.length - 1; i++) {
      const holeStart = groundSegments[i][1];
      const holeEnd = groundSegments[i + 1][0];
      const sx = holeStart - cameraX;
      const width = holeEnd - holeStart;
      if (sx + width < 0 || sx > CANVAS_WIDTH) continue;
      ctx.fillRect(sx, GROUND_Y, width, CANVAS_HEIGHT - GROUND_Y);
    }
  },

  /** Vẽ cảnh vật trang trí (cổng, thư viện, tháp đồng hồ, cây, ghế...). */
  drawScenery(ctx, cameraX) {
    sceneryItems.forEach((item) => {
      const img = IMAGES[item.type];
      if (!img || !img.complete) return;
      const dw = img.naturalWidth * DRAW_SCALE * item.scale;
      const dh = img.naturalHeight * DRAW_SCALE * item.scale;
      const sx = item.x - cameraX - dw / 2;
      const sy = GROUND_Y - dh + 4;
      if (sx + dw < 0 || sx > CANVAS_WIDTH) return;
      ctx.drawImage(img, sx, sy, dw, dh);
    });
  },

  /** Vẽ các bệ nhảy pixel. */
  drawPlatforms(ctx, cameraX) {
    const img = IMAGES.tilePlatform;
    platforms.forEach((p) => {
      const sx = p.x - cameraX;
      if (sx + p.w < 0 || sx > CANVAS_WIDTH) return;
      if (img && img.complete) {
        ctx.drawImage(img, sx, p.y, p.w, p.h);
      } else {
        ctx.fillStyle = "#E8A85C";
        ctx.fillRect(sx, p.y, p.w, p.h);
      }
    });
  },

  /** Vẽ các vật phẩm chưa được nhặt, với hiệu ứng bồng bềnh + phát sáng. */
  drawItems(ctx, cameraX, elapsed) {
    itemPositions.forEach((pos) => {
      const item = ITEM_LIST[pos.id];
      if (item.collected) return;

      const sx = pos.x - cameraX;
      if (sx < -40 || sx > CANVAS_WIDTH + 40) return;

      const baseY = pos.onPlatform ? platforms[pos.platformIndex].y : GROUND_Y;
      const bob = Math.sin(elapsed * 4 + pos.x) * 4;
      const sy = baseY - ITEM_SIZE - 6 + bob;

      // Bệ sáng phát quang pixel bên dưới vật phẩm
      ctx.fillStyle = "rgba(255, 216, 77, 0.35)";
      ctx.beginPath();
      ctx.ellipse(sx + ITEM_SIZE / 2, baseY - 2, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const img = IMAGES[ITEM_IMAGE_KEYS[pos.id]];
      const drawX = sx + ITEM_SIZE / 2 - ITEM_DRAW_SIZE / 2;
      const drawY = sy + ITEM_SIZE / 2 - ITEM_DRAW_SIZE / 2;
      if (img && img.complete) {
        ctx.drawImage(img, drawX, drawY, ITEM_DRAW_SIZE, ITEM_DRAW_SIZE);
      }
    });

    return this.getItemScreenRects(cameraX);
  },

  /** Trả về toạ độ hitbox màn hình hiện tại của các vật phẩm còn lại. */
  getItemScreenRects(cameraX) {
    return itemPositions
      .filter((pos) => !ITEM_LIST[pos.id].collected)
      .map((pos) => {
        const baseY = pos.onPlatform ? platforms[pos.platformIndex].y : GROUND_Y;
        return {
          id: pos.id,
          x: pos.x,
          y: baseY - ITEM_SIZE - 6,
          w: ITEM_SIZE,
          h: ITEM_SIZE,
        };
      });
  },

  /** Vẽ đá rơi. */
  drawRocks(ctx, cameraX) {
    const img = IMAGES.rock;
    rockSpawners.forEach((spawner) => {
      if (!spawner.active) return;
      const sx = spawner.x - ROCK_SIZE / 2 - cameraX;
      const sy = spawner.active.y;
      if (img && img.complete) {
        ctx.drawImage(img, sx, sy, ROCK_SIZE, ROCK_SIZE);
      }
    });
  },

  /** Vẽ cây ăn thịt (đổi ảnh miệng mở/đóng theo nhịp thời gian). */
  drawPlants(ctx, cameraX, elapsed) {
    const chomp = Math.sin(elapsed * 6) > 0.4;
    const img = chomp ? IMAGES.plantOpen : IMAGES.plantClosed;
    plants.forEach((plant) => {
      const sx = plant.x - plant.w / 2 - cameraX;
      const sy = GROUND_Y - plant.h;
      if (sx + plant.w < 0 || sx > CANVAS_WIDTH) return;
      if (img && img.complete) {
        ctx.drawImage(img, sx, sy, plant.w, plant.h);
      }
    });
  },

  /** Vẽ rương quà pixel (đóng hoặc mở tuỳ trạng thái) + hào quang khi mở. */
  drawChest(ctx, cameraX, glow) {
    const sx = chest.x - chest.w / 2 - cameraX;
    const sy = GROUND_Y - chest.h;

    if (glow) {
      ctx.fillStyle = "rgba(255, 216, 77, 0.5)";
      ctx.beginPath();
      ctx.arc(sx + chest.w / 2, sy + chest.h / 2, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    const img = chest.opened ? IMAGES.chestOpen : IMAGES.chestClosed;
    if (img && img.complete) {
      ctx.drawImage(img, sx, sy, chest.w, chest.h);
    }
  },
};
