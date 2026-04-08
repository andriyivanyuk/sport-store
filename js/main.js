"use strict";

document.documentElement.classList.add("js-ready");

function setupCatalogViewToggle() {
  const triggers = document.querySelectorAll("[data-catalog-view-trigger]");
  const productGroups = document.querySelectorAll("[data-catalog-products]");

  if (!triggers.length || !productGroups.length) {
    return;
  }

  function render(activeView) {
    triggers.forEach((trigger) => {
      const isActive = trigger.dataset.catalogViewTrigger === activeView;
      trigger.classList.toggle("view-toggle__button--active", isActive);
      trigger.setAttribute("aria-pressed", String(isActive));
    });

    productGroups.forEach((group) => {
      const isActive = group.dataset.catalogProducts === activeView;
      group.hidden = !isActive;
    });
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      render(trigger.dataset.catalogViewTrigger);
    });
  });

  const activeTrigger = document.querySelector(
    ".view-toggle__button--active[data-catalog-view-trigger]",
  );
  render(activeTrigger?.dataset.catalogViewTrigger || "grid");
}

function setupPriceFilter(priceFilterElement) {
  const numberInputs = priceFilterElement.querySelectorAll(
    ".price-filter__input",
  );
  const minInput = numberInputs[0];
  const maxInput = numberInputs[1];
  const minRange = priceFilterElement.querySelector(
    ".price-filter__range-input--min",
  );
  const maxRange = priceFilterElement.querySelector(
    ".price-filter__range-input--max",
  );
  const progress = priceFilterElement.querySelector(
    ".price-filter__range-progress",
  );
  const applyButton = priceFilterElement.querySelector(
    ".price-filter__actions .button",
  );

  if (!minInput || !maxInput || !minRange || !maxRange || !progress) {
    return;
  }

  const minBound = Number(minRange.min);
  const maxBound = Number(minRange.max);
  const step = Number(minRange.step) || 1;
  const minimumGap = step;
  const state = {
    min: normalizeValue(minInput.value || minRange.value, minBound),
    max: normalizeValue(maxInput.value || maxRange.value, maxBound),
  };

  function normalizeValue(rawValue, fallbackValue) {
    const normalizedSource = String(rawValue).trim();

    if (normalizedSource === "") {
      return fallbackValue;
    }

    const parsedValue = Number(normalizedSource);

    if (Number.isNaN(parsedValue)) {
      return fallbackValue;
    }

    return Math.round(parsedValue / step) * step;
  }

  function clampPair(nextMin, nextMax, source) {
    let safeMin = Math.max(minBound, Math.min(nextMin, maxBound));
    let safeMax = Math.max(minBound, Math.min(nextMax, maxBound));

    if (safeMax - safeMin < minimumGap) {
      if (source === "min") {
        safeMin = safeMax - minimumGap;
      } else {
        safeMax = safeMin + minimumGap;
      }
    }

    safeMin = Math.max(minBound, Math.min(safeMin, maxBound - minimumGap));
    safeMax = Math.max(minBound + minimumGap, Math.min(safeMax, maxBound));

    return { safeMin, safeMax };
  }

  function updateProgress(nextMin, nextMax) {
    const left = ((nextMin - minBound) / (maxBound - minBound)) * 100;
    const right = ((nextMax - minBound) / (maxBound - minBound)) * 100;

    progress.style.left = `${left}%`;
    progress.style.right = `${100 - right}%`;
  }

  function renderCommittedValues(nextMin, nextMax) {
    minInput.value = String(nextMin);
    maxInput.value = String(nextMax);
    minRange.value = String(nextMin);
    maxRange.value = String(nextMax);
    updateProgress(nextMin, nextMax);
  }

  function commitValues(nextMin, nextMax, source = "max") {
    const { safeMin, safeMax } = clampPair(nextMin, nextMax, source);

    state.min = safeMin;
    state.max = safeMax;

    renderCommittedValues(safeMin, safeMax);
  }

  function commitFromInputs(source) {
    const nextMin = normalizeValue(minInput.value, state.min);
    const nextMax = normalizeValue(maxInput.value, state.max);

    commitValues(nextMin, nextMax, source);
  }

  function handleInputCommit(event, source) {
    if (event.key !== "Enter") {
      return;
    }

    event.preventDefault();
    commitFromInputs(source);
    event.currentTarget.blur();
  }

  minRange.addEventListener("input", () => {
    commitValues(normalizeValue(minRange.value, minBound), state.max, "min");
  });

  maxRange.addEventListener("input", () => {
    commitValues(state.min, normalizeValue(maxRange.value, maxBound), "max");
  });

  minInput.addEventListener("blur", () => {
    commitFromInputs("min");
  });

  maxInput.addEventListener("blur", () => {
    commitFromInputs("max");
  });

  minInput.addEventListener("keydown", (event) => {
    handleInputCommit(event, "min");
  });

  maxInput.addEventListener("keydown", (event) => {
    handleInputCommit(event, "max");
  });

  if (applyButton) {
    applyButton.addEventListener("click", () => {
      const source = document.activeElement === minInput ? "min" : "max";
      commitFromInputs(source);
    });
  }

  commitValues(state.min, state.max, "max");
}

function setupProductGallery() {
  const galleryImage = document.querySelector("[data-product-gallery-image]");
  const thumbButtons = document.querySelectorAll(
    "[data-product-gallery-thumb]",
  );
  const prevButton = document.querySelector("[data-product-gallery-prev]");
  const nextButton = document.querySelector("[data-product-gallery-next]");
  const openButton = document.querySelector("[data-product-gallery-open]");

  if (!galleryImage || !thumbButtons.length) {
    return;
  }

  const items = Array.from(thumbButtons).map((button) => ({
    src: button.dataset.imageSrc,
    alt: button.dataset.imageAlt,
    width: 1600,
    height: 1200,
    button,
  }));

  let activeIndex = Math.max(
    0,
    items.findIndex((item) =>
      item.button.classList.contains("product-gallery__thumb--active"),
    ),
  );

  function render(index) {
    activeIndex = (index + items.length) % items.length;

    items.forEach((item, itemIndex) => {
      const isActive = itemIndex === activeIndex;
      item.button.classList.toggle("product-gallery__thumb--active", isActive);
      item.button.setAttribute("aria-pressed", String(isActive));
    });

    const activeItem = items[activeIndex];
    galleryImage.src = activeItem.src;
    galleryImage.alt = activeItem.alt;
  }

  function openPhotoSwipe(index) {
    if (typeof PhotoSwipe === "undefined") {
      return;
    }

    const dataSource = items.map((item) => ({
      src: item.src,
      width: item.width,
      height: item.height,
      alt: item.alt,
    }));

    const gallery = new PhotoSwipe({
      dataSource,
      index,
      bgOpacity: 0.95,
      loop: true,
      showHideAnimationType: "zoom",
      wheelToZoom: true,
      spacing: 0.12,
    });

    gallery.init();
  }

  items.forEach((item, index) => {
    item.button.addEventListener("click", () => {
      render(index);
    });
  });

  prevButton?.addEventListener("click", () => {
    render(activeIndex - 1);
  });

  nextButton?.addEventListener("click", () => {
    render(activeIndex + 1);
  });

  openButton?.addEventListener("click", () => {
    openPhotoSwipe(activeIndex);
  });

  document.addEventListener("keydown", (event) => {
    if (!document.body.contains(galleryImage)) {
      return;
    }

    if (event.key === "ArrowLeft") {
      render(activeIndex - 1);
    }

    if (event.key === "ArrowRight") {
      render(activeIndex + 1);
    }
  });

  render(activeIndex);
}

function setupRequestForm() {
  const form = document.querySelector("[data-request-form]");

  if (!form) {
    return;
  }

  const methodInputs = Array.from(
    form.querySelectorAll('input[name="delivery-method"]'),
  );
  const panels = Array.from(form.querySelectorAll("[data-delivery-panel]"));
  const statusElement = form.querySelector("[data-request-delivery-status]");
  const npCityInput = form.querySelector("[data-np-city]");
  const npBranchInput = form.querySelector("[data-np-branch]");
  const npBranchHint = form.querySelector("[data-np-branch-hint]");

  if (!methodInputs.length || !panels.length) {
    return;
  }

  function getActiveMethod() {
    return (
      methodInputs.find((input) => input.checked)?.value ||
      methodInputs[0].value
    );
  }

  function setPanelFieldsState(panel, isActive) {
    const controls = panel.querySelectorAll("[data-delivery-field]");

    controls.forEach((control) => {
      const needsCity = control.dataset.requiresCity === "true";
      const canUseField =
        isActive &&
        (!needsCity || (npCityInput && npCityInput.value.trim() !== ""));
      const isRequired = control.dataset.deliveryRequired === "true";

      control.disabled = !canUseField;
      control.required = isRequired && canUseField;
    });
  }

  function updateNovaPoshtaState(isActive) {
    if (!npBranchInput || !npBranchHint) {
      return;
    }

    const hasCity = Boolean(npCityInput && npCityInput.value.trim());
    const branchIsReady = isActive && hasCity;

    npBranchInput.placeholder = branchIsReady
      ? "Наприклад, відділення №114"
      : "Спершу вкажіть місто";

    npBranchHint.textContent = branchIsReady
      ? "Поле відділення активне. Надалі тут можна буде підключити автозаповнення через API Нової Пошти."
      : "Поле відділення активується після введення міста, щоб підкреслити залежність для майбутньої інтеграції.";
  }

  function render() {
    const activeMethod = getActiveMethod();
    const activeInput = methodInputs.find(
      (input) => input.value === activeMethod,
    );

    panels.forEach((panel) => {
      const isActive = panel.dataset.deliveryPanel === activeMethod;
      panel.hidden = !isActive;
      panel.classList.toggle("request-delivery__panel--active", isActive);
      setPanelFieldsState(panel, isActive);
    });

    updateNovaPoshtaState(activeMethod === "nova-poshta");

    if (statusElement && activeInput) {
      const label = activeInput
        .closest(".request-delivery__choice")
        ?.querySelector(".request-delivery__choice-title")
        ?.textContent?.trim();

      if (label) {
        statusElement.textContent = `Обрано спосіб отримання: ${label}.`;
      }
    }
  }

  methodInputs.forEach((input) => {
    input.addEventListener("change", render);
  });

  npCityInput?.addEventListener("input", () => {
    render();
  });

  render();
}

function setupOrderSummary() {
  const summary = document.querySelector("[data-order-summary]");

  if (!summary) {
    return;
  }

  const head = summary.querySelector(".request-product__head");
  const emptyState = summary.querySelector("[data-order-empty]");
  const countValue = summary.querySelector("[data-order-count]");
  const totalValue = summary.querySelector("[data-order-total]");
  const clearButton = summary.querySelector("[data-order-clear]");
  const refreshButton = summary.querySelector("[data-order-refresh]");
  const summaryPanel = summary.querySelector("[data-order-summary-panel]");
  const form = document.querySelector("[data-request-form]");
  const quantityField = form?.querySelector("[data-order-quantity-field]");
  const totalField = form?.querySelector("[data-order-total-field]");
  const productField = form?.querySelector("[data-order-product-field]");
  const submitButton = form?.querySelector("[data-order-submit]");
  const footerText = form?.querySelector(".request-form__footer-text");
  const defaultFooterText =
    "Менеджер підтвердить деталі замовлення після отримання заявки.";
  const emptyFooterText =
    "Додайте товар у замовлення, щоб продовжити оформлення.";

  const items = Array.from(summary.querySelectorAll("[data-order-item]")).map(
    (item) => ({
      element: item,
      name: item.dataset.orderName || "Товар",
      unitPrice: Number(item.dataset.orderUnitPrice || 0),
      quantityValue: item.querySelector("[data-order-quantity-value]"),
      rowTotalValue: item.querySelector("[data-order-row-total]"),
      decreaseButton: item.querySelector("[data-order-decrease]"),
      increaseButton: item.querySelector("[data-order-increase]"),
      removeButton: item.querySelector("[data-order-remove]"),
      initialQuantity: Number(
        item
          .querySelector("[data-order-quantity-value]")
          ?.textContent?.trim() || 1,
      ),
      removed: false,
    }),
  );

  if (!items.length || !countValue || !totalValue || !summaryPanel) {
    return;
  }

  const state = {
    showEmptyState: false,
  };

  function formatCurrency(value) {
    return new Intl.NumberFormat("uk-UA").format(value) + " грн";
  }

  function formatCount(quantity) {
    const suffix =
      quantity === 1
        ? "товар"
        : quantity >= 2 && quantity <= 4
          ? "товари"
          : "товарів";
    return `${quantity} ${suffix}`;
  }

  function getActiveItems() {
    return items.filter((item) => !item.removed);
  }

  function syncFormState(totalUnits, totalPrice) {
    if (quantityField) {
      quantityField.value = String(totalUnits);
    }

    if (totalField) {
      totalField.value = String(totalPrice);
    }

    if (productField) {
      const productNames = getActiveItems()
        .map((item) => item.name)
        .join(", ");
      productField.value = productNames;
      productField.disabled = productNames === "";
    }

    if (submitButton) {
      submitButton.disabled = totalUnits === 0;
    }

    if (footerText) {
      footerText.textContent =
        totalUnits === 0 ? emptyFooterText : defaultFooterText;
    }
  }

  function render() {
    const activeItems = getActiveItems();
    const totalUnits = activeItems.reduce(
      (sum, item) => sum + item.initialQuantity,
      0,
    );
    const totalPrice = activeItems.reduce(
      (sum, item) => sum + item.initialQuantity * item.unitPrice,
      0,
    );
    const showEmptyOnly = state.showEmptyState && activeItems.length === 0;
    const hideEntireSummary = !state.showEmptyState && activeItems.length === 0;

    items.forEach((item) => {
      const rowTotal = item.initialQuantity * item.unitPrice;

      item.quantityValue.textContent = String(item.initialQuantity);
      item.rowTotalValue.textContent = formatCurrency(rowTotal);
      item.element.toggleAttribute("hidden", item.removed);
      item.decreaseButton.disabled = item.removed || item.initialQuantity <= 1;
      item.increaseButton.disabled = item.removed;
      item.removeButton.disabled = item.removed;
    });

    countValue.textContent = formatCount(totalUnits);
    totalValue.textContent = formatCurrency(totalPrice);

    head?.toggleAttribute("hidden", activeItems.length === 0);
    summaryPanel.toggleAttribute("hidden", activeItems.length === 0);

    if (emptyState) {
      emptyState.hidden = !showEmptyOnly;
    }

    summary.classList.toggle("request-product--empty", showEmptyOnly);

    summary.toggleAttribute("hidden", hideEntireSummary);

    syncFormState(totalUnits, totalPrice);
  }

  function clearOrder(showEmptyState) {
    items.forEach((item) => {
      item.removed = true;
    });
    state.showEmptyState = showEmptyState;
    render();
  }

  items.forEach((item) => {
    item.decreaseButton?.addEventListener("click", () => {
      if (item.removed) {
        return;
      }

      item.initialQuantity = Math.max(1, item.initialQuantity - 1);
      render();
    });

    item.increaseButton?.addEventListener("click", () => {
      if (item.removed) {
        return;
      }

      item.initialQuantity += 1;
      render();
    });

    item.removeButton?.addEventListener("click", () => {
      item.removed = true;
      state.showEmptyState = getActiveItems().length === 0;
      render();
    });
  });

  clearButton?.addEventListener("click", () => {
    clearOrder(true);
  });

  refreshButton?.addEventListener("click", () => {
    items.forEach((item, index) => {
      item.removed = false;
      item.initialQuantity = index === 2 ? 2 : 1;
    });
    state.showEmptyState = false;

    render();
  });

  render();
}

function setupMobileMenu() {
  const headers = document.querySelectorAll(".header");

  if (!headers.length) {
    return;
  }

  const mobileQuery = window.matchMedia("(max-width: 48rem)");

  headers.forEach((header, index) => {
    const menuButton = header.querySelector(".header__action--menu");
    const menuPanel = header.querySelector(".header__bottom");
    const menuLinks = header.querySelectorAll(".header__nav-link");

    if (!menuButton || !menuPanel) {
      return;
    }

    const panelId = menuPanel.id || `header-menu-${index + 1}`;

    menuPanel.id = panelId;
    menuButton.setAttribute("aria-controls", panelId);
    menuButton.setAttribute("aria-expanded", "false");
    header.classList.add("header--menu-ready");

    function closeMenu() {
      header.classList.remove("header--menu-open");
      menuButton.setAttribute("aria-expanded", "false");
    }

    function openMenu() {
      header.classList.add("header--menu-open");
      menuButton.setAttribute("aria-expanded", "true");
    }

    function syncMenuState() {
      if (!mobileQuery.matches) {
        closeMenu();
      }
    }

    menuButton.addEventListener("click", () => {
      if (!mobileQuery.matches) {
        return;
      }

      const isOpen = header.classList.contains("header--menu-open");

      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    menuLinks.forEach((link) => {
      link.addEventListener("click", () => {
        closeMenu();
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    });

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", syncMenuState);
    } else {
      mobileQuery.addListener(syncMenuState);
    }

    syncMenuState();
  });
}

setupMobileMenu();
setupCatalogViewToggle();
document.querySelectorAll(".price-filter").forEach(setupPriceFilter);
setupProductGallery();
setupRequestForm();
setupOrderSummary();
