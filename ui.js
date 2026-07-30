/* ============================================================
   UI.JS  (v2)
   Chịu trách nhiệm DUY NHẤT cho: mọi giao diện overlay HTML
   nằm trên canvas - màn Loading, màn nhập tên, hộp thoại RPG,
   ba lô, màn chết, rương quà, thiệp mời (ảnh PNG thật + overlay
   tên), câu hỏi tham dự, và màn kết thúc.
   Không chứa logic vật lý / game loop.
   ============================================================ */

const UIModule = {

  playerName: "",

  // ------------------------------------------------------------
  // TIỆN ÍCH CHUNG
  // ------------------------------------------------------------
  show(id) {
    document.getElementById(id).classList.remove("hidden");
  },
  hide(id) {
    document.getElementById(id).classList.add("hidden");
  },

  // ------------------------------------------------------------
  // MÀN LOADING (tải asset trước khi vào game)
  // ------------------------------------------------------------
  setLoadingProgress(loaded, total) {
    const pct = Math.round((loaded / total) * 100);
    const bar = document.getElementById("loading-bar-fill");
    const label = document.getElementById("loading-label");
    if (bar) bar.style.width = `${pct}%`;
    if (label) label.textContent = `Đang tải hành trang... ${pct}%`;
  },

  finishLoading(onDone) {
    const label = document.getElementById("loading-label");
    if (label) label.textContent = "Sẵn sàng!";
    setTimeout(() => {
      this.hide("screen-loading");
      this.show("screen-name-entry");
      onDone && onDone();
    }, 350);
  },

  // ------------------------------------------------------------
  // MÀN NHẬP TÊN
  // ------------------------------------------------------------
  initNameEntry(onStart) {
    const input = document.getElementById("player-name-input");
    const btn = document.getElementById("btn-start-journey");

    const tryStart = () => {
      const name = input.value.trim();
      if (!name) {
        input.focus();
        input.style.borderColor = "#FF6F59";
        setTimeout(() => (input.style.borderColor = ""), 600);
        return;
      }
      this.playerName = name;
      // Lưu tên vào localStorage để nhớ cho lần chơi sau (không bắt buộc)
      try {
        localStorage.setItem("graduation_player_name", name);
      } catch (e) {}
      this.hide("screen-name-entry");
      onStart(name);
    };

    // Gợi ý lại tên đã nhập lần trước (nếu có)
    try {
      const savedName = localStorage.getItem("graduation_player_name");
      if (savedName) input.value = savedName;
    } catch (e) {}

    btn.addEventListener("click", tryStart);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") tryStart();
    });
  },

  // ------------------------------------------------------------
  // HỘP THOẠI RPG
  // ------------------------------------------------------------
  playDialogueSequence(lines, onComplete) {
    const box = document.getElementById("rpg-textbox");
    const content = document.getElementById("rpg-textbox-content");
    let index = 0;

    this.show("rpg-textbox");

    const showLine = () => {
      content.textContent = lines[index];
    };

    const handleClick = () => {
      index++;
      if (index >= lines.length) {
        box.removeEventListener("click", handleClick);
        this.hide("rpg-textbox");
        onComplete && onComplete();
        return;
      }
      showLine();
    };

    showLine();
    box.addEventListener("click", handleClick);
  },

  // ------------------------------------------------------------
  // HUD
  // ------------------------------------------------------------
  showHUD() {
    document.getElementById("game-hud").classList.remove("hidden");
    Inventory.updateCounterUI();
  },
  hideHUD() {
    document.getElementById("game-hud").classList.add("hidden");
  },

  setupBackpack() {
    document.getElementById("backpack-icon").addEventListener("click", () => {
      Inventory.renderGrid();
      Inventory.open();
    });
    document.getElementById("btn-close-inventory").addEventListener("click", () => {
      Inventory.close();
    });
  },

  // ------------------------------------------------------------
  // POPUP NHẶT VẬT PHẨM (icon ảnh thật, nổi trên đầu nhân vật)
  // ------------------------------------------------------------
  showPickupPopup(item, screenX, screenY) {
    const popup = document.getElementById("pickup-popup");
    const imgKey = ITEM_IMAGE_KEYS[item.id];
    const src = ASSET_MANIFEST[imgKey];
    popup.innerHTML = `<img src="${src}" alt="" /><span>+ ${item.name}</span>`;

    const canvas = document.getElementById("game-canvas");
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / CANVAS_WIDTH;
    const scaleY = rect.height / CANVAS_HEIGHT;

    popup.style.left = `${rect.left + screenX * scaleX}px`;
    popup.style.top = `${rect.top + screenY * scaleY}px`;

    popup.classList.remove("hidden");
    popup.style.animation = "none";
    void popup.offsetWidth;
    popup.style.animation = "";

    clearTimeout(this._popupTimeout);
    this._popupTimeout = setTimeout(() => {
      popup.classList.add("hidden");
    }, 1000);
  },

  // ------------------------------------------------------------
  // MÀN CHẾT
  // ------------------------------------------------------------
  showDeathScreen(onRetry) {
    this.show("screen-death");
    const btn = document.getElementById("btn-retry");
    const handler = () => {
      this.hide("screen-death");
      btn.removeEventListener("click", handler);
      onRetry();
    };
    btn.addEventListener("click", handler);
  },

  // ------------------------------------------------------------
  // RƯƠNG QUÀ
  // ------------------------------------------------------------
  showChestButton(onOpen) {
    this.show("screen-open-chest");
    const btn = document.getElementById("btn-open-chest");
    const handler = () => {
      this.hide("screen-open-chest");
      btn.removeEventListener("click", handler);
      onOpen();
    };
    btn.addEventListener("click", handler);
  },

  // ------------------------------------------------------------
  // MÀN HÌNH TỐI DẦN + CHÚC MỪNG
  // ------------------------------------------------------------
  showCongrats(onDone) {
    this.show("screen-congrats");
    setTimeout(() => {
      this.hide("screen-congrats");
      onDone();
    }, 2600);
  },

  // ------------------------------------------------------------
  // THIỆP MỜI - 2 trang, nền là ảnh PNG thật (card_page1/2.png),
  // chữ (tên người chơi + thông tin sự kiện) được overlay bằng HTML
  // để bạn dễ chỉnh sửa qua config.js mà không cần sửa lại ảnh.
  // ------------------------------------------------------------
  showInvitationCard(playerName, onDone) {
    this.show("screen-card");
    const cardEl = document.getElementById("invitation-card");
    const btnPrev = document.getElementById("btn-card-prev");
    const btnNext = document.getElementById("btn-card-next");
    let page = 1;

    const cfg = typeof GAME_CONFIG !== "undefined" ? GAME_CONFIG : {};

    const renderPage = () => {
      if (page === 1) {
        cardEl.style.backgroundImage = `url('${ASSET_MANIFEST.cardPage1}')`;
        cardEl.innerHTML = `
          <div class="card-overlay card-overlay-page1">
            <p class="card-line card-small">Thân mời</p>
            <p class="card-line card-name">${this._escapeHtml(playerName)}</p>
            <p class="card-line card-small">đến tham dự lễ tốt nghiệp của Ponie</p>
          </div>
        `;
      } else {
        cardEl.style.backgroundImage = `url('${ASSET_MANIFEST.cardPage2}')`;
        cardEl.innerHTML = `
          <div class="card-overlay card-overlay-page2">
            <p class="card-line card-detail">🕒 ${this._escapeHtml(cfg.EVENT_TIME || "")}</p>
            <p class="card-line card-detail">📅 ${this._escapeHtml(cfg.EVENT_DATE || "")}</p>
            <p class="card-line card-detail">📍 ${this._escapeHtml(cfg.EVENT_PLACE || "")}</p>
          </div>
        `;
      }
      btnPrev.style.visibility = page === 1 ? "hidden" : "visible";
      btnNext.textContent = page === 1 ? "Trang tiếp ▶" : "Tiếp tục ▶";
    };

    const onPrev = () => {
      if (page > 1) {
        page--;
        renderPage();
      }
    };
    const onNext = () => {
      if (page < 2) {
        page++;
        renderPage();
      } else {
        btnPrev.removeEventListener("click", onPrev);
        btnNext.removeEventListener("click", onNext);
        this.hide("screen-card");
        onDone();
      }
    };

    btnPrev.addEventListener("click", onPrev);
    btnNext.addEventListener("click", onNext);
    renderPage();
  },

  _escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  },

  // ------------------------------------------------------------
  // CÂU HỎI THAM DỰ LỄ TỐT NGHIỆP
  // ------------------------------------------------------------
  showAskAttend(onChoice) {
    document.getElementById("ask-attend-text").textContent =
      "Bạn có muốn tham dự lễ tốt nghiệp cùng Ponie hong?";
    this.show("screen-ask-attend");

    const btnYes = document.getElementById("btn-attend-yes");
    const btnNo = document.getElementById("btn-attend-no");

    const cleanup = () => {
      btnYes.removeEventListener("click", handleYes);
      btnNo.removeEventListener("click", handleNo);
    };
    const handleYes = () => {
      cleanup();
      this.hide("screen-ask-attend");
      onChoice("yes");
    };
    const handleNo = () => {
      cleanup();
      this.hide("screen-ask-attend");
      onChoice("no");
    };

    btnYes.addEventListener("click", handleYes);
    btnNo.addEventListener("click", handleNo);
  },

  // ------------------------------------------------------------
  // MÀN KẾT THÚC / CREDIT
  // ------------------------------------------------------------
  showEnding(answer) {
    const textEl = document.getElementById("ending-response-text");
    if (answer === "yes") {
      textEl.innerHTML = `Yayyyyy!!<br/>Ponie sẽ rất vui khi gặp bạn 🥹`;
    } else {
      textEl.innerHTML = `Không sao nè 🫶<br/>Cảm ơn bạn đã dành thời gian chơi cùng Ponie.`;
    }
    this.show("screen-ending");
  },

  // ------------------------------------------------------------
  // ĐIỀU KHIỂN CHẠM (MOBILE)
  // ------------------------------------------------------------
  // ------------------------------------------------------------
  // ĐIỀU KHIỂN CHẠM (MOBILE - MINECRAFT STYLE)
  // ------------------------------------------------------------
  // ------------------------------------------------------------
  // ĐIỀU KHIỂN CHẠM (MOBILE - MINECRAFT STYLE)
  // ------------------------------------------------------------
  setupTouchControls(inputState) {
    // Hiện khung chứa nút
    this.show("touch-controls");

    const bindHold = (id, onDown, onUp) => {
      const el = document.getElementById(id);
      if (!el) return;

      const startHandler = (e) => { 
        e.preventDefault(); 
        onDown(); 
      };
      const endHandler = (e) => { 
        e.preventDefault(); 
        onUp(); 
      };

      // Sự kiện cho Mobile (Cảm ứng)
      el.addEventListener("touchstart", startHandler, { passive: false });
      el.addEventListener("touchend", endHandler, { passive: false });
      el.addEventListener("touchcancel", endHandler, { passive: false });

      // Sự kiện cho PC (Bấm chuột để test dễ dàng trên máy tính)
      el.addEventListener("mousedown", startHandler);
      el.addEventListener("mouseup", endHandler);
      el.addEventListener("mouseleave", endHandler);
    };

    // Gắn sự kiện các nút
    bindHold("btn-left", () => (inputState.left = true), () => (inputState.left = false));
    bindHold("btn-right", () => (inputState.right = true), () => (inputState.right = false));
    bindHold("btn-jump", () => (inputState.jumpPressed = true), () => (inputState.jumpPressed = false));
    bindHold("btn-up", () => (inputState.jumpPressed = true), () => (inputState.jumpPressed = false));
  },
};
