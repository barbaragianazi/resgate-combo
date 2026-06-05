const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const summaryAvailable = document.querySelector('[data-summary="available"]');
const summaryItems = document.querySelector('[data-summary="items"]');
const summaryRedeemed = document.querySelector('[data-summary="redeemed"]');
const summaryRemaining = document.querySelector('[data-summary="remaining"]');
const availableBalance = 14950;

const modal = document.querySelector('[data-product-modal]');
const modalImage = document.querySelector('[data-modal-image]');
const modalTitle = document.querySelector('[data-modal-title]');
const modalPrice = document.querySelector('[data-modal-price]');
const modalDescription = document.querySelector('[data-modal-description]');
const modalTechnicalInfo = document.querySelector('[data-modal-technical-info]');
const modalControls = document.querySelector('[data-modal-controls]');
const modalRedeemButton = document.querySelector('[data-modal-redeem]');
const modalDetailsLink = document.querySelector('[data-modal-details-link]');
let activeModalCard = null;

function formatCurrency(value) {
  return BRL_FORMATTER.format(value);
}

function normalizeQuantity(input) {
  const parsedValue = Number.parseInt(input.value, 10);
  const quantity = Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : 0;

  input.value = String(quantity);
  input.classList.toggle('size-qty--error', quantity === 0);

  return quantity;
}

function getCardQuantity(card) {
  return [...card.querySelectorAll('.qty-input')]
    .reduce((total, input) => total + normalizeQuantity(input), 0);
}

function getCardTotal(card) {
  const price = Number.parseFloat(card.dataset.price || '0');
  return getCardQuantity(card) * price;
}

function updateCardTotal(card) {
  const total = getCardTotal(card);
  const totalElement = card.querySelector('[data-card-total]');

  if (totalElement) {
    totalElement.textContent = formatCurrency(total);
  }

  return total;
}

function updateSummary() {
  let redeemedItems = 0;
  let redeemedTotal = 0;

  document.querySelectorAll('.product-card.product-card--redeemed').forEach(card => {
    redeemedItems += getCardQuantity(card);
    redeemedTotal += updateCardTotal(card);
  });

  if (summaryAvailable) summaryAvailable.textContent = formatCurrency(availableBalance);
  if (summaryItems) summaryItems.textContent = String(redeemedItems);
  if (summaryRedeemed) summaryRedeemed.textContent = formatCurrency(redeemedTotal);
  if (summaryRemaining) summaryRemaining.textContent = formatCurrency(availableBalance - redeemedTotal);
}

function updateAllCardTotals() {
  document.querySelectorAll('.product-card').forEach(updateCardTotal);
  updateSummary();
}

function getProductData(card) {
  const image = card.querySelector('.card-img');
  const title = card.querySelector('.card-name')?.textContent.trim() || '';
  const price = Number.parseFloat(card.dataset.price || '0');

  return {
    imageSrc: image?.getAttribute('src') || '',
    imageAlt: image?.getAttribute('alt') || title,
    title,
    price,
    description: card.dataset.description || '',
    technicalInfo: card.dataset.technicalInfo || '',
    detailsUrl: card.dataset.detailsUrl || '#',
  };
}

function setRedeemState(card, isRedeemed) {
  const button = card.querySelector('.card-btn--redeem');

  card.classList.toggle('product-card--redeemed', isRedeemed);

  if (button) {
    button.classList.toggle('card-btn--undo', isRedeemed);
    button.textContent = isRedeemed ? 'Desfazer resgate' : 'Resgatar';
    button.setAttribute('aria-pressed', String(isRedeemed));
  }

  updateSummary();
  syncModalRedeemButton();
}

function toggleRedeem(button) {
  const card = button.closest('.product-card');
  setRedeemState(card, !card.classList.contains('product-card--redeemed'));
}

function selectSwatch(option) {
  const group = option.dataset.group;

  document.querySelectorAll(`.swatch-option[data-group="${group}"]`).forEach(item => {
    const isSelected = item === option;

    item.classList.toggle('swatch-option--selected', isSelected);
    item.setAttribute('aria-pressed', String(isSelected));
  });

  syncOpenModal();
}

function selectModel(tag) {
  const group = tag.dataset.group;

  document.querySelectorAll(`.model-tag[data-group="${group}"]`).forEach(item => {
    const isSelected = item === tag;

    item.classList.toggle('model-tag--selected', isSelected);
    item.setAttribute('aria-pressed', String(isSelected));
  });

  syncOpenModal();
}

function clearCardQuantity(button) {
  const card = button.closest('.product-card');

  card.querySelectorAll('.qty-input').forEach(input => {
    input.value = '0';
    input.classList.add('size-qty--error');
  });

  updateCardTotal(card);
  updateSummary();
  syncOpenModal();
}

function scrollColorOptions(button, direction = 1) {
  const group = button.dataset.scrollColors;
  const scroller = document
    .querySelector(`.color-swatches--scrollable .swatch-option[data-group="${group}"]`)
    ?.closest('.color-swatches--scrollable');

  if (!scroller) return;

  const distance = Math.max(120, Math.round(scroller.clientWidth * 0.8));
  scroller.scrollBy({
    left: direction * distance,
    behavior: 'smooth',
  });
}

function syncModalRedeemButton() {
  if (!activeModalCard || !modalRedeemButton) return;

  const isRedeemed = activeModalCard.classList.contains('product-card--redeemed');
  modalRedeemButton.classList.toggle('card-btn--undo', isRedeemed);
  modalRedeemButton.textContent = isRedeemed ? 'Desfazer resgate' : 'Resgatar';
  modalRedeemButton.setAttribute('aria-pressed', String(isRedeemed));
}

function buildModalSwatches(card) {
  const swatches = [...card.querySelectorAll('.swatch-option')];
  if (!swatches.length) {
    return '<span class="attr-na">Não se aplica</span>';
  }

  return swatches.map((item, index) => {
    const swatch = item.querySelector('.swatch');
    const label = item.querySelector('.swatch-label')?.textContent.trim() || item.dataset.color || '';
    const isSelected = item.classList.contains('swatch-option--selected');

    return `
      <button class="swatch-option${isSelected ? ' swatch-option--selected' : ''}" type="button" data-modal-swatch-index="${index}" aria-pressed="${isSelected}">
        <span class="${swatch?.className || 'swatch'}" aria-hidden="true"></span>
        <span class="swatch-label">${label}</span>
      </button>
    `;
  }).join('');
}

function buildModalModels(card) {
  const models = [...card.querySelectorAll('.model-tag')];
  if (!models.length) return '';

  return `
    <div class="attr-group">
      <span class="attr-label">Modelos</span>
      <div class="model-tags">
        ${models.map((item, index) => {
          const isSelected = item.classList.contains('model-tag--selected');
          return `<button class="model-tag${isSelected ? ' model-tag--selected' : ''}" type="button" data-modal-model-index="${index}" aria-pressed="${isSelected}">${item.textContent.trim()}</button>`;
        }).join('')}
      </div>
    </div>
  `;
}

function buildModalQuantities(card) {
  const sizeCells = [...card.querySelectorAll('.size-cell')];
  const quantityInputs = [...card.querySelectorAll('.qty-input')];
  const sizeHelp = `
    <div class="qty-help">
      <button class="tooltip-trigger" type="button" aria-label="Ajuda sobre quantidades">i</button>
      <span class="tooltip-bubble">Informe a quantidade desejada para cada tamanho. Os valores totais são calculados automaticamente.</span>
    </div>
  `;
  const quantityHelp = `
    <div class="qty-help">
      <button class="tooltip-trigger" type="button" aria-label="Ajuda sobre quantidade">i</button>
      <span class="tooltip-bubble">Informe a quantidade desejada. O valor total é calculado automaticamente.</span>
    </div>
  `;

  if (sizeCells.length) {
    return `
      <div class="attr-group">
        <div class="attr-label-row">
          <span class="attr-label">Quantidades</span>
          ${sizeHelp}
        </div>
        <div class="sizes-grid">
          ${sizeCells.map((cell, index) => {
            const name = cell.querySelector('.size-name')?.textContent.trim() || '';
            const input = quantityInputs[index];
            return `
              <div class="${cell.className}">
                <span class="size-name">${name}</span>
                <input class="${input.className}" type="number" min="0" step="1" value="${input.value}" data-modal-qty-index="${index}" aria-label="Quantidade ${name}" />
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  const input = quantityInputs[0];
  return `
    <div class="attr-row">
      <span class="attr-label">Quantidade</span>
      ${quantityHelp}
      <div class="qty-box">
        <input class="${input.className}" type="number" min="0" step="1" value="${input.value}" data-modal-qty-index="0" aria-label="Quantidade no modal" />
      </div>
    </div>
  `;
}

function renderModalControls(card) {
  if (!modalControls) return;

  modalControls.innerHTML = `
    <div class="card-attrs">
      <div class="attr-group">
        <span class="attr-label">Cores</span>
        <div class="color-swatches">
          ${buildModalSwatches(card)}
        </div>
      </div>
      ${buildModalModels(card)}
      ${buildModalQuantities(card)}
      <div class="attr-row">
        <span class="attr-label">Valor total</span>
        <div class="total-box total-box--readonly">
          <span data-modal-total>${formatCurrency(getCardTotal(card))}</span>
        </div>
      </div>
    </div>
  `;
}

function syncOpenModal() {
  if (!modal || !activeModalCard || modal.hidden) return;

  renderModalControls(activeModalCard);
  syncModalRedeemButton();
}

function openProductModal(card) {
  if (!modal) return;

  const data = getProductData(card);
  activeModalCard = card;

  modalImage.src = data.imageSrc;
  modalImage.alt = data.imageAlt;
  modalTitle.textContent = data.title;
  modalPrice.textContent = formatCurrency(data.price);
  modalDescription.textContent = data.description;
  modalTechnicalInfo.textContent = data.technicalInfo;
  modalDetailsLink.href = data.detailsUrl;

  renderModalControls(card);
  syncModalRedeemButton();
  modal.hidden = false;
}

function closeProductModal() {
  if (!modal) return;

  modal.hidden = true;
  activeModalCard = null;
}

function updateDetailGalleryState(gallery, activeThumb) {
  const mainImage = gallery?.querySelector('[data-detail-main-image]');
  const thumbs = [...(gallery?.querySelectorAll('[data-gallery-thumb]') || [])];

  if (!mainImage || !activeThumb) return;

  mainImage.src = activeThumb.dataset.fullSrc || activeThumb.src;
  mainImage.alt = activeThumb.alt;

  thumbs.forEach(thumb => {
    const isActive = thumb === activeThumb;
    thumb.classList.toggle('product-gallery__thumb--active', isActive);
    thumb.setAttribute('aria-current', String(isActive));
  });
}

function scrollDetailGallery(button, direction) {
  const track = button.closest('[data-product-gallery]')?.querySelector('[data-gallery-track]');

  if (!track) return;

  track.scrollBy({
    left: direction * Math.max(96, Math.round(track.clientWidth * 0.72)),
    behavior: 'smooth',
  });
}

function selectModalSwatch(button) {
  const index = Number.parseInt(button.dataset.modalSwatchIndex, 10);
  const original = activeModalCard?.querySelectorAll('.swatch-option')[index];

  if (original) selectSwatch(original);
}

function selectModalModel(button) {
  const index = Number.parseInt(button.dataset.modalModelIndex, 10);
  const original = activeModalCard?.querySelectorAll('.model-tag')[index];

  if (original) selectModel(original);
}

function updateModalQuantity(input) {
  const index = Number.parseInt(input.dataset.modalQtyIndex, 10);
  const original = activeModalCard?.querySelectorAll('.qty-input')[index];
  const modalTotal = modalControls.querySelector('[data-modal-total]');

  if (!original) return;

  original.value = input.value;
  normalizeQuantity(original);
  input.value = original.value;
  input.classList.toggle('size-qty--error', original.value === '0');
  updateCardTotal(activeModalCard);
  updateSummary();

  if (modalTotal) {
    modalTotal.textContent = formatCurrency(getCardTotal(activeModalCard));
  }
}

function shouldIgnoreCardOpen(target) {
  return Boolean(target.closest('button, a, input, .color-swatches--scrollable, .total-box, .qty-help'));
}

document.addEventListener('click', event => {
  const modalClose = event.target.closest('[data-modal-close]');
  const modalSwatch = event.target.closest('[data-modal-swatch-index]');
  const modalModel = event.target.closest('[data-modal-model-index]');
  const modalRedeem = event.target.closest('[data-modal-redeem]');
  const swatchOption = event.target.closest('.swatch-option:not([data-modal-swatch-index])');
  const modelTag = event.target.closest('.model-tag:not([data-modal-model-index])');
  const redeemButton = event.target.closest('.card-btn--redeem:not([data-modal-redeem])');
  const removeQuantityButton = event.target.closest('.remove-qty-btn');
  const colorScrollButton = event.target.closest('.color-scroll-btn');
  const galleryArrow = event.target.closest('[data-gallery-scroll]');
  const galleryThumb = event.target.closest('[data-gallery-thumb]');
  const productCard = event.target.closest('.product-card');

  if (modalClose) {
    closeProductModal();
    return;
  }

  if (modalSwatch) {
    selectModalSwatch(modalSwatch);
    return;
  }

  if (modalModel) {
    selectModalModel(modalModel);
    return;
  }

  if (modalRedeem && activeModalCard) {
    setRedeemState(activeModalCard, !activeModalCard.classList.contains('product-card--redeemed'));
    syncOpenModal();
    return;
  }

  if (swatchOption) {
    selectSwatch(swatchOption);
    return;
  }

  if (modelTag) {
    selectModel(modelTag);
    return;
  }

  if (removeQuantityButton) {
    clearCardQuantity(removeQuantityButton);
    return;
  }

  if (colorScrollButton) {
    const direction = colorScrollButton.dataset.scrollDirection === 'prev' ? -1 : 1;
    scrollColorOptions(colorScrollButton, event.shiftKey ? -direction : direction);
    return;
  }

  if (galleryArrow) {
    scrollDetailGallery(galleryArrow, galleryArrow.dataset.galleryScroll === 'next' ? 1 : -1);
    return;
  }

  if (galleryThumb) {
    updateDetailGalleryState(galleryThumb.closest('[data-product-gallery]'), galleryThumb);
    return;
  }

  if (redeemButton) {
    toggleRedeem(redeemButton);
    return;
  }

  if (productCard && !shouldIgnoreCardOpen(event.target)) {
    openProductModal(productCard);
  }
});

document.addEventListener('input', event => {
  if (event.target.matches('[data-modal-qty-index]')) {
    updateModalQuantity(event.target);
    return;
  }

  if (!event.target.matches('.qty-input')) return;

  const card = event.target.closest('.product-card');
  updateCardTotal(card);
  updateSummary();
  syncOpenModal();
});

document.addEventListener('blur', event => {
  if (event.target.matches('[data-modal-qty-index]')) {
    updateModalQuantity(event.target);
    return;
  }

  if (!event.target.matches('.qty-input')) return;

  const card = event.target.closest('.product-card');
  updateCardTotal(card);
  updateSummary();
  syncOpenModal();
}, true);

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && modal && !modal.hidden) {
    closeProductModal();
  }
});

updateAllCardTotals();
