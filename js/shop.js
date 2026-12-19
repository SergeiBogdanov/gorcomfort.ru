async function initShopCatalog() {
  const filterFields = Array.from(document.querySelectorAll("[data-shop-filter]"));
  const searchInput = document.querySelector("[data-shop-search-input]");
  const searchSubmitButton = document.querySelector("[data-shop-search-submit]");
  const searchClearButton = document.querySelector("[data-shop-search-clear]");
  const sortField = document.querySelector("[data-shop-sort]");
  const countElement = document.querySelector("[data-shop-count]");
  const emptyState = document.querySelector("[data-shop-empty]");
  const statusElement = document.querySelector("[data-shop-status]");
  const grid = document.querySelector("[data-shop-grid]");
  const moreWrap = document.querySelector("[data-shop-more-wrap]");
  const moreButton = document.querySelector("[data-shop-more]");
  const productModal = document.querySelector("[data-product-modal]");

  if (
    !filterFields.length ||
    !(searchInput instanceof HTMLInputElement) ||
    !(searchSubmitButton instanceof HTMLButtonElement) ||
    !(searchClearButton instanceof HTMLButtonElement) ||
    !(sortField instanceof HTMLSelectElement) ||
    !(countElement instanceof HTMLElement) ||
    !(emptyState instanceof HTMLElement) ||
    !(statusElement instanceof HTMLElement) ||
    !(grid instanceof HTMLElement) ||
    !(moreWrap instanceof HTMLElement) ||
    !(moreButton instanceof HTMLButtonElement)
  ) {
    return;
  }

  const productModalImage = productModal?.querySelector("[data-product-modal-image]");
  const productModalTitle = productModal?.querySelector("[data-product-modal-title]");
  const productModalPrice = productModal?.querySelector("[data-product-modal-price]");
  const productModalAvailability = productModal?.querySelector("[data-product-modal-availability]");
  const productModalDescription = productModal?.querySelector("[data-product-modal-description]");
  const productModalSpecs = productModal?.querySelector("[data-product-modal-specs]");
  const productModalTabs = Array.from(productModal?.querySelectorAll('[role="tab"]') || []);
  const productModalPanels = Array.from(productModal?.querySelectorAll('[role="tabpanel"]') || []);
  const productModalRequestButton = productModal?.querySelector("[data-product-modal-request]");
  const productModalCloseButton = productModal?.querySelector("button[data-product-modal-close]");
  const productDialog = productModal && createModal(productModal, {
    closeSelector: "[data-product-modal-close]",
  });

  const compressorLabels = {
    inverter: "Инверторный",
    onoff: "Неинверторный",
    on_off: "Неинверторный",
  };
  const PRODUCTS_PER_PAGE = 12;
  const productPlaceholderImage = "./assets/images/products/_defaults/conditioner-default.jpg";
  const powerFilters = [
    { max: 2.2, roomLabel: "площадь до 20 м²" },
    { max: 2.7, roomLabel: "площадь до 25 м²" },
    { max: 3.6, roomLabel: "площадь до 35 м²" },
    { max: 5.5, roomLabel: "площадь до 50 м²" },
    { max: 7.5, roomLabel: "площадь до 70 м²" },
    { max: 10.5, roomLabel: "площадь до 100 м²" },
    { max: Infinity, roomLabel: "площадь от 100 м²" },
  ].map(({ max, roomLabel }, index, ranges) => {
    const lower = index ? `Свыше ${ranges[index - 1].max} ` : "";
    const upper = Number.isFinite(max) ? `${index ? "до" : "До"} ${max} ` : "";
    return { value: `power-${index}`, max, label: `${lower}${upper}кВт`, roomLabel };
  });

  const filterConfig = {
    power: {
      label: (value) => {
        const range = powerFilters.find((item) => item.value === value);
        return range ? `${range.label} (${range.roomLabel})` : value;
      },
    },
    size: {
      label: (value) => value,
      sort: (a, b) => Number(a) - Number(b),
    },
    compressor: {
      label: (value) => compressorLabels[value] || value,
      sort: (a, b) => (compressorLabels[a] || a).localeCompare(compressorLabels[b] || b, "ru"),
    },
    brand: {
      label: (value) => value,
      sort: (a, b) => a.localeCompare(b, "ru"),
    },
  };

  let products = [];
  let currentCatalogItems = [];
  let visibleCount = PRODUCTS_PER_PAGE;
  let activeProduct = null;
  let appliedSearchQuery = "";

  function formatPrice(price, currency = "RUB") {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getFieldValue(name) {
    const field = filterFields.find((item) => item instanceof HTMLSelectElement && item.name === name);
    return field instanceof HTMLSelectElement ? field.value : "all";
  }

  function getSortValue() {
    return sortField.value || "default";
  }

  function normalizeSearchQuery(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLocaleLowerCase("ru-RU");
  }

  function updateSearchClearVisibility() {
    const hasValue = searchInput.value.trim().length > 0;
    searchClearButton.hidden = !hasValue;
    searchClearButton.setAttribute("aria-hidden", hasValue ? "false" : "true");
  }

  function setStatus(message, isVisible = true) {
    statusElement.textContent = message;
    statusElement.hidden = !isVisible;
  }

  function getCardWord(count) {
    return count === 1 ? "карточка" : count >= 2 && count <= 4 ? "карточки" : "карточек";
  }

  function updateCount(shownCount, totalCount = shownCount) {
    const cardWord = getCardWord(totalCount);
    countElement.textContent =
      shownCount === totalCount
        ? `Показано ${shownCount} ${cardWord}`
        : `Показано ${shownCount} из ${totalCount} ${cardWord}`;
    emptyState.hidden = totalCount !== 0;
  }

  function updateMoreButton(totalCount) {
    moreWrap.hidden = totalCount === 0 || visibleCount >= totalCount;
  }

  function normalizeProduct(product) {
    return {
      ...product,
      image: typeof product.image === "string" && product.image.trim() ? product.image : productPlaceholderImage,
      imageAlt:
        typeof product.imageAlt === "string" && product.imageAlt.trim()
          ? product.imageAlt
          : product.title || "Фотография товара скоро появится",
      isVisible: product.isVisible !== false,
      isAvailable: product.isAvailable !== false,
      specs: Array.isArray(product.specs) ? product.specs : [],
    };
  }

  function populateFilters(items) {
    filterFields.forEach((field) => {
      if (!(field instanceof HTMLSelectElement)) return;

      const defaultLabels = {
        power: "Любая мощность",
        size: "Любой типоразмер",
        compressor: "Любой",
        brand: "Любой производитель",
      };

      const values =
        field.name === "power"
          ? powerFilters.map((item) => item.value)
          : Array.from(
              new Set(
                items
                  .map((item) => {
                    if (field.name === "size") return item.size;
                    if (field.name === "compressor") return item.compressor;
                    if (field.name === "brand") return item.brand;
                    return "";
                  })
                  .filter(Boolean)
              )
            ).sort(filterConfig[field.name]?.sort);

      field.innerHTML = "";

      const allOption = document.createElement("option");
      allOption.value = "all";
      allOption.textContent = defaultLabels[field.name] || "Все варианты";
      field.appendChild(allOption);

      values.forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = filterConfig[field.name]?.label(value) || value;
        field.appendChild(option);
      });

      field.value = "all";
    });
  }

  function createCardMarkup(product) {
    const availabilityBadge = product.isAvailable
      ? ""
      : '<span class="product-card__badge" aria-label="Нет в наличии">Нет в наличии</span>';

    return `
      <article
        class="product-card"
        data-product-id="${escapeHtml(product.id)}"
        data-product-card
      >
        <div class="media media--product product-card__media">
          <img
            class="media__image product-card__image"
            src="${escapeHtml(product.image)}"
            alt="${escapeHtml(product.imageAlt || product.title)}"
            loading="lazy"
            decoding="async"
          />
        </div>
        ${availabilityBadge}
        <div class="product-card__body">
          <div class="product-card__header">
            <div>
              <h3 class="product-card__title">${escapeHtml(product.title)}</h3>
              <p class="product-card__meta">${escapeHtml(
                `${Number(product.powerKw)} кВт • ${product.size} • ${compressorLabels[product.compressor] || product.compressor} • ${product.brand}`
              )}</p>
            </div>
            <p class="product-card__price">${escapeHtml(formatPrice(product.price, product.currency || "RUB"))}</p>
          </div>
          <div class="grid grid--2 grid--gap-card product-card__actions">
            <button class="button button--blue button--full product-card__button" type="button" data-product-details>
              Подробнее
            </button>
            <div class="product-card__quote" data-product-quote>
              <button class="button button--orange button--full product-card__button product-card__add-button" type="button" data-add-to-request>
                Добавить в заявку
              </button>
              <div class="product-card__counter" data-product-counter hidden aria-label="Количество товара в заявке">
                <button class="product-card__counter-button" type="button" data-product-decrement aria-label="Уменьшить количество">−</button>
                <span class="product-card__counter-value" data-product-quantity>1</span>
                <button class="product-card__counter-button" type="button" data-product-increment aria-label="Увеличить количество">+</button>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  function renderCards(items) {
    grid.innerHTML = items.map(createCardMarkup).join("");
    syncProductCardCounters();
  }

  function renderVisibleCatalog() {
    const visibleItems = currentCatalogItems.slice(0, visibleCount);
    renderCards(visibleItems);
    updateCount(visibleItems.length, currentCatalogItems.length);
    updateMoreButton(currentCatalogItems.length);
  }

  function findProductById(id) {
    return products.find((product) => product.id === id) || null;
  }

  function getProductCartQuantity(id) {
    if (!id || !window.quoteCartApi || typeof window.quoteCartApi.getItemQuantity !== "function") {
      return 0;
    }

    return Math.max(0, Number(window.quoteCartApi.getItemQuantity(id)) || 0);
  }

  function syncProductCardCounters() {
    grid.querySelectorAll("[data-product-card]").forEach((card) => {
      if (!(card instanceof HTMLElement)) return;

      const quantity = getProductCartQuantity(card.dataset.productId || "");
      const addButton = card.querySelector("[data-add-to-request]");
      const counter = card.querySelector("[data-product-counter]");
      const value = card.querySelector("[data-product-quantity]");

      if (addButton instanceof HTMLButtonElement) {
        addButton.hidden = quantity > 0;
      }

      if (counter instanceof HTMLElement) {
        counter.hidden = quantity === 0;
      }

      if (value instanceof HTMLElement) {
        value.textContent = String(quantity || 1);
      }
    });
  }

  function hideProductLimitTooltips(exceptTooltip = null) {
    const tooltipRoots = [grid, productModal].filter((root) => root instanceof HTMLElement);

    tooltipRoots.forEach((root) => {
      root.querySelectorAll("[data-product-limit-tooltip]").forEach((tooltip) => {
      if (!(tooltip instanceof HTMLElement) || tooltip === exceptTooltip) return;

      window.clearTimeout(Number(tooltip.dataset.hideTimeout) || 0);
      tooltip.classList.remove("is-visible");
      delete tooltip.dataset.hideTimeout;
      });
    });
  }

  function showProductAddTooltip(trigger, message = "Максимум 10 товаров в заявке") {
    if (!(trigger instanceof HTMLElement)) return;

    const container = trigger.closest("[data-product-quote]") || trigger.closest(".product-modal__actions");
    if (!(container instanceof HTMLElement)) return;

    let tooltip = container.querySelector("[data-product-limit-tooltip]");
    if (!(tooltip instanceof HTMLElement)) {
      tooltip = document.createElement("span");
      tooltip.className = "product-card__limit-tooltip";
      tooltip.setAttribute("data-product-limit-tooltip", "");
      tooltip.setAttribute("role", "alert");
      container.appendChild(tooltip);
    }

    tooltip.textContent = message;
    hideProductLimitTooltips(tooltip);
    window.clearTimeout(Number(tooltip.dataset.hideTimeout) || 0);
    tooltip.classList.add("is-visible");

    const timeout = window.setTimeout(() => {
      tooltip.classList.remove("is-visible");
      delete tooltip.dataset.hideTimeout;
    }, 2600);

    tooltip.dataset.hideTimeout = String(timeout);
  }

  function getAddProductRejectionMessage() {
    const reason =
      typeof window.quoteCartApi?.getLastAddProductRejection === "function"
        ? window.quoteCartApi.getLastAddProductRejection()
        : "";

    return reason === "unavailable"
      ? "Кондиционера нет в наличии"
      : "Максимум 10 товаров в заявке";
  }

  function applyFilters() {
    const currentFilters = {
      power: getFieldValue("power"),
      size: getFieldValue("size"),
      compressor: getFieldValue("compressor"),
      brand: getFieldValue("brand"),
    };
    const filteredProducts = products
      .filter((product) => {
        if (!appliedSearchQuery) return true;
        return normalizeSearchQuery(product.title).includes(appliedSearchQuery);
      })
      .filter((product) =>
        Object.entries(currentFilters).every(([key, value]) => {
          if (!value || value === "all") return true;
          if (key === "power") {
            const range = powerFilters.find((item) => Number(product.powerKw) <= item.max);
            return range?.value === value;
          }
          if (key === "size") return product.size === value;
          if (key === "compressor") return product.compressor === value;
          if (key === "brand") return product.brand === value;
          return true;
        })
      );

    const sortValue = getSortValue();
    const sortedProducts = [...filteredProducts];

    if (sortValue === "price-asc") {
      sortedProducts.sort((a, b) => a.price - b.price);
    } else if (sortValue === "price-desc") {
      sortedProducts.sort((a, b) => b.price - a.price);
    } else if (sortValue === "default" || sortValue === "power-asc") {
      sortedProducts.sort((a, b) => a.powerKw - b.powerKw);
    } else if (sortValue === "power-desc") {
      sortedProducts.sort((a, b) => b.powerKw - a.powerKw);
    }

    currentCatalogItems = sortedProducts;
    renderVisibleCatalog();
    setStatus("", false);
  }

  function resetCatalogLimit() {
    visibleCount = PRODUCTS_PER_PAGE;
    applyFilters();
  }

  function applySearch() {
    appliedSearchQuery = normalizeSearchQuery(searchInput.value);
    visibleCount = PRODUCTS_PER_PAGE;
    applyFilters();
  }

  function clearSearch() {
    searchInput.value = "";
    appliedSearchQuery = "";
    updateSearchClearVisibility();
    visibleCount = PRODUCTS_PER_PAGE;
    applyFilters();
  }

  function fillProductModal(product) {
    if (!(productModal instanceof HTMLElement)) return;
    if (!(productModalImage instanceof HTMLImageElement)) return;
    if (!(productModalTitle instanceof HTMLElement)) return;
    if (!(productModalPrice instanceof HTMLElement)) return;
    if (!(productModalDescription instanceof HTMLElement)) return;
    if (!(productModalSpecs instanceof HTMLElement)) return;

    productModalImage.src = product.image || productPlaceholderImage;
    productModalImage.alt = product.imageAlt || product.title || "Кондиционер";
    productModalTitle.textContent = product.title || "Карточка кондиционера";
    productModalPrice.textContent = formatPrice(product.price, product.currency || "RUB");
    if (productModalAvailability instanceof HTMLElement) {
      productModalAvailability.hidden = product.isAvailable !== false;
    }
    productModalDescription.textContent = product.description || "";
    productModalSpecs.innerHTML = "";

    (Array.isArray(product.specs) ? product.specs : []).forEach((spec) => {
      const item = document.createElement("li");
      item.textContent = spec;
      productModalSpecs.appendChild(item);
    });
  }

  function selectProductModalTab(selectedTab) {
    const panelId = selectedTab.getAttribute("aria-controls");

    productModalTabs.forEach((tab) => {
      const isSelected = tab === selectedTab;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    });

    productModalPanels.forEach((panel) => {
      panel.hidden = panel.id !== panelId;
      if (!panel.hidden) {
        panel.scrollTop = 0;
      }
    });
  }

  function openProductModal(product, trigger) {
    if (!(productModal instanceof HTMLElement)) return;

    activeProduct = product;
    fillProductModal(product);
    productDialog.open(trigger);

    if (productModalTabs.length) {
      selectProductModalTab(productModalTabs[0]);
    }
  }

  filterFields.forEach((field) => {
    field.addEventListener("change", resetCatalogLimit);
  });

  searchInput.addEventListener("input", updateSearchClearVisibility);

  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      applySearch();
    }
  });

  searchSubmitButton.addEventListener("click", applySearch);
  searchClearButton.addEventListener("click", clearSearch);

  sortField.addEventListener("change", resetCatalogLimit);

  moreButton.addEventListener("click", () => {
    visibleCount += PRODUCTS_PER_PAGE;
    renderVisibleCatalog();
  });

  grid.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest("[data-product-id]");
    if (!(card instanceof HTMLElement)) return;

    const product = findProductById(card.dataset.productId || "");
    if (!product) return;

    const detailsButton = target?.closest("[data-product-details]");
    const requestButton = target?.closest("[data-add-to-request]");
    const incrementButton = target?.closest("[data-product-increment]");
    const decrementButton = target?.closest("[data-product-decrement]");

    if (detailsButton instanceof HTMLElement) {
      openProductModal(product, detailsButton);
    }

    if (requestButton instanceof HTMLElement) {
      const wasAdded = window.quoteCartApi?.addProduct(product);
      if (wasAdded === false) {
        showProductAddTooltip(requestButton, getAddProductRejectionMessage());
      }
      requestButton.blur();
      syncProductCardCounters();
    }

    if (incrementButton instanceof HTMLElement) {
      const wasAdded = window.quoteCartApi?.addProduct(product);
      if (wasAdded === false) {
        showProductAddTooltip(incrementButton, getAddProductRejectionMessage());
      }
      incrementButton.blur();
      syncProductCardCounters();
    }

    if (decrementButton instanceof HTMLElement) {
      window.quoteCartApi?.decrementProduct?.(product.id);
      decrementButton.blur();
      syncProductCardCounters();
    }
  });

  document.addEventListener("quote-cart-updated", syncProductCardCounters);

  productModalTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectProductModalTab(tab));
    tab.addEventListener("keydown", (event) => {
      const nextTab = {
        ArrowLeft: productModalTabs.at(index - 1),
        ArrowRight: productModalTabs[(index + 1) % productModalTabs.length],
        Home: productModalTabs[0],
        End: productModalTabs.at(-1),
      }[event.key];

      if (!(nextTab instanceof HTMLButtonElement)) return;

      event.preventDefault();
      selectProductModalTab(nextTab);
      nextTab.focus({ preventScroll: true });
    });
  });

  document.addEventListener("keydown", (event) => {
    if (!productDialog?.isActive()) return;

    if (event.key === "Tab" && productModalCloseButton && productModalRequestButton) {
      const boundary = event.shiftKey ? productModalCloseButton : productModalRequestButton;
      const nextFocus = event.shiftKey ? productModalRequestButton : productModalCloseButton;

      if (document.activeElement === boundary || !productModal.contains(document.activeElement)) {
        event.preventDefault();
        nextFocus.focus({ preventScroll: true });
      }
    }
  });

  if (productModalRequestButton instanceof HTMLButtonElement) {
    productModalRequestButton.addEventListener("click", () => {
      let wasAdded = false;

      if (activeProduct) {
        wasAdded = window.quoteCartApi?.addProduct(activeProduct) === true;
      }

      if (!wasAdded) {
        showProductAddTooltip(productModalRequestButton, getAddProductRejectionMessage());
        return;
      }

      productDialog.close();
    });
  }

  try {
    setStatus("Загружаем товары...", true);

    const productResponses = await loadShopProducts();
    products = productResponses.map(normalizeProduct).filter((product) => product.isVisible);
    populateFilters(products);
    searchInput.value = "";
    appliedSearchQuery = "";
    updateSearchClearVisibility();
    sortField.value = "default";
    visibleCount = PRODUCTS_PER_PAGE;
    applyFilters();
    setStatus("", false);
  } catch (error) {
    currentCatalogItems = [];
    visibleCount = PRODUCTS_PER_PAGE;
    updateMoreButton(0);
    grid.innerHTML = "";
    updateCount(0);
    emptyState.hidden = true;
    setStatus(
      "Не удалось загрузить каталог товаров. Проверьте интернет-соединение и обновите страницу.",
      true
    );
  }
}

document.addEventListener("DOMContentLoaded", initShopCatalog);
