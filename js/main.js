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

setupCatalogViewToggle();
document.querySelectorAll(".price-filter").forEach(setupPriceFilter);
