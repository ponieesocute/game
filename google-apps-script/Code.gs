/**
 * Code.gs
 * Dán toàn bộ nội dung file này vào Google Apps Script (Extensions > Apps Script)
 * của Google Sheet bạn muốn dùng để lưu danh sách khách mời phản hồi.
 * Xem hướng dẫn chi tiết trong file HUONG_DAN_GOOGLE_SHEETS.md.
 */

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

  // Tạo dòng tiêu đề nếu sheet đang trống
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Thời gian nhận", "Tên", "Trả lời", "Timestamp (ISO)"]);
  }

  var data = {};
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    data = {};
  }

  var name = data.name || "";
  var answer = data.answer === "yes" ? "Có tham dự" : (data.answer === "no" ? "Không tham dự" : data.answer || "");
  var timestamp = data.timestamp || "";

  sheet.appendRow([new Date(), name, answer, timestamp]);

  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Hàm test nhanh trong trình soạn thảo Apps Script (chạy thử bằng nút Run)
function testDoPost() {
  var fakeEvent = {
    postData: {
      contents: JSON.stringify({
        name: "Người test",
        answer: "yes",
        timestamp: new Date().toISOString(),
      }),
    },
  };
  doPost(fakeEvent);
}
