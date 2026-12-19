const { validateLeadPayload, finalizeLead } = require("./lead-validator");
const { deliverLead } = require("./notifications");
const { recordConsent } = require("./consent-log");
const { DEDUPE_WINDOW_MS, deliverOnce } = require("./lead-deduplication");

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(payload));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let rawBody = "";

    request.on("data", (chunk) => {
      rawBody += chunk;

      if (rawBody.length > 1_000_000) {
        reject(new Error("Payload too large"));
        request.destroy();
      }
    });

    request.on("end", () => {
      if (!rawBody) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(rawBody));
      } catch (error) {
        reject(new Error("Invalid JSON"));
      }
    });

    request.on("error", reject);
  });
}

async function handleLeadRequest(request, response, localMode) {
  try {
    const payload = await readJsonBody(request);
    const validLeadPayload = validateLeadPayload(payload);
    const { lead, delivery, duplicate } = await deliverOnce(validLeadPayload, async () => {
      const lead = finalizeLead(validLeadPayload);
      await recordConsent(lead, localMode);
      const delivery = await deliverLead(lead, localMode);

      if (!delivery.accepted) {
        throw new Error("Не удалось отправить заявку. Попробуйте еще раз.");
      }

      return { lead, delivery };
    });

    sendJson(response, 200, {
      ok: true,
      lead,
      duplicate,
      delivery: {
        ...delivery,
        duplicate,
        dedupeWindowMs: DEDUPE_WINDOW_MS,
      },
    });
  } catch (error) {
    const statusCode =
      error.message === "Invalid JSON" || error.message === "Payload too large"
        ? 400
        : error.name === "LeadValidationError"
          ? 422
          : 500;

    sendJson(response, statusCode, {
      ok: false,
      error: error.message || "Unexpected server error",
    });
  }
}

module.exports = {
  handleLeadRequest,
};
