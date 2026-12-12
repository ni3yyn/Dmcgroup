/**
 * DMC Group — website enquiry sync
 *
 * Deploy this script as a Web App, executing as the spreadsheet owner.
 * Add these Script Properties under Project Settings:
 *   DMC_SPREADSHEET_ID = the ID from the Google Sheets URL
 *   DMC_SYNC_SECRET    = the same private value configured in cPanel
 *
 * The Node mail API sends only saved Firestore enquiry records. This script
 * validates the shared secret and deduplicates by Enquiry ID before appending.
 */

const DMC_SHEET_NAME = "الطلبات";
const DMC_HEADERS = [
  "معرّف الطلب",
  "تاريخ الاستلام",
  "الاسم",
  "الشركة",
  "الهاتف",
  "البريد الإلكتروني",
  "الخدمة",
  "موقع المشروع",
  "تفاصيل الطلب",
  "اللغة",
  "الحالة",
  "روابط المرفقات"
];

function doPost(event) {
  try {
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty("DMC_SYNC_SECRET");
    const spreadsheetId = properties.getProperty("DMC_SPREADSHEET_ID");

    if (!expectedSecret || !spreadsheetId) {
      return jsonResponse({ ok: false, error: "Script properties are not configured." });
    }

    const body = JSON.parse(event && event.postData && event.postData.contents || "{}");
    if (typeof body.secret !== "string" || body.secret !== expectedSecret) {
      return jsonResponse({ ok: false, error: "Unauthorized." });
    }

    const enquiryId = typeof body.enquiryId === "string" ? body.enquiryId.trim() : "";
    if (!/^[A-Za-z0-9]{20}$/.test(enquiryId)) {
      return jsonResponse({ ok: false, error: "Invalid enquiry ID." });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      const sheet = spreadsheet.getSheetByName(DMC_SHEET_NAME) || spreadsheet.insertSheet(DMC_SHEET_NAME);
      prepareSheet(sheet);

      const lastRow = sheet.getLastRow();
      if (lastRow >= 2) {
        const existing = sheet.getRange(2, 1, lastRow - 1, 1)
          .createTextFinder(enquiryId)
          .matchEntireCell(true)
          .matchCase(true)
          .findNext();
        if (existing) {
          return jsonResponse({ ok: true, duplicate: true, rowNumber: existing.getRow() });
        }
      }

      const serviceNames = {
        cleaning: "التنظيف / Nettoyage",
        construction: "البناء والتهيئة / Construction et aménagement",
        maintenance: "الصيانة التقنية / Maintenance technique",
        "real-estate": "الخدمات العقارية / Services immobiliers"
      };
      const languageNames = { ar: "العربية", fr: "Français" };
      const createdAt = body.createdAt ? new Date(body.createdAt) : new Date();
      const receivedAt = isNaN(createdAt.getTime()) ? new Date() : createdAt;
      const safeText = value => {
        const text = value == null ? "" : String(value).trim();
        return /^[\\s]*[=+\\-@]/.test(text) ? "'" + text : text;
      };
      const attachments = Array.isArray(body.attachments)
        ? body.attachments.filter(value => typeof value === "string").slice(0, 3).join("\\n")
        : "";

      const row = [
        enquiryId,
        receivedAt,
        safeText(body.name),
        safeText(body.company),
        safeText(body.phone),
        safeText(body.email),
        serviceNames[body.service] || safeText(body.service),
        safeText(body.location),
        safeText(body.details),
        languageNames[body.locale] || safeText(body.locale),
        safeText(body.status || "new"),
        safeText(attachments)
      ];

      sheet.appendRow(row);
      const rowNumber = sheet.getLastRow();
      sheet.getRange(rowNumber, 1, 1, DMC_HEADERS.length)
        .setVerticalAlignment("top")
        .setWrap(true);
      sheet.getRange(rowNumber, 2).setNumberFormat("yyyy-mm-dd hh:mm");
      sheet.getRange(rowNumber, 1).setNumberFormat("@");
      sheet.getRange(rowNumber, 5, 1, 2).setNumberFormat("@");
      return jsonResponse({ ok: true, duplicate: false, rowNumber: rowNumber });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error("DMC enquiry sync failed: " + (error && error.message || error));
    return jsonResponse({ ok: false, error: "The enquiry could not be appended." });
  }
}

function prepareSheet(sheet) {
  if (sheet.getLastRow() > 0) return;

  sheet.getRange(1, 1, 1, DMC_HEADERS.length).setValues([DMC_HEADERS]);
  sheet.setFrozenRows(1);
  sheet.setRightToLeft(true);
  sheet.setRowHeight(1, 42);
  sheet.getRange(1, 1, 1, DMC_HEADERS.length)
    .setBackground("#1b3047")
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setFontSize(11)
    .setVerticalAlignment("middle")
    .setWrap(true)
    .setBorder(false, false, true, false, false, false, "#b68e61", SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  sheet.setColumnWidth(1, 190);
  sheet.setColumnWidth(2, 155);
  sheet.setColumnWidth(3, 170);
  sheet.setColumnWidth(4, 170);
  sheet.setColumnWidth(5, 145);
  sheet.setColumnWidth(6, 220);
  sheet.setColumnWidth(7, 220);
  sheet.setColumnWidth(8, 200);
  sheet.setColumnWidth(9, 380);
  sheet.setColumnWidth(10, 95);
  sheet.setColumnWidth(11, 110);
  sheet.setColumnWidth(12, 280);
  sheet.getRange(1, 1, sheet.getMaxRows(), DMC_HEADERS.length).setVerticalAlignment("top");
  sheet.getRange(1, 1, sheet.getMaxRows(), DMC_HEADERS.length).setWrap(true);
  sheet.getRange(1, 1, 1, DMC_HEADERS.length).createFilter();
}

function jsonResponse(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
