const { appendFile, mkdir } = require("node:fs/promises");
const { homedir } = require("node:os");
const path = require("node:path");

// Keep receipts outside the site and separate from application logs.
const directory = path.join(homedir(), ".gorcomfort", "consents");

async function recordConsent(lead, localMode) {
  const receipt = { leadId: lead.id, form: lead.type, ...lead.consent };
  const filename = localMode ? "development.jsonl" : "receipts.jsonl";
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await appendFile(path.join(directory, filename), JSON.stringify(receipt) + "\n", {
      mode: 0o600,
    });
  } catch (error) {
    console.error("Consent recording failed", error.code);
    throw new Error("Не удалось зарегистрировать согласие. Попробуйте отправить заявку позже.");
  }
}

module.exports = { recordConsent };
