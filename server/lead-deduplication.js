const DEDUPE_WINDOW_MS = 2 * 60 * 1000;

const leadCache = new Map();

function normalizeText(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function buildLeadFingerprint(lead) {
  return JSON.stringify({
    type: normalizeText(lead.type),
    name: normalizeText(lead.name).toLowerCase(),
    phone: normalizeText(lead.phone),
    service: normalizeText(lead.service).toLowerCase(),
    message: normalizeText(lead.message).toLowerCase(),
    page: normalizeText(lead.page).toLowerCase(),
    source: normalizeText(lead.source).toLowerCase(),
  });
}

function cleanupExpiredLeads(now) {
  leadCache.forEach((entry, key) => {
    if (entry.expiresAt <= now) {
      leadCache.delete(key);
    }
  });
}

async function deliverOnce(lead, send) {
  cleanupExpiredLeads(Date.now());

  const fingerprint = buildLeadFingerprint(lead);
  const existing = leadCache.get(fingerprint);

  if (existing) {
    const { lead: confirmedLead } = await existing.delivery;
    return {
      lead: confirmedLead,
      duplicate: true,
      delivery: { accepted: true, channels: [] },
    };
  }

  // Срок защиты от повторов отсчитываем только после успешной доставки.
  const entry = { delivery: send(), expiresAt: Infinity };
  leadCache.set(fingerprint, entry);

  try {
    const result = await entry.delivery;
    entry.expiresAt = Date.now() + DEDUPE_WINDOW_MS;
    return { ...result, duplicate: false };
  } catch (error) {
    leadCache.delete(fingerprint);
    throw error;
  }
}

module.exports = {
  DEDUPE_WINDOW_MS,
  deliverOnce,
};
