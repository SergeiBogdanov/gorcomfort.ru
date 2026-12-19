function initAcCalculator() {
  const form = document.querySelector("[data-ac-calculator]");
  const result = document.querySelector("[data-ac-result]");
  const resultContent = document.querySelector("[data-ac-result-content]");

  if (
    !(form instanceof HTMLFormElement) ||
    !(result instanceof HTMLElement) ||
    !(resultContent instanceof HTMLElement)
  ) {
    return;
  }

  const modelOutput = result.querySelector("[data-ac-result-model]");
  const summaryOutput = result.querySelector("[data-ac-result-summary]");
  const coolingOutput = result.querySelector("[data-ac-result-cooling]");
  const heatOutput = result.querySelector("[data-ac-result-heat]");
  const listOutput = result.querySelector("[data-ac-result-list]");

  if (
    !(modelOutput instanceof HTMLElement) ||
    !(summaryOutput instanceof HTMLElement) ||
    !(coolingOutput instanceof HTMLElement) ||
    !(heatOutput instanceof HTMLElement) ||
    !(listOutput instanceof HTMLElement)
  ) {
    return;
  }

  const modelScale = [
    { code: "07", coolingKw: 2.1, btu: 7000 },
    { code: "09", coolingKw: 2.6, btu: 9000 },
    { code: "12", coolingKw: 3.5, btu: 12000 },
    { code: "18", coolingKw: 5.3, btu: 18000 },
    { code: "24", coolingKw: 7.0, btu: 24000 },
    { code: "28", coolingKw: 8.0, btu: 28000 },
    { code: "36", coolingKw: 10.6, btu: 36000 },
  ];

  const sunlightFactors = {
    shade: 0.95,
    normal: 1,
    sunny: 1.15,
  };

  const roomFactors = {
    bedroom: 0.95,
    living: 1,
    kids: 1,
    office: 1.1,
    kitchen: 1.18,
    shop: 1.2,
    server: 1.55,
    other: 1,
  };

  const windowFactors = {
    small: 0.98,
    medium: 1.04,
    large: 1.12,
  };

  const insulationFactors = {
    good: 0.95,
    normal: 1,
    weak: 1.12,
  };

  const equipmentHeat = {
    low: 0.15,
    medium: 0.35,
    high: 0.7,
    extreme: 1.4,
  };

  const roomLabels = {
    bedroom: "спальни",
    living: "гостиной",
    kids: "детской",
    office: "офиса",
    kitchen: "кухни",
    shop: "магазина или салона",
    server: "серверной",
    other: "помещения",
  };

  function formatKw(value) {
    return new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(value);
  }

  function resetValidity(elements) {
    elements.forEach((element) => {
      if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) {
        element.setCustomValidity("");
      }
    });
  }

  function getNumericValue(name) {
    const field = form.elements.namedItem(name);
    if (!(field instanceof HTMLInputElement)) return 0;
    return Number(field.value);
  }

  function getSelectValue(name) {
    const field = form.elements.namedItem(name);
    if (!(field instanceof HTMLSelectElement)) return "";
    return field.value;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const areaField = form.elements.namedItem("area");
    const heightField = form.elements.namedItem("height");
    const sunlightField = form.elements.namedItem("sunlight");
    const roomTypeField = form.elements.namedItem("roomType");
    const peopleField = form.elements.namedItem("people");
    const windowsField = form.elements.namedItem("windows");
    const insulationField = form.elements.namedItem("insulation");
    const equipmentField = form.elements.namedItem("equipment");

    const requiredFields = [
      areaField,
      heightField,
      sunlightField,
      roomTypeField,
      peopleField,
      windowsField,
      insulationField,
      equipmentField,
    ];

    resetValidity(requiredFields);

    const area = getNumericValue("area");
    const height = getNumericValue("height");
    const people = getNumericValue("people");
    const sunlight = getSelectValue("sunlight");
    const roomType = getSelectValue("roomType");
    const windows = getSelectValue("windows");
    const insulation = getSelectValue("insulation");
    const equipment = getSelectValue("equipment");

    if (area <= 0 && areaField instanceof HTMLInputElement) {
      areaField.setCustomValidity("Укажите площадь помещения.");
      areaField.reportValidity();
      areaField.focus();
      return;
    }

    if (height <= 0 && heightField instanceof HTMLInputElement) {
      heightField.setCustomValidity("Укажите высоту потолка.");
      heightField.reportValidity();
      heightField.focus();
      return;
    }

    if (!sunlight && sunlightField instanceof HTMLSelectElement) {
      sunlightField.setCustomValidity("Выберите солнечную сторону.");
      sunlightField.reportValidity();
      sunlightField.focus();
      return;
    }

    if (!roomType && roomTypeField instanceof HTMLSelectElement) {
      roomTypeField.setCustomValidity("Выберите тип помещения.");
      roomTypeField.reportValidity();
      roomTypeField.focus();
      return;
    }

    if (people <= 0 && peopleField instanceof HTMLInputElement) {
      peopleField.setCustomValidity("Укажите количество людей.");
      peopleField.reportValidity();
      peopleField.focus();
      return;
    }

    if (!windows && windowsField instanceof HTMLSelectElement) {
      windowsField.setCustomValidity("Выберите вариант остекления.");
      windowsField.reportValidity();
      windowsField.focus();
      return;
    }

    if (!insulation && insulationField instanceof HTMLSelectElement) {
      insulationField.setCustomValidity("Выберите теплоизоляцию помещения.");
      insulationField.reportValidity();
      insulationField.focus();
      return;
    }

    if (!equipment && equipmentField instanceof HTMLSelectElement) {
      equipmentField.setCustomValidity("Выберите уровень тепловыделений.");
      equipmentField.reportValidity();
      equipmentField.focus();
      return;
    }

    const baseHeatKw = area * height * 0.035;
    const adjustedEnvelopeHeatKw =
      baseHeatKw *
      sunlightFactors[sunlight] *
      roomFactors[roomType] *
      windowFactors[windows] *
      insulationFactors[insulation];
    const peopleHeatKw = people * 0.13;
    const equipmentLoadKw = equipmentHeat[equipment];
    const totalHeatKw = adjustedEnvelopeHeatKw + peopleHeatKw + equipmentLoadKw;
    const recommendedCoolingKw = totalHeatKw * 1.12;

    const selectedModel =
      modelScale.find((model) => model.coolingKw >= recommendedCoolingKw) ||
      modelScale[modelScale.length - 1];

    const needsExtendedSelection =
      recommendedCoolingKw > modelScale[modelScale.length - 1].coolingKw;

    modelOutput.textContent = needsExtendedSelection
      ? "Нужен индивидуальный подбор полупромышленной системы"
      : `Подойдет кондиционер класса ${selectedModel.code}`;

    summaryOutput.textContent = needsExtendedSelection
      ? `Расчет показывает высокую нагрузку для ${roomLabels[roomType]}. Лучше ориентироваться на индивидуальный подбор мульти-сплит или полупромышленного решения.`
      : `Для ${roomLabels[roomType]} площадью ${formatKw(area)} м² рекомендуем ориентироваться на систему с запасом по холоду не ниже ${formatKw(selectedModel.coolingKw)} кВт.`;

    coolingOutput.textContent = needsExtendedSelection
      ? `от ${selectedModel.btu.toLocaleString("ru-RU")} BTU / ${formatKw(recommendedCoolingKw)} кВт`
      : `${selectedModel.btu.toLocaleString("ru-RU")} BTU / ${formatKw(selectedModel.coolingKw)} кВт`;

    heatOutput.textContent = `${formatKw(totalHeatKw)} кВт`;

    listOutput.innerHTML = "";

    [
      `Базовая нагрузка по объему помещения: ${formatKw(baseHeatKw)} кВт.`,
      `С учетом солнца, типа помещения, окон и теплоизоляции: ${formatKw(adjustedEnvelopeHeatKw)} кВт.`,
      `Тепло от людей и техники: ${formatKw(peopleHeatKw + equipmentLoadKw)} кВт.`,
      `Рекомендуемый запас по холоду: ${formatKw(recommendedCoolingKw)} кВт.`,
    ].forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      listOutput.appendChild(item);
    });

    result.hidden = false;
    resultContent.hidden = false;

    requestAnimationFrame(() => {
      const isNarrowScreen = window.matchMedia("(max-width: 640px)").matches;
      result.scrollIntoView({ behavior: isNarrowScreen ? "auto" : "smooth", block: "start" });
    });
  });
}

async function initUsefulArticles() {
  const grid = document.querySelector("[data-useful-articles-grid]");
  const statusElement = document.querySelector("[data-useful-articles-status]");
  const modal = document.querySelector("[data-useful-article-modal]");

  if (!(grid instanceof HTMLElement) || !(statusElement instanceof HTMLElement) || !(modal instanceof HTMLElement)) {
    return;
  }

  if (grid.closest("[hidden]")) {
    return;
  }

  const modalImage = modal.querySelector("[data-useful-article-image]");
  const modalTitle = modal.querySelector("[data-useful-article-title]");
  const modalLead = modal.querySelector("[data-useful-article-lead]");
  const modalContent = modal.querySelector("[data-useful-article-content]");
  const articleModal = createModal(modal, { closeSelector: "[data-useful-article-close]" });

  const articlePlaceholderImage = "./assets/images/articles/_defaults/article-placeholder.svg";
  let articles = [];

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function setStatus(message, isVisible = true) {
    statusElement.textContent = message;
    statusElement.hidden = !isVisible;
  }

  function normalizeArticle(article) {
    return {
      ...article,
      image:
        typeof article.image === "string" && article.image.trim()
          ? article.image
          : articlePlaceholderImage,
      title:
        typeof article.title === "string" && article.title.trim()
          ? article.title
          : "Полезный материал",
      description:
        typeof article.description === "string" && article.description.trim()
          ? article.description
          : "Описание статьи скоро появится.",
      content:
        typeof article.content === "string" && article.content.trim()
          ? article.content
          : "Материал скоро будет опубликован.",
      contentImage:
        typeof article.contentImage === "string" && article.contentImage.trim()
          ? article.contentImage
          : articlePlaceholderImage,
      contentFormat:
        typeof article.contentFormat === "string" && article.contentFormat.trim()
          ? article.contentFormat
          : "text",
      slug:
        typeof article.slug === "string" && article.slug.trim()
          ? article.slug
          : `article-${Math.random().toString(36).slice(2, 8)}`,
      isPlaceholder: article.isPlaceholder === true,
    };
  }

  function createArticleMarkup(article) {
    const badge = article.isPlaceholder
      ? '<span class="useful-article-card__placeholder">Скоро появится</span>'
      : "";

    return `
      <article class="useful-article-card" data-useful-article-card data-article-slug="${escapeHtml(article.slug)}">
        <button class="card card--article useful-article-card__button" type="button" data-useful-article-open aria-label="${escapeHtml(article.title)}">
          <div class="media media--article card__media">
            <img loading="lazy" decoding="async" class="media__image card__image" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}" />
            ${badge}
          </div>
          <div class="card__content">
            <h3 class="card__title">${escapeHtml(article.title)}</h3>
            <p class="card__text">${escapeHtml(article.description)}</p>
          </div>
        </button>
      </article>
    `;
  }

  function renderArticles(items) {
    grid.innerHTML = items.map(createArticleMarkup).join("");
  }

  function findArticleBySlug(slug) {
    return articles.find((article) => article.slug === slug) || null;
  }

  function renderInlineMarkdown(value) {
    return escapeHtml(value)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function appendArticleFigure(markdownImageMatch, article) {
    const figure = document.createElement("figure");
    figure.className = "useful-article-modal__figure";

    const image = document.createElement("img");
    image.loading = "lazy";
    image.src = markdownImageMatch[2] || article.contentImage;
    image.alt = markdownImageMatch[1] || article.title;

    if (image.src === window.location.href) {
      image.src = article.contentImage;
    }

    const caption = document.createElement("figcaption");
    caption.textContent = markdownImageMatch[1] || article.title;

    figure.append(image, caption);
    modalContent.appendChild(figure);
  }

  function renderPlainArticleContent(article) {
    article.content
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .forEach((paragraph) => {
        const imageMatch = paragraph.match(/^\[Изображение:\s*(.+)\]$/i);

        if (imageMatch) {
          appendArticleFigure([paragraph, imageMatch[1], article.contentImage], article);
          return;
        }

        const element = document.createElement("p");
        element.textContent = paragraph;
        modalContent.appendChild(element);
      });
  }

  function renderMarkdownArticleContent(article) {
    article.content
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean)
      .forEach((block) => {
        const imageMatch = block.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

        if (imageMatch) {
          appendArticleFigure(imageMatch, article);
          return;
        }

        const headingMatch = block.match(/^(#{2,4})\s+(.+)$/);

        if (headingMatch) {
          const element = document.createElement(headingMatch[1].length === 2 ? "h3" : "h4");
          element.innerHTML = renderInlineMarkdown(headingMatch[2]);
          modalContent.appendChild(element);
          return;
        }

        const listItems = block
          .split(/\n/)
          .map((line) => line.trim().match(/^[-*]\s+(.+)$/))
          .filter(Boolean);

        if (listItems.length && listItems.length === block.split(/\n/).filter(Boolean).length) {
          const list = document.createElement("ul");
          listItems.forEach((item) => {
            const element = document.createElement("li");
            element.innerHTML = renderInlineMarkdown(item[1]);
            list.appendChild(element);
          });
          modalContent.appendChild(list);
          return;
        }

        const element = document.createElement("p");
        element.innerHTML = renderInlineMarkdown(block.replace(/\n/g, " "));
        modalContent.appendChild(element);
      });
  }

  function fillArticleModal(article) {
    if (
      !(modalImage instanceof HTMLImageElement) ||
      !(modalTitle instanceof HTMLElement) ||
      !(modalContent instanceof HTMLElement)
    ) {
      return;
    }

    modalImage.src = article.image;
    modalImage.alt = article.title;
    modalTitle.textContent = article.title;
    if (modalLead instanceof HTMLElement) {
      modalLead.textContent = "";
      modalLead.hidden = true;
    }
    modalContent.innerHTML = "";

    if (article.contentFormat === "markdown") {
      renderMarkdownArticleContent(article);
      return;
    }

    renderPlainArticleContent(article);
  }

  grid.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-useful-article-open]") : null;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    const card = target.closest("[data-article-slug]");
    if (!(card instanceof HTMLElement)) {
      return;
    }

    const article = findArticleBySlug(card.dataset.articleSlug || "");
    if (!article) {
      return;
    }

    fillArticleModal(article);
    articleModal.open(target);
  });

  try {
    setStatus("Загружаем полезные материалы...", true);

    const articlesResponse = await fetch("/api/articles", {
      headers: {
        Accept: "application/json",
      },
    });

    if (!articlesResponse.ok) {
      throw new Error("Не удалось загрузить статьи.");
    }

    const payload = await articlesResponse.json();

    if (!payload || !Array.isArray(payload.articles) || !payload.articles.length) {
      throw new Error("Список статей пуст или поврежден.");
    }

    articles = payload.articles
      .map(normalizeArticle)
      .sort((left, right) => {
        if (left.isPlaceholder !== right.isPlaceholder) {
          return Number(left.isPlaceholder) - Number(right.isPlaceholder);
        }
        return left.title.localeCompare(right.title, "ru");
      });
    renderArticles(articles);
    setStatus("", false);
  } catch (error) {
    grid.innerHTML = "";
    setStatus(
      "Не удалось загрузить полезные материалы. Проверьте JSON-файлы статей и обновите страницу.",
      true
    );
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initAcCalculator();
  initUsefulArticles();
});
