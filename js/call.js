function showCallLink() {
  const main = document.querySelector("main");
  const digits = location.hash.slice(1);
  if (!/^\d{11}$/.test(digits)) {
    main.textContent = "Проверьте номер в заявке.";
    return;
  }

  const link = document.createElement("a");
  link.href = `tel:+${digits}`;
  link.textContent = `Позвонить +${digits}`;
  main.replaceChildren(link);
  link.click();
}

window.addEventListener("hashchange", showCallLink);
showCallLink();
