/* ============================================================
   PLAYER.JS  (v2 - dùng sprite pixel art thật cho Ponie)
   Chịu trách nhiệm DUY NHẤT cho: nhân vật Ponie - vị trí, vật lý
   (trọng lực, nhảy, va chạm mặt đất/bệ), và vẽ sprite của nhân
   vật (đi, đứng yên, nhảy, rơi, vẫy tay) từ ảnh PNG đã nạp sẵn.
   ============================================================ */

// ---- Hằng số vật lý ----
const GRAVITY = 1500;       // px/giây^2
const MOVE_SPEED = 220;     // px/giây
const JUMP_FORCE = -560;    // px/giây (âm = đi lên)

class Player {
  constructor() {
    this.width = 52;
    this.height = 64;
    this.x = 40;
    this.y = GROUND_Y - this.height;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.facing = 1; // 1 = phải, -1 = trái
    this.walkFrame = 0;
    this.walkTimer = 0;
    this.isMovingInput = false;
    this.autopilot = null; // dùng cho đoạn tự động đi tới rương quà
    this.waving = false;
    this.waveTimer = 0;
  }

  /** Đặt lại nhân vật về điểm xuất phát (khi chơi lại). */
  reset() {
    this.x = 40;
    this.y = GROUND_Y - this.height;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.autopilot = null;
    this.waving = false;
  }

  /**
   * Cập nhật vật lý & vị trí nhân vật mỗi khung hình.
   * inputState: { left, right, jumpPressed }
   * dt: thời gian giữa 2 khung hình (giây)
   */
  update(dt, inputState) {
    if (this.autopilot) {
      this._updateAutopilot(dt);
      return;
    }

    // ---- Di chuyển ngang ----
    this.isMovingInput = false;
    if (inputState.left) {
      this.vx = -MOVE_SPEED;
      this.facing = -1;
      this.isMovingInput = true;
    } else if (inputState.right) {
      this.vx = MOVE_SPEED;
      this.facing = 1;
      this.isMovingInput = true;
    } else {
      this.vx = 0;
    }

    // ---- Nhảy ----
    if (inputState.jumpPressed && this.onGround) {
      this.vy = JUMP_FORCE;
      this.onGround = false;
    }

    this._applyPhysics(dt);
    this._updateWalkAnimation(dt);
  }

  /** Áp dụng trọng lực + va chạm mặt đất/bệ nhảy, dùng chung cho input thường và autopilot. */
  _applyPhysics(dt) {
    this.vy += GRAVITY * dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.x = Math.max(0, Math.min(this.x, WORLD_WIDTH - this.width));

    const platform = MapModule.getPlatformUnder(this.x, this.y + this.height, this.width);
    if (platform && this.vy >= 0 && this.y + this.height <= platform.y + 16) {
      this.y = platform.y - this.height;
      this.vy = 0;
      this.onGround = true;
      return;
    }

    const centerX = this.x + this.width / 2;
    const standingOnGround = MapModule.isSolidGroundAt(centerX);
    if (standingOnGround && this.y + this.height >= GROUND_Y) {
      this.y = GROUND_Y - this.height;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
  }

  /** Kiểm tra nhân vật đã rơi qua khỏi đáy màn hình (rơi xuống hố) chưa. */
  hasFallenIntoHole() {
    return this.y > CANVAS_HEIGHT + 60;
  }

  _updateWalkAnimation(dt) {
    if (this.isMovingInput && this.onGround) {
      this.walkTimer += dt;
      if (this.walkTimer > 0.1) {
        this.walkTimer = 0;
        this.walkFrame = (this.walkFrame + 1) % 4;
      }
    } else {
      this.walkFrame = 0;
    }
  }

  /** Bắt đầu chuỗi tự động đi thêm vài bước tới trước rương quà. */
  startAutopilotTo(targetX) {
    this.autopilot = { targetX };
  }

  _updateAutopilot(dt) {
    const dir = this.autopilot.targetX > this.x ? 1 : -1;
    this.facing = dir;
    this.vx = dir * MOVE_SPEED * 0.8;
    this._applyPhysics(dt);
    this._updateWalkAnimation(dt);
    this.isMovingInput = true;

    if (Math.abs(this.x - this.autopilot.targetX) < 6) {
      this.vx = 0;
      this.autopilot.done = true;
      this.autopilot = null;
    }
  }

  /** Bật/tắt animation vẫy tay (dùng ở màn ending). */
  setWaving(value) {
    this.waving = value;
    this.waveTimer = 0;
  }

  /** Chọn key ảnh sprite phù hợp với trạng thái hiện tại. */
  _currentFrameKey() {
    if (this.waving) {
      const idx = Math.floor(this.waveTimer * 5) % 2;
      return PONIE_FRAME_KEYS.wave[idx];
    }
    if (!this.onGround) {
      return this.vy < 0 ? PONIE_FRAME_KEYS.jump : PONIE_FRAME_KEYS.fall;
    }
    if (this.isMovingInput) {
      return PONIE_FRAME_KEYS.walk[this.walkFrame];
    }
    return PONIE_FRAME_KEYS.idle;
  }

  // ============================================================
  //  VẼ SPRITE PIXEL CỦA NHÂN VẬT (ảnh PNG thật, lật theo hướng)
  // ============================================================
  draw(ctx, cameraX, elapsed) {
    const sx = Math.round(this.x - cameraX);
    const sy = Math.round(this.y);
    const dir = this.facing;

    const key = this._currentFrameKey();
    const img = IMAGES[key];
    if (!img || !img.complete) return;

    const bounce =
      this.onGround && this.isMovingInput
        ? Math.abs(Math.sin(this.walkFrame * 1.5)) * 2
        : 0;

    // vẽ hơi rộng hơn hitbox một chút để nhìn "đầy đặn" như pixel art thật
    const drawW = this.width + 6;
    const drawH = this.height + 6;
    const drawX = sx - (drawW - this.width) / 2;
    const drawY = sy - bounce - (drawH - this.height) + 2;

    ctx.save();
    if (dir === -1) {
      ctx.translate(drawX * 2 + drawW, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } else {
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }
    ctx.restore();
  }

  /** Cập nhật timer riêng cho animation vẫy tay (gọi mỗi khung hình ở màn ending). */
  updateWaveTimer(dt) {
    this.waveTimer += dt;
  }
}
