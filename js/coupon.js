function initCouponModal() {
  const modal = document.querySelector("[data-coupon-modal]");
  if (!(modal instanceof HTMLElement)) return;

  const dialog = modal.querySelector(".coupon-modal__dialog");
  const form = modal.querySelector(".coupon-form");
  const successBlock = modal.querySelector("[data-coupon-success]");
  const successCloseButton = modal.querySelector("[data-coupon-success-close]");
  const nameInput = modal.querySelector('input[name="couponName"]');
  const phoneInput = modal.querySelector('input[name="couponPhone"]');
  const submitButton = form?.querySelector(".coupon-form__submit");
  const agreeInput = form?.querySelector('input[name="agree"]');
  const feedback = ensureFormFeedback(form, true);

  if (
    !(dialog instanceof HTMLElement) ||
    !(form instanceof HTMLFormElement) ||
    !(agreeInput instanceof HTMLInputElement) ||
    !(nameInput instanceof HTMLInputElement) ||
    !(phoneInput instanceof HTMLInputElement)
  ) {
    return;
  }

  const SESSION_START_KEY = "gorcomfortCouponSessionStart";
  const SESSION_SHOWN_KEY = "gorcomfortCouponShown";
  const SHOW_DELAY_MS = 60000;

  function setSuccessState(isSuccess) {
    modal.classList.toggle("is-success", isSuccess);

    if (successBlock instanceof HTMLElement) {
      successBlock.hidden = !isSuccess;
    }

    form.hidden = isSuccess;
  }

  function resetUiState() {
    setSuccessState(false);
    nameInput.setCustomValidity("");
    phoneInput.setCustomValidity("");
    setFormFeedback(feedback, "", "");
    setButtonLoadingState(
      submitButton,
      false,
      "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u043A\u0443\u043F\u043E\u043D",
      "\u0411\u0440\u043E\u043D\u0438\u0440\u0443\u0435\u043C..."
    );
  }

  const coupon = createModal(modal, {
    closeSelector: "[data-coupon-close], [data-coupon-success-close]",
    initialFocus: () => nameInput,
    onClose: () => {
      if (!submitButton?.disabled) resetUiState();
    },
  });

  function scheduleModal() {
    if (sessionStore.getItem(SESSION_SHOWN_KEY) === "true") {
      return;
    }

    const now = Date.now();
    const startedAt = Number(sessionStore.getItem(SESSION_START_KEY)) || now;

    if (!sessionStore.getItem(SESSION_START_KEY)) {
      sessionStore.setItem(SESSION_START_KEY, String(now));
    }

    const remaining = Math.max(0, SHOW_DELAY_MS - (now - startedAt));

    window.setTimeout(() => {
      if (sessionStore.getItem(SESSION_SHOWN_KEY) === "true") {
        return;
      }

      if (document.hidden || document.body.classList.contains("is-modal-open")) {
        window.setTimeout(scheduleModal, 5000);
        return;
      }

      if (!submitButton?.disabled) resetUiState();
      coupon.open();
      sessionStore.setItem(SESSION_SHOWN_KEY, "true");
    }, remaining);
  }

  nameInput.addEventListener("input", () => {
    nameInput.value = sanitizePersonName(nameInput.value);
  });

  phoneInput.addEventListener("input", () => {
    phoneInput.value = formatRussianPhone(phoneInput.value);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitButton?.disabled) return;

    const nameValue = nameInput.value.trim();
    const phoneDigits = phoneInput.value.replace(/\D/g, "");

    resetUiState();

    if (!isValidPersonName(nameValue)) {
      nameInput.setCustomValidity(
        "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u043C\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0431\u0443\u043A\u0432\u0430\u043C\u0438, \u0431\u0435\u0437 \u0446\u0438\u0444\u0440."
      );
      nameInput.reportValidity();
      nameInput.focus();
      return;
    }

    if (phoneDigits.length !== 11) {
      phoneInput.setCustomValidity(
        "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u043D\u043E\u043C\u0435\u0440 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430."
      );
      phoneInput.reportValidity();
      phoneInput.focus();
      return;
    }

    if (!agreeInput.checked) {
      agreeInput.focus();
      agreeInput.reportValidity();
      return;
    }

    try {
      setButtonLoadingState(
        submitButton,
        true,
        "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u043A\u0443\u043F\u043E\u043D",
        "\u0411\u0440\u043E\u043D\u0438\u0440\u0443\u0435\u043C..."
      );
      setFormFeedback(
        feedback,
        "\u0411\u0440\u043E\u043D\u0438\u0440\u0443\u0435\u043C \u0441\u043A\u0438\u0434\u043A\u0443...",
        "pending"
      );

      await submitLead({
        type: "coupon",
        consent: readLeadConsent(agreeInput),
        name: nameValue,
        phone: phoneInput.value,
        service: "\u0421\u043A\u0438\u0434\u043A\u0430 1000 \u0440\u0443\u0431\u043B\u0435\u0439 \u043D\u0430 \u043C\u043E\u043D\u0442\u0430\u0436",
        message: "",
        page: window.location.pathname,
        source: "coupon-modal",
      });

      form.reset();
      resetUiState();
      setSuccessState(true);
      if (coupon.isActive()) successCloseButton?.focus();
    } catch (error) {
      setButtonLoadingState(
        submitButton,
        false,
        "\u041F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u043A\u0443\u043F\u043E\u043D",
        "\u0411\u0440\u043E\u043D\u0438\u0440\u0443\u0435\u043C..."
      );
      setFormFeedback(
        feedback,
        error instanceof Error
          ? error.message
          : "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0431\u0440\u043E\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u043A\u0438\u0434\u043A\u0443. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0435 \u0440\u0430\u0437.",
        "error"
      );
    }
  });

  scheduleModal();
}



document.addEventListener("DOMContentLoaded", initCouponModal);
