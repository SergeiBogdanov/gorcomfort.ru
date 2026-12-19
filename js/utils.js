function createBrowserStorage(name) {
  const memory = new Map();
  let useMemory = false;

  function write(key, value) {
    memory.set(key, value);
    if (useMemory) return;

    try {
      if (value === null) window[name].removeItem(key);
      else window[name].setItem(key, value);
    } catch {
      useMemory = true;
    }
  }

  return {
    getItem(key) {
      if (!useMemory) {
        try {
          memory.set(key, window[name].getItem(key));
        } catch {
          useMemory = true;
        }
      }
      return memory.get(key) ?? null;
    },
    setItem: write,
    removeItem: (key) => write(key, null),
  };
}

const localStore = createBrowserStorage("localStorage");
const sessionStore = createBrowserStorage("sessionStorage");

function sanitizePersonName(value) {
  return value.replace(/[^\p{Script=Latin}\p{Script=Cyrillic}\s-]/gu, "");
}

function formatRussianPhone(value) {
  let digits = value.replace(/\D/g, "");

  if (!digits) {
    return "";
  }

  if (digits.startsWith("8")) {
    digits = "7" + digits.slice(1);
  }

  if (!digits.startsWith("7")) {
    digits = "7" + digits;
  }

  digits = digits.slice(0, 11);

  let result = "+7";

  if (digits.length > 1) {
    result += " (" + digits.slice(1, 4);
  }

  if (digits.length >= 5) {
    result += ") " + digits.slice(4, 7);
  }

  if (digits.length >= 8) {
    result += "-" + digits.slice(7, 9);
  }

  if (digits.length >= 10) {
    result += "-" + digits.slice(9, 11);
  }

  return result;
}

function isValidPersonName(value) {
  return (
    /^[\p{Script=Latin}\p{Script=Cyrillic}\s-]+$/u.test(value) &&
    /[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(value)
  );
}

function syncBodyScrollLock() {
  const overlay = document.querySelector(".modal:not([hidden]), #mobileMenu.is-open");
  document.body.classList.toggle("is-modal-open", Boolean(overlay));
}

function createLeadSignal() {
  const timeout = 20_000;
  if (typeof AbortSignal.timeout === "function") return AbortSignal.timeout(timeout);

  const controller = new AbortController();
  window.setTimeout(() => controller.abort(), timeout);
  return controller.signal;
}

function leadConnectionMessage(signal, checkingPrices = false) {
  const reason = navigator.onLine === false
    ? "Нет подключения к интернету."
    : signal.aborted
      ? "Сервер не ответил за 20 секунд."
      : "Соединение прервалось.";
  const status = checkingPrices
    ? "Не удалось проверить цены. Заявка не отправлена."
    : "Не удалось подтвердить отправку заявки.";
  return `${reason} ${status} Проверьте соединение и попробуйте ещё раз.`;
}

function readLeadConsent(input) {
  return { accepted: input.checked, version: input.value };
}

async function submitLead(payload, signal = createLeadSignal()) {
  let response;
  let result;

  try {
    response = await fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal,
    });
    result = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("Не удалось подтвердить отправку заявки. Попробуйте ещё раз.");
    }
    throw new Error(leadConnectionMessage(signal));
  }

  if (!response.ok || !result?.ok) {
    throw new Error(
      result?.error || "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0437\u0430\u044F\u0432\u043A\u0443. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0435 \u0440\u0430\u0437."
    );
  }

  return result;
}

function ensureFormFeedback(form, centered, beforeSelector) {
  if (!(form instanceof HTMLFormElement)) {
    return null;
  }

  let feedback = form.querySelector(".form-feedback");
  const beforeElement =
    typeof beforeSelector === "string" ? form.querySelector(beforeSelector) : null;

  if (!(feedback instanceof HTMLElement)) {
    feedback = document.createElement("p");
    feedback.className = centered ? "form-feedback form-feedback--center" : "form-feedback";
    feedback.hidden = true;
    feedback.setAttribute("aria-live", "polite");

    if (beforeElement instanceof HTMLElement) {
      form.insertBefore(feedback, beforeElement);
    } else {
      form.appendChild(feedback);
    }
  }

  return feedback;
}

function setFormFeedback(element, message, state) {
  if (!(element instanceof HTMLElement)) {
    return;
  }

  element.textContent = message || "";
  element.hidden = !message;

  if (message && state) {
    element.dataset.state = state;
  } else {
    delete element.dataset.state;
  }
}

function setButtonLoadingState(button, isLoading, idleLabel, loadingLabel) {
  if (!(button instanceof HTMLButtonElement)) {
    return;
  }

  button.disabled = isLoading;
  button.textContent = isLoading ? loadingLabel : idleLabel;
}


