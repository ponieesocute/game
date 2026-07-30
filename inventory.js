/* ============================================================
   INVENTORY.JS  (v2)
   Chịu trách nhiệm DUY NHẤT cho: dữ liệu ba lô (inventory),
   render lưới ô ba lô bằng ảnh pixel thật, cập nhật bộ đếm x/10,
   và lưu dữ liệu phản hồi (Google Sheets qua Apps Script +
   localStorage làm bản sao lưu tại chỗ).
   ============================================================ */

// Danh sách đúng 10 vật phẩm bắt buộc phải có trong game.
const ITEM_LIST = [
  { id: 0, name: "Mũ cử nhân", collected: false },
  { id: 1, name: "Bằng đại học", collected: false },
  { id: 2, name: "Kính", collected: false },
  { id: 3, name: "Cây bút", collected: false },
  { id: 4, name: "Laptop", collected: false },
  { id: 5, name: "Quyển sách", collected: false },
  { id: 6, name: "Portfolio", collected: false },
  { id: 7, name: "Máy ảnh", collected: false },
  { id: 8, name: "Ly matcha", collected: false },
  { id: 9, name: "Hoa tốt nghiệp", collected: false },
];

const Inventory = {

  reset() {
    ITEM_LIST.forEach((item) => (item.collected = false));
    this.updateCounterUI();
    this.renderGrid();
  },

  collectItem(itemId) {
    const item = ITEM_LIST.find((i) => i.id === itemId);
    if (!item || item.collected) return null;
    item.collected = true;
    this.updateCounterUI();
    this.renderGrid();
    return item;
  },

  countCollected() {
    return ITEM_LIST.filter((i) => i.collected).length;
  },

  isComplete() {
    return this.countCollected() === ITEM_LIST.length;
  },

  updateCounterUI() {
    const counterEl = document.getElementById("item-counter");
    if (counterEl) {
      counterEl.textContent = `${this.countCollected()}/${ITEM_LIST.length}`;
    }
  },

  /** Vẽ lại 10 ô trong lưới ba lô bằng ảnh pixel thật (ô chưa nhặt sẽ mờ/xám). */
  renderGrid() {
    const grid = document.getElementById("inventory-grid");
    if (!grid) return;
    grid.innerHTML = "";
    ITEM_LIST.forEach((item) => {
      const slot = document.createElement("div");
      slot.className = "inventory-slot" + (item.collected ? " filled" : "");
      slot.title = item.name;
      const imgKey = ITEM_IMAGE_KEYS[item.id];
      const src = ASSET_MANIFEST[imgKey];
      slot.innerHTML = `<img src="${src}" alt="${item.name}" draggable="false" />`;
      grid.appendChild(slot);
    });
  },

  open() {
    document.getElementById("screen-inventory").classList.remove("hidden");
  },

  close() {
    document.getElementById("screen-inventory").classList.add("hidden");
  },
};

/**
 * saveResponse(name, answer)
 * Lưu phản hồi của khách mời (tên + có tham dự hay không):
 *  1) Gửi lên Google Sheets qua Google Apps Script (nếu đã cấu hình
 *     GAME_CONFIG.GOOGLE_SCRIPT_URL trong config.js).
 *  2) Luôn lưu thêm một bản vào localStorage để không mất dữ liệu
 *     phòng khi chưa cấu hình / mất mạng.
 *
 * @param {string} name   - Tên người chơi (playerName)
 * @param {string} answer - "yes" hoặc "no"
 */
function saveResponse(name, answer) {
  const payload = {
    name: name,
    answer: answer,
    timestamp: new Date().toISOString(),
  };

  // ---- 1) Google Sheets (Apps Script Web App) ----
  const scriptUrl = (typeof GAME_CONFIG !== "undefined" && GAME_CONFIG.GOOGLE_SCRIPT_URL) || "";
  if (scriptUrl) {
    fetch(scriptUrl, {
      method: "POST",
      mode: "no-cors", // Apps Script Web App không trả CORS header nên dùng no-cors
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    })
      .then(() => console.log("[saveResponse] Đã gửi lên Google Sheets:", payload))
      .catch((err) => console.warn("[saveResponse] Gửi Google Sheets thất bại:", err));
  } else {
    console.log("[saveResponse] Chưa cấu hình GOOGLE_SCRIPT_URL trong config.js, bỏ qua bước gửi Sheets.");
  }

  // ---- 2) Bản sao lưu localStorage ----
  try {
    const history = JSON.parse(localStorage.getItem("graduation_responses") || "[]");
    history.push(payload);
    localStorage.setItem("graduation_responses", JSON.stringify(history));
    console.log("[saveResponse] Đã ghi nhận phản hồi (localStorage):", payload);
  } catch (e) {
    console.warn("[saveResponse] Không thể lưu vào localStorage:", e);
  }
}
