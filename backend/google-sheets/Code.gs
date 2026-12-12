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
  "تاريخ الاستلام",
  "الاسم",
  "الشركة",
  "الهاتف",
  "البريد الإلكتروني",
  "الخدمة",
  "موقع المشروع",
  "تفاصيل الطلب",
  "اللغة",
  "حالة الطلب",
  "الصور"
];
const DMC_SYNC_KEY_COLUMN = 12;
const DMC_SYNC_KEY_HEADER = "_sync_key";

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

    if (body.action === "syncBatch") {
      if (!Array.isArray(body.enquiries) || body.enquiries.length > 40) {
        return jsonResponse({ ok: false, error: "Invalid enquiry batch." });
      }
      const lock = LockService.getScriptLock();
      lock.waitLock(15000);
      try {
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        const sheet = spreadsheet.getSheetByName(DMC_SHEET_NAME) || spreadsheet.insertSheet(DMC_SHEET_NAME);
        prepareSheet(sheet);
        return jsonResponse({ ok: true, ...upsertEnquiryBatch(sheet, body.enquiries) });
      } finally {
        lock.releaseLock();
      }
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
        const existing = sheet.getRange(2, DMC_SYNC_KEY_COLUMN, lastRow - 1, 1)
          .createTextFinder(enquiryId)
          .matchEntireCell(true)
          .matchCase(true)
          .findNext();
        if (existing) {
          return jsonResponse({ ok: true, duplicate: true, rowNumber: existing.getRow() });
        }
      }

      const languageNames = { ar: "العربية", fr: "Français" };
      const createdAt = body.createdAt ? new Date(body.createdAt) : new Date();
      const receivedAt = isNaN(createdAt.getTime()) ? new Date() : createdAt;
      const safeText = value => {
        const text = value == null ? "" : String(value).trim();
        return /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
      };
      const attachments = normalizeAttachmentUrls(body.attachments);

      const row = [
        receivedAt,
        safeText(body.name),
        safeText(body.company),
        safeText(body.phone),
        safeText(body.email),
        normalizeServiceName(body.service),
        safeText(body.location),
        safeText(body.details),
        languageNames[body.locale] || safeText(body.locale),
        normalizeEnquiryStatus(body.status),
        "",
        enquiryId
      ];

      // Put every newly received enquiry directly below the headers.
      sheet.insertRowBefore(2);
      const rowNumber = 2;
      sheet.getRange(rowNumber, 1, 1, DMC_SYNC_KEY_COLUMN).setValues([row]);
      sheet.getRange(rowNumber, 1, 1, DMC_HEADERS.length)
        .setFontFamily("Cairo")
        .setFontSize(12)
        .setVerticalAlignment("middle")
        .setWrap(true);
      sheet.getRange(rowNumber, 1).setNumberFormat("yyyy-mm-dd hh:mm");
      sheet.getRange(rowNumber, 4, 1, 2).setNumberFormat("@");

      if (attachments.length) {
        sheet.getRange(rowNumber, 11)
          .setRichTextValue(buildAttachmentRichText(attachments))
          .setWrap(false)
          .setVerticalAlignment("middle");
      }
      // Keep incoming records visually compact, regardless of long URLs or details.
      sheet.setRowHeight(rowNumber, 44);
      sortEnquiriesNewestFirst(sheet);

      return jsonResponse({ ok: true, duplicate: false, rowNumber: rowNumber });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error("DMC enquiry sync failed: " + (error && error.message || error));
    return jsonResponse({ ok: false, error: "The enquiry could not be appended." });
  }
}

/**
 * Run this once from the Apps Script editor to convert attachment URLs
 * already stored in the sheet into compact, individually clickable labels.
 */
function formatExistingAttachmentLinks() {
  const properties = PropertiesService.getScriptProperties();
  const spreadsheetId = properties.getProperty("DMC_SPREADSHEET_ID");
  if (!spreadsheetId) throw new Error("DMC_SPREADSHEET_ID is not configured.");

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheet = spreadsheet.getSheetByName(DMC_SHEET_NAME);
    if (!sheet) throw new Error('The "' + DMC_SHEET_NAME + '" tab was not found.');

    prepareSheet(sheet);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    sheet.getRange(1, 11).setValue("الصور");
    sheet.setColumnWidth(11, 280);

    const attachmentRange = sheet.getRange(2, 11, lastRow - 1, 1);
    const values = attachmentRange.getValues();
    let converted = 0;

    values.forEach((row, index) => {
      const rawValue = typeof row[0] === "string" ? row[0] : "";
      const urls = rawValue
        .split(/\s*[\r\n]+\s*/)
        .map(value => value.trim())
        .filter(value => /^https?:\/\/\S+$/i.test(value))
        .slice(0, 3);

      if (!urls.length) return;

      const cell = attachmentRange.getCell(index + 1, 1);
      cell.setRichTextValue(buildAttachmentRichText(urls))
        .setWrap(false)
        .setVerticalAlignment("middle");
      sheet.setRowHeight(index + 2, 44);
      converted += 1;
    });

    console.log("Formatted image links in " + converted + " existing enquiry row(s).");
  } finally {
    lock.releaseLock();
  }
}

function upsertEnquiryBatch(sheet, enquiries) {
  const languageNames = { ar: "العربية", fr: "Français" };
  const safeText = value => {
    const text = value == null ? "" : String(value).trim();
    return /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
  };
  const lastRow = sheet.getLastRow();
  const existingIds = lastRow >= 2
    ? sheet.getRange(2, DMC_SYNC_KEY_COLUMN, lastRow - 1, 1).getDisplayValues().flat()
    : [];
  const rowById = new Map();
  existingIds.forEach((id, index) => { if (id) rowById.set(id, index + 2); });

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;
  enquiries.forEach(item => {
    const enquiryId = typeof item?.enquiryId === "string" ? item.enquiryId.trim() : "";
    if (!/^[A-Za-z0-9]{20}$/.test(enquiryId)) {
      throw new Error("A batch contains an invalid enquiry ID.");
    }
    const createdAt = item.createdAt ? new Date(item.createdAt) : new Date();
    const receivedAt = isNaN(createdAt.getTime()) ? new Date() : createdAt;
    const attachments = normalizeAttachmentUrls(item.attachments);
    const row = [
      receivedAt,
      safeText(item.name),
      safeText(item.company),
      safeText(item.phone),
      safeText(item.email),
      normalizeServiceName(item.service),
      safeText(item.location),
      safeText(item.details),
      languageNames[item.locale] || safeText(item.locale),
      normalizeEnquiryStatus(item.status),
      "",
      enquiryId
    ];
    const existingRow = rowById.get(enquiryId);
    const rowNumber = existingRow || sheet.getLastRow() + 1;
    sheet.getRange(rowNumber, 1, 1, DMC_SYNC_KEY_COLUMN).setValues([row]);
    sheet.getRange(rowNumber, 1, 1, DMC_HEADERS.length)
      .setFontFamily("Cairo")
      .setFontSize(12)
      .setVerticalAlignment("middle")
      .setWrap(true);
    sheet.getRange(rowNumber, 1).setNumberFormat("yyyy-mm-dd hh:mm");
    sheet.getRange(rowNumber, 4, 1, 2).setNumberFormat("@");
    const attachmentCell = sheet.getRange(rowNumber, 11);
    if (attachments.length) {
      attachmentCell.setRichTextValue(buildAttachmentRichText(attachments)).setWrap(false);
    } else {
      attachmentCell.clearContent();
    }
    sheet.setRowHeight(rowNumber, 44);
    if (existingRow) {
      updated += 1;
    } else {
      inserted += 1;
      rowById.set(enquiryId, rowNumber);
    }
  });
  sortEnquiriesNewestFirst(sheet);
  return { processed: enquiries.length, inserted, updated, unchanged };
}

function sortEnquiriesNewestFirst(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 2) return;
  // Sort the visible enquiry fields and hidden deduplication key together.
  sheet.getRange(2, 1, lastRow - 1, DMC_SYNC_KEY_COLUMN)
    .sort({ column: 1, ascending: false });
}

function normalizeAttachmentUrls(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => typeof item === "string")
    .map(item => item.trim())
    .filter(item => /^https?:\/\/\S+$/i.test(item))
    .slice(0, 3);
}

function buildAttachmentRichText(urls) {
  let text = "";
  const links = [];

  urls.forEach((url, index) => {
    if (index > 0) text += "   •   ";
    const label = "الصورة " + (index + 1);
    const start = text.length;
    text += label;
    links.push({ start: start, end: text.length, url: url });
  });

  const builder = SpreadsheetApp.newRichTextValue().setText(text);
  const linkStyle = SpreadsheetApp.newTextStyle()
    .setForegroundColor("#1b3047")
    .setUnderline(true)
    .setFontSize(12)
    .build();

  links.forEach(link => {
    builder
      .setLinkUrl(link.start, link.end, link.url)
      .setTextStyle(link.start, link.end, linkStyle);
  });

  return builder.build();
}

function prepareSheet(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, DMC_SYNC_KEY_COLUMN)
      .setValues([DMC_HEADERS.concat([DMC_SYNC_KEY_HEADER])]);
  } else {
    migrateLegacySheetLayout(sheet);
  }

  const usedRows = Math.max(sheet.getLastRow(), 1);
  sheet.getRange(1, 1, 1, DMC_SYNC_KEY_COLUMN)
    .setValues([DMC_HEADERS.concat([DMC_SYNC_KEY_HEADER])]);
  sheet.setFrozenRows(1);
  sheet.setRightToLeft(true);
  sheet.setRowHeight(1, 46);

  if (!sheet.getFilter()) {
    sheet.getRange(1, 1, usedRows, DMC_HEADERS.length).createFilter();
  }

  sheet.getRange(1, 1, 1, DMC_HEADERS.length)
    .setBackground("#1b3047")
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setFontFamily("Cairo")
    .setFontSize(14)
    .setVerticalAlignment("middle")
    .setWrap(true)
    .setBorder(false, false, true, false, false, false, "#b68e61", SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  sheet.setColumnWidth(1, 155);
  sheet.setColumnWidth(2, 170);
  sheet.setColumnWidth(3, 170);
  sheet.setColumnWidth(4, 145);
  sheet.setColumnWidth(5, 220);
  sheet.setColumnWidth(6, 220);
  sheet.setColumnWidth(7, 200);
  sheet.setColumnWidth(8, 380);
  sheet.setColumnWidth(9, 95);
  sheet.setColumnWidth(10, 135);
  sheet.setColumnWidth(11, 280);
  sheet.setColumnWidth(DMC_SYNC_KEY_COLUMN, 30);
  sheet.getRange(1, 1, usedRows, DMC_HEADERS.length)
    .setFontFamily("Cairo")
    .setFontSize(12)
    .setVerticalAlignment("middle")
    .setWrap(true);
  sheet.getRange(1, 1, 1, DMC_HEADERS.length)
    .setFontFamily("Cairo")
    .setFontSize(14)
    .setFontWeight("bold")
    .setVerticalAlignment("middle");
  sheet.hideColumns(DMC_SYNC_KEY_COLUMN);
}

function migrateLegacySheetLayout(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 1) return;
  const currentHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), DMC_SYNC_KEY_COLUMN)).getDisplayValues()[0];
  if (currentHeaders[0] !== "معرّف الطلب") return;

  const oldValues = sheet.getRange(1, 1, lastRow, DMC_SYNC_KEY_COLUMN).getValues();
  const oldAttachmentRichText = lastRow >= 2
    ? sheet.getRange(2, 12, lastRow - 1, 1).getRichTextValues()
    : [];
  const migrated = [DMC_HEADERS.concat([DMC_SYNC_KEY_HEADER])];

  for (let index = 1; index < oldValues.length; index += 1) {
    const old = oldValues[index];
    migrated.push([
      old[1],
      old[2],
      old[3],
      old[4],
      old[5],
      normalizeServiceName(old[6]),
      old[7],
      old[8],
      old[9],
      normalizeEnquiryStatus(old[10]),
      old[11] || "",
      old[0] || ""
    ]);
  }

  const existingFilter = sheet.getFilter();
  if (existingFilter) existingFilter.remove();
  sheet.getRange(1, 1, lastRow, DMC_SYNC_KEY_COLUMN).clearContent();
  sheet.getRange(1, 1, migrated.length, DMC_SYNC_KEY_COLUMN).setValues(migrated);

  oldAttachmentRichText.forEach((row, index) => {
    const richText = row[0];
    if (richText && richText.getText()) {
      sheet.getRange(index + 2, 11).setRichTextValue(richText);
    }
  });
  sheet.getRange(1, 1, lastRow, DMC_HEADERS.length).createFilter();
}

function normalizeServiceName(value) {
  const service = String(value == null ? "" : value).trim();
  const labels = {
    cleaning: "خدمات التنظيف",
    construction: "البناء وأشغال التهيئة",
    maintenance: "الصيانة والخدمات التقنية",
    "real-estate": "الخدمات العقارية",
    "التنظيف / Nettoyage": "خدمات التنظيف",
    "البناء والتهيئة / Construction et aménagement": "البناء وأشغال التهيئة",
    "الصيانة التقنية / Maintenance technique": "الصيانة والخدمات التقنية",
    "الخدمات العقارية / Services immobiliers": "الخدمات العقارية",
    "خدمات التنظيف": "خدمات التنظيف",
    "البناء وأشغال التهيئة": "البناء وأشغال التهيئة",
    "الصيانة والخدمات التقنية": "الصيانة والخدمات التقنية",
    "الخدمات العقارية": "الخدمات العقارية"
  };
  return labels[service] || service;
}

function normalizeEnquiryStatus(value) {
  const status = String(value == null ? "" : value).trim();
  const labels = {
    new: "جديد",
    in_progress: "قيد المتابعة",
    quoted: "تم التسعير",
    won: "مكتمل",
    lost: "غير متابع",
    archived: "مؤرشف",
    "جديد": "جديد",
    "قيد المتابعة": "قيد المتابعة",
    "تم التسعير": "تم التسعير",
    "مكتمل": "مكتمل",
    "غير متابع": "غير متابع",
    "مؤرشف": "مؤرشف"
  };
  return labels[status] || status;
}
function jsonResponse(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
