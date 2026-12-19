const { google } = require("googleapis");
const { getPhoneLinks } = require("./phone");

function getSheetsConfig() {
  return {
    spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "",
    sheetName: process.env.GOOGLE_SHEETS_SHEET_NAME || "Leads",
    clientEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "",
    privateKey: (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || "").replace(
      /\\n/g,
      "\n"
    ),
    siteUrl: process.env.SITE_URL || "gorcomfort.ru",
  };
}

function normalizeSiteUrl(siteUrl) {
  if (!siteUrl) {
    return "https://gorcomfort.ru";
  }

  return /^https?:\/\//i.test(siteUrl) ? siteUrl : `https://${siteUrl}`;
}

function formatLeadPagePath(page) {
  if (!page || page === "/" || page === "/index.html") {
    return "";
  }

  return page;
}

function buildLeadPageLabel(page, siteUrl) {
  const normalizedSiteUrl = normalizeSiteUrl(siteUrl).replace(/\/+$/, "");
  const pagePath = formatLeadPagePath(page);

  return pagePath ? `${normalizedSiteUrl}${pagePath}` : normalizedSiteUrl;
}

const moscowTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow",
    hourCycle: "h23",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
});

function toSheetDateTime(value) {
  const parts = Object.fromEntries(
    moscowTime.formatToParts(new Date(value)).map(({ type, value }) => [type, value])
  );
  // Sheets хранит местное время как число дней с 30 декабря 1899 года.
  const localTime = Date.UTC(
    parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second
  );
  return (localTime - Date.UTC(1899, 11, 30)) / 86_400_000;
}

function escapeFormulaValue(value) {
  return String(value || "").replace(/"/g, '""');
}

function buildHyperlinkFormula(url, label) {
  return `=HYPERLINK("${escapeFormulaValue(url)}";"${escapeFormulaValue(
    label
  )}")`;
}

function getLeadTypeLabel(type) {
  if (type === "coupon") return "Купон / скидка";
  if (type === "cart") return "Корзина";
  return "Обычная заявка";
}

function buildLeadRow(lead, siteUrl) {
  const { number, callUrl } = getPhoneLinks(lead.phone, buildLeadPageLabel("/", siteUrl));
  const pageLabel = buildLeadPageLabel(lead.page, siteUrl);
  const text = (value) => ({ userEnteredValue: { stringValue: String(value ?? "") } });

  return [
    text(lead.id),
    { userEnteredValue: { numberValue: toSheetDateTime(lead.createdAt) } },
    text(getLeadTypeLabel(lead.type)),
    text(lead.name),
    { userEnteredValue: { formulaValue: buildHyperlinkFormula(callUrl, number) } },
    text(lead.service),
    text(lead.message),
    {
      userEnteredValue: {
        formulaValue: buildHyperlinkFormula(
          pageLabel,
          pageLabel.replace(/^https?:\/\//i, "")
        ),
      },
    },
    text(lead.source),
  ];
}

function createSheetsClient(config) {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: config.clientEmail,
      private_key: config.privateKey,
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return google.sheets({ version: "v4", auth });
}

async function resolveSheetId(sheets, config) {
  const spreadsheet = await sheets.spreadsheets.get({
    spreadsheetId: config.spreadsheetId,
    fields: "sheets(properties(sheetId,title))",
  });

  const sheet = spreadsheet.data.sheets?.find(
    (item) => item.properties?.title === config.sheetName
  );

  if (!sheet?.properties?.sheetId && sheet?.properties?.sheetId !== 0) {
    throw new Error(
      `Google Sheets tab "${config.sheetName}" was not found in the spreadsheet`
    );
  }

  return sheet.properties.sheetId;
}

async function insertLeadAtTop(sheets, config, rowValues) {
  const sheetId = await resolveSheetId(sheets, config);
  const backgroundColorStyle = { rgbColor: { red: 1, green: 0.95, blue: 0.6 } };
  const values = rowValues.map((cell) => ({
    ...cell,
    userEnteredFormat: { backgroundColorStyle },
  }));
  // Column A holds the checkbox, followed by the lead fields in B:J.

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: config.spreadsheetId,
    requestBody: {
      requests: [
        {
          insertDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex: 1,
              endIndex: 2,
            },
            inheritFromBefore: false,
          },
        },
        {
          updateCells: {
            start: { sheetId, rowIndex: 1, columnIndex: 1 },
            rows: [{ values }],
            fields: "userEnteredValue,userEnteredFormat.backgroundColorStyle",
          },
        },
        {
          updateCells: {
            start: { sheetId, rowIndex: 1, columnIndex: 0 },
            rows: [{
              values: [{
                userEnteredValue: { boolValue: false },
                userEnteredFormat: { backgroundColorStyle },
                dataValidation: {
                  condition: { type: "BOOLEAN" },
                  strict: true,
                  showCustomUi: true,
                },
              }],
            }],
            fields: "userEnteredValue,userEnteredFormat.backgroundColorStyle,dataValidation",
          },
        },
        {
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: 1,
              endRowIndex: 2,
              startColumnIndex: 2,
              endColumnIndex: 3,
            },
            cell: {
              userEnteredFormat: {
                numberFormat: { type: "DATE_TIME", pattern: "dd.mm.yyyy hh:mm:ss" },
              },
            },
            fields: "userEnteredFormat.numberFormat",
          },
        },
      ],
    },
  });

}

async function sendGoogleSheetsNotification(lead) {
  const config = getSheetsConfig();
  const isConfigured = Boolean(
    config.spreadsheetId &&
      config.sheetName &&
      config.clientEmail &&
      config.privateKey
  );

  if (!isConfigured) {
    return {
      channel: "google_sheets",
      enabled: false,
      status: "skipped",
      reason: "Google Sheets provider is not configured yet",
    };
  }

  const sheets = createSheetsClient(config);
  await insertLeadAtTop(
    sheets,
    config,
    buildLeadRow(lead, config.siteUrl)
  );

  return {
    channel: "google_sheets",
    enabled: true,
    status: "sent",
    spreadsheetId: config.spreadsheetId,
    updatedRange: `${config.sheetName}!A2:I2`,
    updatedRows: 1,
  };
}

module.exports = {
  sendGoogleSheetsNotification,
};
