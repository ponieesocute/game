/* ============================================================
   CONFIG.JS
   File DUY NHẤT bạn cần sửa để gắn Google Sheets + chỉnh thông
   tin sự kiện. Không cần đụng vào các file .js khác.
   ============================================================ */

const GAME_CONFIG = {
  // -----------------------------------------------------------
  // 1) GOOGLE SHEETS
  // Dán URL Web App bạn lấy được sau khi Deploy Google Apps Script
  // vào đây (xem hướng dẫn trong file HUONG_DAN_GOOGLE_SHEETS.md).
  // Để trống "" nếu chưa muốn kết nối - dữ liệu vẫn được lưu tạm
  // vào localStorage của trình duyệt.
  // -----------------------------------------------------------
 GOOGLE_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbxo1svk29op-4w4LwULSb1QH7N1KtwZgbCdd0-Het2sFYfqaVWr2hhJ2GlNtC-xKO5r/exec",

  // -----------------------------------------------------------
  // 2) THÔNG TIN LỄ TỐT NGHIỆP (hiện ở trang 2 của thiệp mời)
  // -----------------------------------------------------------
  EVENT_TIME: "15:00 chiều - Thứ Bảy",
  EVENT_DATE: "08 / 08 / 2026",
  EVENT_PLACE: "Hội trường Trịnh Công Sơn - Trường Đại học Văn Lang",
};
