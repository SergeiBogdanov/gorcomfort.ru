const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const { business, navigation, consentVersion } = require("../site/data.json");
const pageAssets = {
  "index.html": { styles: ["home", "coupon"], scripts: ["slider", "faq", "coupon"] },
  "shop.html": { styles: ["sections", "shop"], scripts: ["shop"] },
  "services.html": { styles: ["sections", "service-details", "services", "coupon"], scripts: ["coupon"] },
  "useful.html": { styles: ["sections", "service-details", "useful"], scripts: ["useful"] },
  "404.html": { styles: ["not-found"], scripts: [] },
  "privacy.html": { styles: ["legal"], scripts: [] },
  "consent.html": { styles: ["legal"], scripts: [] },
};
const pages = Object.keys(pageAssets);

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function render(template, values, fileName) {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Unknown template value ${key} in ${fileName}`);
    return values[key];
  });
}

function renderPartial(name, values) {
  const fileName = `site/partials/${name}.html.tmpl`;
  return render(read(fileName).trimEnd(), values, fileName);
}

function navLink(className, href, label, hidden = false) {
  return `<a class="${className}" href="${escapeHtml(href)}"${hidden ? " hidden" : ""}>${escapeHtml(label)}</a>`;
}

function sectionLinks(item, className) {
  return item.sections.map(({ label, anchor, hidden }) =>
    `            ${navLink(className, `./${item.page}#${anchor}`, label, hidden)}`
  ).join("\n");
}

function desktopItem(item) {
  const href = `./${item.page}`;
  if (!item.sections) return `        ${navLink("site-nav__link", href, item.label)}`;

  return `        <div class="site-nav__item site-nav__item--dropdown" data-nav-dropdown>
          <button class="site-nav__trigger" type="button" aria-expanded="false" data-nav-trigger>${escapeHtml(item.label)}</button>
          <div class="site-nav__dropdown" hidden>
            ${navLink("site-nav__dropdown-link site-nav__dropdown-link--primary", href, item.label)}
${sectionLinks(item, "site-nav__dropdown-link")}
          </div>
        </div>`;
}

function mobileItem(item) {
  const href = `./${item.page}`;
  if (!item.sections) return `        ${navLink("mobile-menu__link", href, item.label)}`;

  return `        <div class="mobile-menu__group">
          ${navLink("mobile-menu__link mobile-menu__link--primary", href, item.label)}
          <div class="mobile-menu__subnav">
${sectionLinks(item, "mobile-menu__sublink")}
          </div>
        </div>`;
}

function footerLinks(page) {
  const className = "site-footer__nav-link";
  const links = navigation.map((item) => navLink(className, `./${item.page}`, item.label));
  const currentPage = navigation.find((item) => item.page === page);
  for (const section of currentPage?.sections || []) {
    if (section.showInFooter) links.push(navLink(className, `#${section.anchor}`, section.label, section.hidden));
  }
  return links.map((link) => `          ${link}`).join("\n");
}

function phoneLabel(phone) {
  return phone.replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3-$4-$5");
}

function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

const { name, city, region, primaryPhone, secondaryPhone, email, officeStreet, warehouseStreet, opens, closes } = business;
const businessText = {
  siteUrl: business.siteUrl,
  companyName: name,
  consentVersion,
  inn: business.inn,
  legalAddress: business.legalAddress,
  city,
  region,
  primaryPhone,
  primaryPhoneLabel: phoneLabel(primaryPhone),
  secondaryPhone,
  secondaryPhoneLabel: phoneLabel(secondaryPhone),
  email,
  telegramUrl: business.telegramUrl,
  officeStreet,
  warehouseStreet,
  officeMapUrl: `https://yandex.ru/maps/?text=${encodeURIComponent(`${city}, ${officeStreet}`)}`,
  warehouseMapUrl: business.warehouseMapUrl,
  warehouseMapFrameUrl: business.warehouseMapFrameUrl,
  warehouseMapEmbedUrl: business.warehouseMapEmbedUrl,
  whatsappPhone: primaryPhone.slice(1),
  viberPhone: encodeURIComponent(primaryPhone),
  opensLabel: opens.replace(/^0/, ""),
  closesLabel: closes.replace(/^0/, ""),
};
const shared = Object.fromEntries(Object.entries(businessText).map(([key, value]) => [key, escapeHtml(value)]));
const schema = {
  companyNameJson: jsonForScript(name),
  cityJson: jsonForScript(city),
  regionJson: jsonForScript(region),
  phonesJson: jsonForScript([primaryPhone, secondaryPhone]),
  emailJson: jsonForScript(email),
  officeStreetJson: jsonForScript(officeStreet),
  warehouseStreetJson: jsonForScript(warehouseStreet),
  opensJson: jsonForScript(opens),
  closesJson: jsonForScript(closes),
};

const header = renderPartial("header", {
  ...shared,
  desktopItems: navigation.map(desktopItem).join("\n"),
  mobileItems: navigation.map(mobileItem).join("\n"),
});
const leadConsent = renderPartial("lead-consent", { consentVersion: escapeHtml(consentVersion) });
const coupon = renderPartial("coupon", { leadConsent });
const backToTop = renderPartial("back-to-top", {});

function renderPriceGroups() {
  const groups = JSON.parse(read("site/prices.json"));
  const itemTemplate = "site/partials/price-item.html.tmpl";
  const row = read(itemTemplate).trimEnd();

  function field(value, key) {
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`site/prices.json: заполните ${key}`);
    }
    return escapeHtml(value.trim());
  }

  if (!Array.isArray(groups) || !groups.length) throw new Error("site/prices.json: пустой прайс");
  return groups.map(({ category, title, items }, index) => {
    const group = `группа ${index + 1}`;
    if (!Array.isArray(items) || !items.length) {
      throw new Error(`site/prices.json: ${group} не содержит услуг`);
    }
    return renderPartial("price-group", {
      category: field(category, `${group}, category`),
      title: field(title, `${group}, title`),
      items: items.map(({ service, price }, itemIndex) => {
        const label = `${group}, строка ${itemIndex + 1}`;
        return render(row, {
          service: field(service, `${label}, service`),
          price: field(price, `${label}, price`),
        }, itemTemplate);
      }).join("\n"),
    });
  }).join("\n\n");
}

function renderPage(page) {
  const source = `site/pages/${page}.tmpl`;
  const assets = pageAssets[page];
  const styles = ["roboto", "base", "layout", "components", ...assets.styles, "responsive"]
    .map((name) => `  <link rel="stylesheet" href="./css/${name}.css" />`).join("\n");
  const scripts = ["utils", "menu", "modal", "back-to-top", "app", ...assets.scripts]
    .map((name) => `  <script src="./js/${name}.js"></script>`).join("\n");
  const isHome = page === "index.html";
  const footer = renderPartial("footer", {
    ...shared,
    footerLinks: footerLinks(page),
    logoHref: isHome ? "#top" : "./index.html",
    logoDestination: isHome ? "наверх страницы" : "на главную",
  });
  const request = renderPartial("request", {
    leadConsent,
    messagePlaceholder: isHome || page === "services.html"
      ? "Например: нужна установка кондиционера в квартире 45 м²"
      : "Например: нужна консультация по выбору кондиционера для квартиры 45 м²",
  });
  const priceGroups = page === "services.html" ? renderPriceGroups() : "";
  const html = render(read(source), { ...shared, ...schema, styles, scripts, header, footer, request, coupon, backToTop, priceGroups }, source);
  return html.replace(/^(<!doctype html>\n)/i, `$1<!-- Generated by npm run build from ${source}. -->\n`);
}

function buildCatalog() {
  const index = JSON.parse(read("assets/data/products/index.json"));
  if (!Array.isArray(index) || !index.length) throw new Error("Пустой или неверный индекс товаров");

  const ids = new Set();
  const products = index.map((file) => {
    if (typeof file !== "string" || !/^\.\/assets\/data\/products\/[\w.-]+\.json$/.test(file)) {
      throw new Error(`Недопустимый путь к товару: ${file}`);
    }

    let product;
    try {
      product = JSON.parse(read(file));
    } catch (error) {
      throw new Error(`Не удалось прочитать ${file}: ${error.message}`);
    }
    if (typeof product?.id !== "string" || !product.id.trim() ||
        typeof product.title !== "string" || !product.title.trim() ||
        !Number.isFinite(product.price) || product.price <= 0 ||
        !Number.isFinite(product.powerKw) || product.powerKw <= 0) {
      throw new Error(`Проверьте id, title, price и powerKw в ${file}`);
    }
    if (ids.has(product.id)) throw new Error(`Повтор id ${product.id} в ${file}`);
    ids.add(product.id);
    return product;
  });
  return JSON.stringify(products) + "\n";
}

const rendered = new Map(pages.map((page) => [page, renderPage(page)]));
for (const item of navigation) {
  const html = rendered.get(item.page);
  if (!html) throw new Error(`Unknown navigation page: ${item.page}`);
  const idAttributes = html.matchAll(/\sid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/g);
  const ids = new Set(Array.from(idAttributes,
    ([, doubleQuoted, singleQuoted, unquoted]) => doubleQuoted ?? singleQuoted ?? unquoted
  ));
  for (const { anchor } of item.sections || []) {
    if (!ids.has(anchor)) throw new Error(`Unknown navigation anchor: ${item.page}#${anchor}`);
  }
}

rendered.set("assets/data/catalog.json", buildCatalog());
const stale = [...rendered.keys()].filter((file) => !fs.existsSync(path.join(root, file)) || read(file) !== rendered.get(file));
if (process.argv.includes("--check")) {
  if (stale.length) {
    console.error(`Run npm run build to update: ${stale.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log(`All ${pages.length} pages and catalog match their sources.`);
  }
} else {
  for (const file of stale) fs.writeFileSync(path.join(root, file), rendered.get(file), "utf8");
  console.log(`Built ${pages.length} pages and catalog (${stale.length} files updated).`);
}
