(function () {
  'use strict';

  const menu = window.SSC_MENU;
  if (!menu) return;

  const catalog = new Map(menu.categories.flatMap(function (category) {
    return category.items.map(function (item) { return [item.id, item]; });
  }));
  const storageKey = 'ssc-basket-v1';
  const checkoutDetailsStorageKey = 'ssc-checkout-details-v1';
  const currency = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
  const money = function (value) { return currency.format(value); };
  const clean = function (value) { return String(value || '').trim().replace(/\s+/g, ' '); };
  const makeId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };
  let lines = loadLines();
  let editingId = null;
  let reopenBasket = false;

  function choicesFor(option) {
    if (option.source === 'spiceLevels') return menu.spiceLevels.map(function (level) { return level.name; });
    if (option.source === 'dips') return menu.dips.slice();
    return Array.isArray(option.values) ? option.values : [];
  }

  function loadLines() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter(function (line) { return line && catalog.has(line.itemId); }).map(function (line) {
        const item = catalog.get(line.itemId);
        const quantity = Math.max(1, Math.min(99, Math.floor(Number(line.quantity) || 1)));
        const validOptions = {};
        const sauceOption = (item.options || []).find(function (option) { return option.source === 'dips'; });
        (item.options || []).forEach(function (option) {
          if (option.source !== 'dips' && choicesFor(option).includes(line.options && line.options[option.id])) {
            validOptions[option.id] = line.options[option.id];
          }
        });
        const sauceAllocations = {};
        if (sauceOption) {
          menu.dips.forEach(function (sauce) {
            const amount = Math.max(0, Math.min(quantity, Math.floor(Number(line.sauceAllocations && line.sauceAllocations[sauce]) || 0)));
            if (amount) sauceAllocations[sauce] = amount;
          });
          const legacySauce = line.options && line.options[sauceOption.id];
          let assigned = Object.values(sauceAllocations).reduce(function (sum, amount) { return sum + amount; }, 0);
          if (!assigned && menu.dips.includes(legacySauce)) {
            sauceAllocations[legacySauce] = quantity;
            assigned = quantity;
          }
          let excess = assigned - quantity;
          for (let index = menu.dips.length - 1; index >= 0 && excess > 0; index -= 1) {
            const sauce = menu.dips[index];
            const take = Math.min(excess, sauceAllocations[sauce] || 0);
            if (take) sauceAllocations[sauce] -= take;
            excess -= take;
            if (!sauceAllocations[sauce]) delete sauceAllocations[sauce];
          }
          assigned = Object.values(sauceAllocations).reduce(function (sum, amount) { return sum + amount; }, 0);
          if (assigned < quantity) {
            const fallback = menu.dips.includes(legacySauce) ? legacySauce : (Object.keys(sauceAllocations)[0] || menu.dips[0]);
            sauceAllocations[fallback] = (sauceAllocations[fallback] || 0) + quantity - assigned;
          }
        }
        return {
          id: /^[a-z0-9]+$/i.test(String(line.id || '')) ? line.id : makeId(),
          itemId: line.itemId,
          quantity: quantity,
          options: validOptions,
          sauceAllocations: sauceAllocations,
          instructions: String(line.instructions || '').slice(0, 500)
        };
      });
    } catch (error) {
      return [];
    }
  }

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(lines)); } catch (error) {}
  }

  function itemCount() {
    return lines.reduce(function (sum, line) { return sum + line.quantity; }, 0);
  }

  function subtotal() {
    return lines.reduce(function (sum, line) {
      return sum + catalog.get(line.itemId).price * line.quantity;
    }, 0);
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  document.body.insertAdjacentHTML('beforeend', [
    '<button id="ssc-basket-fab" class="ssc-basket-fab" type="button" aria-label="Open basket">',
      '<span class="ssc-paper-bag" aria-hidden="true"><img class="ssc-bag-art" src="./assets/brand-kit/spicy-side-chic-bag.png" alt=""></span>',
      '<span id="ssc-fab-count" class="ssc-fab-count" hidden>0</span>',
    '</button>',
    '<dialog id="ssc-basket-dialog" class="ssc-basket-dialog" aria-labelledby="ssc-basket-title">',
      '<div class="ssc-basket-shell">',
        '<header class="ssc-basket-header">',
          '<div><p class="eyebrow">Your picks</p><h2 id="ssc-basket-title">Your basket</h2></div>',
          '<button id="ssc-basket-close" class="ssc-dialog-close" type="button" aria-label="Close basket">×</button>',
        '</header>',
        '<div class="ssc-basket-scroll">',
          '<div id="ssc-basket-lines" class="ssc-basket-lines"></div>',
          '<form id="ssc-checkout-form" class="ssc-checkout-form">',
            '<fieldset class="ssc-order-type"><legend>How would you like it?</legend>',
              '<label><input type="radio" name="orderType" value="Collection" checked><span>Collection</span></label>',
              '<label><input type="radio" name="orderType" value="Delivery"><span>Delivery</span></label>',
            '</fieldset>',
            '<label class="ssc-field">Your name<input name="customerName" autocomplete="name" maxlength="100" required></label>',
            '<label class="ssc-field">Contact number <span class="ssc-optional">optional</span><input name="customerPhone" type="tel" autocomplete="tel" maxlength="30"></label>',
            '<div id="ssc-delivery-fields" hidden>',
              '<label class="ssc-field">Delivery address<textarea name="deliveryAddress" autocomplete="street-address" rows="2" maxlength="240"></textarea></label>',
              '<label class="ssc-field">Postcode<input name="postcode" autocomplete="postal-code" maxlength="20"></label>',
            '</div>',
            '<label class="ssc-field">Order notes <span class="ssc-optional">optional</span><textarea name="orderNotes" rows="2" maxlength="500" placeholder="Anything else we should know?"></textarea></label>',
          '</form>',
        '</div>',
        '<div id="ssc-basket-order-footer" class="ssc-basket-order-footer" hidden>',
          '<div class="ssc-checkout-total"><span>Subtotal</span><strong id="ssc-checkout-subtotal">£0</strong></div>',
          '<p class="ssc-total-note">Any delivery charge will be confirmed by Spicy Side Chic.</p>',
          '<p id="ssc-checkout-error" class="ssc-checkout-error" role="alert" hidden></p>',
          '<button class="ssc-whatsapp-button" type="submit" form="ssc-checkout-form">Order via WhatsApp</button>',
          '<p class="ssc-send-note">WhatsApp opens with a draft. Check it, then press Send yourself.</p>',
        '</div>',
      '</div>',
    '</dialog>',
    '<dialog id="ssc-product-dialog" class="ssc-product-dialog" aria-labelledby="ssc-product-title">',
      '<form id="ssc-product-form">',
        '<header class="ssc-product-header">',
          '<div><p class="eyebrow">Make it yours</p><h2 id="ssc-product-title"></h2></div>',
          '<button id="ssc-product-close" class="ssc-dialog-close" type="button" aria-label="Close dish options">×</button>',
        '</header>',
        '<div class="ssc-product-scroll">',
          '<p id="ssc-product-description" class="ssc-product-description"></p>',
          '<div class="ssc-field ssc-product-quantity-field"><span>Quantity</span><div class="ssc-product-quantity-control"><button id="ssc-product-decrease" class="ssc-product-quantity-button" type="button" aria-label="Decrease quantity">−</button><output id="ssc-product-quantity" class="ssc-product-quantity-value" aria-live="polite">1</output><button id="ssc-product-increase" class="ssc-product-quantity-button" type="button" aria-label="Increase quantity">+</button></div></div>',
          '<div id="ssc-product-options"></div>',
          '<label class="ssc-field ssc-product-instructions">Special instructions <span class="ssc-optional">optional</span><textarea id="ssc-product-instructions" name="instructions" rows="2" maxlength="500" placeholder="Any changes or requests?"></textarea></label>',
        '</div>',
        '<div class="ssc-product-footer"><strong id="ssc-product-price"></strong><button id="ssc-product-save" class="ssc-whatsapp-button" type="submit">Add to basket</button></div>',
      '</form>',
    '</dialog>',
    '<div id="ssc-basket-toast" class="ssc-basket-toast" role="status" aria-live="polite" hidden></div>'
  ].join(''));

  const fab = document.getElementById('ssc-basket-fab');
  const footer = document.getElementById('site-footer');
  const mobileViewport = window.matchMedia('(max-width:760px)');
  let footerInView = false;
  const syncFooterBasket = () => {
    fab.classList.toggle('is-footer-hidden', mobileViewport.matches && footerInView);
  };
  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      footerInView = entries[0].isIntersecting;
      syncFooterBasket();
    }).observe(footer);
    mobileViewport.addEventListener('change', syncFooterBasket);
  }
  const fabCount = document.getElementById('ssc-fab-count');
  const basketDialog = document.getElementById('ssc-basket-dialog');
  const basketLines = document.getElementById('ssc-basket-lines');
  const checkoutForm = document.getElementById('ssc-checkout-form');
  const basketOrderFooter = document.getElementById('ssc-basket-order-footer');
  const checkoutSubtotal = document.getElementById('ssc-checkout-subtotal');
  const checkoutError = document.getElementById('ssc-checkout-error');
  const deliveryFields = document.getElementById('ssc-delivery-fields');
  const productDialog = document.getElementById('ssc-product-dialog');
  const productForm = document.getElementById('ssc-product-form');
  const productOptions = document.getElementById('ssc-product-options');
  const productScroll = document.querySelector('.ssc-product-scroll');
  const productQuantity = document.getElementById('ssc-product-quantity');
  const productInstructions = document.getElementById('ssc-product-instructions');
  const productSave = document.getElementById('ssc-product-save');
  let productSauceCounts = {};
  let sauceAllocationStatus = null;
  let currentItem = null;
  let toastTimer = 0;

  function showToast(message) {
    const toast = document.getElementById('ssc-basket-toast');
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 2800);
  }

  function updateFab() {
    const count = itemCount();
    fabCount.textContent = String(count);
    fabCount.hidden = count === 0;
    fab.setAttribute('aria-label', 'Open basket, ' + count + (count === 1 ? ' item' : ' items') + ', subtotal ' + money(subtotal()));
  }

  function optionSummary(item, line) {
    const summaries = (item.options || []).filter(function (option) { return option.source !== 'dips'; }).map(function (option) {
      const value = line.options[option.id];
      return value ? option.label + ': ' + value : '';
    }).filter(Boolean);
    const sauceParts = menu.dips.map(function (sauce) {
      const amount = Number(line.sauceAllocations && line.sauceAllocations[sauce]) || 0;
      return amount ? amount + ' × ' + sauce : '';
    }).filter(Boolean);
    if (sauceParts.length) summaries.push('Sauce per portion: ' + sauceParts.join(', '));
    return summaries;
  }

  function assignedSauceCount() {
    return Object.values(productSauceCounts).reduce(function (sum, amount) { return sum + amount; }, 0);
  }

  function adjustLineQuantity(line, delta) {
    const hasSauces = (catalog.get(line.itemId).options || []).some(function (option) { return option.source === 'dips'; });
    if (delta > 0 && line.quantity < 99) {
      line.quantity += 1;
      if (hasSauces) {
        const sauce = menu.dips.find(function (entry) { return Number(line.sauceAllocations && line.sauceAllocations[entry]) > 0; }) || menu.dips[0];
        line.sauceAllocations[sauce] = (Number(line.sauceAllocations[sauce]) || 0) + 1;
      }
    } else if (delta < 0 && line.quantity > 1) {
      line.quantity -= 1;
      if (hasSauces) {
        for (let index = menu.dips.length - 1; index >= 0; index -= 1) {
          const sauce = menu.dips[index];
          if (Number(line.sauceAllocations[sauce]) > 0) {
            line.sauceAllocations[sauce] -= 1;
            if (!line.sauceAllocations[sauce]) delete line.sauceAllocations[sauce];
            break;
          }
        }
      }
    }
  }

  function updateSauceAllocationUI() {
    if (!sauceAllocationStatus || !currentItem) return;
    const quantity = Math.max(1, Math.floor(Number(productQuantity.textContent) || 1));
    const assigned = assignedSauceCount();
    const hasSauces = (currentItem.options || []).some(function (option) { return option.source === 'dips'; });
    sauceAllocationStatus.textContent = assigned === quantity
      ? assigned + (assigned === 1 ? ' sauce portion assigned.' : ' sauce portions assigned.')
      : assigned < quantity
        ? 'Sauce portions assigned: ' + assigned + ' of ' + quantity + '. Choose ' + (quantity - assigned) + ' more.'
        : 'Remove ' + (assigned - quantity) + ' sauce portion' + (assigned - quantity === 1 ? '' : 's') + ' to match the quantity.';
    sauceAllocationStatus.classList.toggle('is-complete', assigned === quantity);
    sauceAllocationStatus.classList.toggle('is-incomplete', assigned !== quantity);
    productOptions.querySelectorAll('.ssc-sauce-allocation-card').forEach(function (card) {
      const sauce = card.dataset.sauce;
      const amount = Number(productSauceCounts[sauce]) || 0;
      card.classList.toggle('is-selected', amount > 0);
      card.querySelector('[data-sauce-count]').textContent = String(amount);
      card.querySelector('[data-sauce-action="decrease"]').disabled = amount <= 0;
      card.querySelector('[data-sauce-action="increase"]').disabled = assigned >= quantity;
    });
    if (productSave) productSave.disabled = hasSauces && assigned !== quantity;
  }

  function setProductQuantity(value) {
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(value) || 1)));
    productQuantity.textContent = String(quantity);
    let excess = assignedSauceCount() - quantity;
    for (let index = menu.dips.length - 1; index >= 0 && excess > 0; index -= 1) {
      const sauce = menu.dips[index];
      const take = Math.min(excess, productSauceCounts[sauce] || 0);
      if (take) productSauceCounts[sauce] -= take;
      excess -= take;
      if (!productSauceCounts[sauce]) delete productSauceCounts[sauce];
    }
    updateSauceAllocationUI();
  }

  function actionButton(label, action, lineId, ariaLabel) {
    const button = element('button', 'ssc-line-button', label);
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.lineId = lineId;
    if (ariaLabel) button.setAttribute('aria-label', ariaLabel);
    return button;
  }

  function renderMenuControls() {
    document.querySelectorAll('[data-order-controls]').forEach(function (host) {
      const itemId = host.dataset.orderControls;
      const item = catalog.get(itemId);
      if (!item) return;
      const itemLines = lines.filter(function (line) { return line.itemId === itemId; });
      host.replaceChildren();
      if (!itemLines.length) {
        const add = element('button', 'ssc-menu-add', 'Add to basket');
        add.type = 'button';
        add.dataset.addId = itemId;
        add.setAttribute('aria-label', 'Choose options and add ' + item.name + ' to your order');
        host.append(add);
        return;
      }
      const totalQuantity = itemLines.reduce(function (sum, line) { return sum + line.quantity; }, 0);
      const selected = element('div', 'ssc-menu-selected');
      const quantity = element('div', 'ssc-menu-quantity');
      const decrease = element('button', 'ssc-menu-step', '−');
      decrease.type = 'button';
      decrease.dataset.menuAction = 'decrease';
      decrease.dataset.itemId = itemId;
      decrease.setAttribute('aria-label', 'Remove one ' + item.name);
      quantity.append(decrease);
      const amount = element('span', 'ssc-menu-amount', String(totalQuantity));
      amount.setAttribute('aria-label', totalQuantity + ' in your order');
      quantity.append(amount);
      const increase = element('button', 'ssc-menu-step', '+');
      increase.type = 'button';
      increase.dataset.menuAction = 'increase';
      increase.dataset.itemId = itemId;
      increase.setAttribute('aria-label', 'Add one ' + item.name);
      quantity.append(increase);
      selected.append(quantity);
      const edit = element('button', 'ssc-menu-action', 'Edit choices');
      edit.type = 'button';
      edit.dataset.menuAction = 'edit';
      edit.dataset.itemId = itemId;
      edit.setAttribute('aria-label', 'Edit options and instructions for ' + item.name);
      selected.append(edit);
      const remove = element('button', 'ssc-menu-action ssc-menu-remove', 'Remove');
      remove.type = 'button';
      remove.dataset.menuAction = 'remove';
      remove.dataset.itemId = itemId;
      remove.setAttribute('aria-label', 'Remove ' + item.name + ' from your order');
      selected.append(remove);
      host.append(selected);
    });
  }

  function renderBasket() {
    basketLines.replaceChildren();
    if (!lines.length) {
      const empty = element('div', 'ssc-basket-empty');
      const mascot = element('img', 'ssc-empty-mascot');
      mascot.src = './assets/brand-kit/mascot-shopper.png';
      mascot.alt = 'Spicy Side Chic mascot carrying a branded takeaway bag';
      mascot.width = 229;
      mascot.height = 275;
      empty.append(mascot);
      empty.append(element('p', '', 'Your basket is empty. The good stuff starts on the menu.'));
      const link = element('a', 'ssc-browse-link', 'Browse the menu');
      link.href = './menu.html';
      empty.append(link);
      basketLines.append(empty);
    } else {
      lines.forEach(function (line) {
        const item = catalog.get(line.itemId);
        const row = element('article', 'ssc-basket-line');
        const top = element('div', 'ssc-line-top');
        top.append(element('h3', '', item.name));
        top.append(element('strong', 'ssc-line-price', money(item.price * line.quantity)));
        row.append(top);
        optionSummary(item, line).forEach(function (text) { row.append(element('p', 'ssc-line-detail', text)); });
        if (line.instructions) row.append(element('p', 'ssc-line-detail', 'Special instructions: ' + line.instructions));
        const controls = element('div', 'ssc-line-controls');
        const quantity = element('div', 'ssc-quantity-control');
        const decrease = actionButton('−', 'decrease', line.id, 'Decrease ' + item.name + ' quantity');
        decrease.disabled = line.quantity <= 1;
        quantity.append(decrease);
        quantity.append(element('span', '', String(line.quantity)));
        quantity.append(actionButton('+', 'increase', line.id, 'Increase ' + item.name + ' quantity'));
        controls.append(quantity);
        controls.append(actionButton('Edit', 'edit', line.id, 'Edit ' + item.name));
        controls.append(actionButton('Remove', 'remove', line.id, 'Remove ' + item.name));
        row.append(controls);
        basketLines.append(row);
      });
    }
    checkoutSubtotal.textContent = money(subtotal());
    checkoutForm.hidden = lines.length === 0;
    basketOrderFooter.hidden = lines.length === 0;
    updateFab();
    renderMenuControls();
  }

  function syncDeliveryFields() {
    const delivery = checkoutForm.elements.orderType.value === 'Delivery';
    deliveryFields.hidden = !delivery;
    checkoutForm.elements.deliveryAddress.required = delivery;
    checkoutForm.elements.postcode.required = delivery;
  }

  function saveCheckoutDetails() {
    const details = {
      orderType: checkoutForm.elements.orderType.value,
      customerName: checkoutForm.elements.customerName.value,
      customerPhone: checkoutForm.elements.customerPhone.value,
      deliveryAddress: checkoutForm.elements.deliveryAddress.value,
      postcode: checkoutForm.elements.postcode.value,
      orderNotes: checkoutForm.elements.orderNotes.value
    };
    try { sessionStorage.setItem(checkoutDetailsStorageKey, JSON.stringify(details)); } catch (error) {}
  }

  function restoreCheckoutDetails() {
    try {
      const details = JSON.parse(sessionStorage.getItem(checkoutDetailsStorageKey) || 'null');
      if (!details || typeof details !== 'object') return;
      checkoutForm.elements.orderType.value = details.orderType === 'Delivery' ? 'Delivery' : 'Collection';
      ['customerName', 'customerPhone', 'deliveryAddress', 'postcode', 'orderNotes'].forEach(function (name) {
        if (typeof details[name] === 'string') checkoutForm.elements[name].value = details[name];
      });
    } catch (error) {}
  }

  function openBasket() {
    renderBasket();
    syncDeliveryFields();
    checkoutError.hidden = true;
    if (!basketDialog.open) basketDialog.showModal();
  }

  function openProduct(itemId, lineId) {
    const item = catalog.get(itemId);
    if (!item) return;
    currentItem = item;
    editingId = lineId || null;
    const existing = editingId ? lines.find(function (line) { return line.id === editingId; }) : null;
    reopenBasket = basketDialog.open;
    if (basketDialog.open) basketDialog.close();
    document.getElementById('ssc-product-title').textContent = item.name;
    document.getElementById('ssc-product-description').textContent = item.description;
    document.getElementById('ssc-product-price').textContent = money(item.price) + ' each';
    productSave.textContent = existing ? 'Save choices' : 'Add to basket';
    productSave.disabled = false;
    productQuantity.textContent = existing ? String(existing.quantity) : '1';
    productInstructions.value = existing ? existing.instructions : '';
    productSauceCounts = Object.assign({}, existing && existing.sauceAllocations || {});
    if (existing && !Object.keys(productSauceCounts).length) {
      const legacy = (item.options || []).find(function (option) { return option.source === 'dips'; });
      const sauce = legacy && existing.options[legacy.id];
      if (sauce) productSauceCounts[sauce] = existing.quantity;
    }
    sauceAllocationStatus = null;
    productOptions.replaceChildren();
    productScroll.scrollTop = 0;
    (item.options || []).forEach(function (option) {
      if (option.source === 'dips') {
        const group = element('fieldset', 'ssc-option-group ssc-option-group-dips ssc-sauce-allocation');
        group.append(element('legend', '', 'Choose one sauce per portion'));
        menu.dips.forEach(function (sauce) {
          const card = element('div', 'ssc-sauce-allocation-card');
          card.dataset.sauce = sauce;
          card.append(element('span', 'ssc-sauce-name', sauce));
          const controls = element('div', 'ssc-sauce-count-control');
          const decrease = element('button', 'ssc-sauce-count-button', '−');
          decrease.type = 'button';
          decrease.dataset.sauceAction = 'decrease';
          decrease.dataset.sauce = sauce;
          decrease.setAttribute('aria-label', 'Remove one ' + sauce + ' portion');
          controls.append(decrease);
          const count = element('output', 'ssc-sauce-count', '0');
          count.dataset.sauceCount = '';
          count.setAttribute('aria-label', sauce + ' portions');
          controls.append(count);
          const increase = element('button', 'ssc-sauce-count-button', '+');
          increase.type = 'button';
          increase.dataset.sauceAction = 'increase';
          increase.dataset.sauce = sauce;
          increase.setAttribute('aria-label', 'Assign one ' + sauce + ' portion');
          controls.append(increase);
          card.append(controls);
          group.append(card);
        });
        productOptions.append(group);
        sauceAllocationStatus = element('p', 'ssc-sauce-allocation-status');
        sauceAllocationStatus.setAttribute('aria-live', 'polite');
        productOptions.append(sauceAllocationStatus);
        return;
      }
      const group = element('fieldset', 'ssc-option-group' + (option.source === 'spiceLevels' ? ' ssc-option-group-spice' : ''));
      group.append(element('legend', '', option.label));
      choicesFor(option).forEach(function (choice, index) {
        const label = element('label', 'ssc-option-choice');
        const input = element('input');
        input.type = 'radio';
        input.name = 'option-' + option.id;
        input.value = choice;
        input.required = true;
        input.checked = !!(existing && existing.options[option.id] === choice);
        label.append(input);
        if (option.source === 'spiceLevels') {
          const level = menu.spiceLevels.find(function (entry) { return entry.name === choice; });
          const copy = element('span', 'ssc-spice-copy');
          copy.append(element('span', 'ssc-spice-name', choice));
          const chillies = element('span', 'ssc-spice-chillies');
          for (let pepper = 0; pepper < (level ? level.level : index + 1); pepper += 1) {
            const chilli = element('img', 'ssc-spice-chilli');
            chilli.src = './assets/brand-kit/red-chilli.png';
            chilli.alt = '';
            chilli.setAttribute('aria-hidden', 'true');
            chillies.append(chilli);
          }
          copy.append(chillies);
          label.append(copy);
        } else {
          label.append(element('span', '', choice));
        }
        group.append(label);
      });
      productOptions.append(group);
    });
    updateSauceAllocationUI();
    productDialog.showModal();
  }

  function saveProduct(event) {
    event.preventDefault();
    if (!currentItem || !productForm.reportValidity()) return;
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(productQuantity.textContent) || 1)));
    const hasSauces = (currentItem.options || []).some(function (option) { return option.source === 'dips'; });
    if (hasSauces && assignedSauceCount() !== quantity) {
      updateSauceAllocationUI();
      sauceAllocationStatus.scrollIntoView({ block: 'nearest' });
      return;
    }
    const options = {};
    (currentItem.options || []).filter(function (option) { return option.source !== 'dips'; }).forEach(function (option) {
      const selected = productForm.querySelector('input[name="option-' + option.id + '"]:checked');
      if (selected) options[option.id] = selected.value;
    });
    const sauceAllocations = {};
    if (hasSauces) menu.dips.forEach(function (sauce) {
      const amount = Number(productSauceCounts[sauce]) || 0;
      if (amount > 0) sauceAllocations[sauce] = amount;
    });
    const instructions = productInstructions.value.trim().slice(0, 500);
    if (editingId) {
      const line = lines.find(function (entry) { return entry.id === editingId; });
      if (line) {
        line.quantity = quantity;
        line.options = options;
        line.sauceAllocations = sauceAllocations;
        line.instructions = instructions;
      }
    } else {
      const matching = lines.find(function (line) {
        return line.itemId === currentItem.id && line.instructions === instructions &&
          JSON.stringify(line.options) === JSON.stringify(options) && line.quantity + quantity <= 99;
      });
      if (matching) {
        matching.quantity += quantity;
        menu.dips.forEach(function (sauce) {
          const amount = Number(sauceAllocations[sauce]) || 0;
          if (amount) matching.sauceAllocations[sauce] = (Number(matching.sauceAllocations[sauce]) || 0) + amount;
        });
      } else lines.push({ id: makeId(), itemId: currentItem.id, quantity: quantity, options: options, sauceAllocations: sauceAllocations, instructions: instructions });
    }
    persist();
    renderBasket();
    productDialog.close();
    showToast(editingId ? 'Order choices updated' : currentItem.name + ' added to basket');
  }

  function buildMessage() {
    const rows = ['*SPICY SIDE CHIC — ORDER REQUEST*', '', '*Items*'];
    lines.forEach(function (line) {
      const item = catalog.get(line.itemId);
      rows.push('• *' + line.quantity + ' × ' + item.name + '* — ' + money(item.price * line.quantity));
      optionSummary(item, line).forEach(function (detail) { rows.push('  • ' + detail); });
      if (line.instructions) rows.push('  • *Special instructions:* ' + clean(line.instructions));
    });
    rows.push('', '*Subtotal:* ' + money(subtotal()), '', '*Order details*');
    const type = checkoutForm.elements.orderType.value;
    rows.push('• *Type:* ' + type);
    rows.push('• *Name:* ' + clean(checkoutForm.elements.customerName.value));
    const phone = clean(checkoutForm.elements.customerPhone.value);
    if (phone) rows.push('• *Contact number:* ' + phone);
    if (type === 'Delivery') {
      rows.push('• *Delivery address:* ' + clean(checkoutForm.elements.deliveryAddress.value));
      rows.push('• *Postcode:* ' + clean(checkoutForm.elements.postcode.value));
    }
    const notes = clean(checkoutForm.elements.orderNotes.value);
    if (notes) rows.push('', '*Order notes*', notes);
    rows.push('', 'Please confirm availability, any delivery charge and the final total. Thank you!');
    return rows.join('\n');
  }

  fab.addEventListener('click', openBasket);
  document.getElementById('ssc-basket-close').addEventListener('click', function () { basketDialog.close(); });
  document.getElementById('ssc-product-close').addEventListener('click', function () { productDialog.close(); });
  basketDialog.addEventListener('click', function (event) {
    if (event.target === basketDialog) basketDialog.close();
  });
  productDialog.addEventListener('close', function () {
    if (reopenBasket) {
      reopenBasket = false;
      openBasket();
    }
  });
  productOptions.addEventListener('click', function (event) {
    const button = event.target.closest('[data-sauce-action]');
    if (!button) return;
    const sauce = button.dataset.sauce;
    const current = Number(productSauceCounts[sauce]) || 0;
    if (button.dataset.sauceAction === 'increase' && assignedSauceCount() < Number(productQuantity.textContent)) productSauceCounts[sauce] = current + 1;
    if (button.dataset.sauceAction === 'decrease' && current > 0) productSauceCounts[sauce] = current - 1;
    if (!productSauceCounts[sauce]) delete productSauceCounts[sauce];
    updateSauceAllocationUI();
  });
  document.getElementById('ssc-product-decrease').addEventListener('click', function () { setProductQuantity(Number(productQuantity.textContent) - 1); });
  document.getElementById('ssc-product-increase').addEventListener('click', function () { setProductQuantity(Number(productQuantity.textContent) + 1); });
  productForm.addEventListener('submit', saveProduct);
  checkoutForm.addEventListener('input', saveCheckoutDetails);
  checkoutForm.addEventListener('change', function () { syncDeliveryFields(); saveCheckoutDetails(); });
  basketLines.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const line = lines.find(function (entry) { return entry.id === button.dataset.lineId; });
    if (!line) return;
    if (button.dataset.action === 'edit') { openProduct(line.itemId, line.id); return; }
    if (button.dataset.action === 'remove') lines = lines.filter(function (entry) { return entry.id !== line.id; });
    if (button.dataset.action === 'increase') adjustLineQuantity(line, 1);
    if (button.dataset.action === 'decrease') adjustLineQuantity(line, -1);
    persist();
    renderBasket();
  });
  document.addEventListener('click', function (event) {
    const menuAction = event.target.closest('[data-menu-action]');
    if (menuAction) {
      const itemLines = lines.filter(function (line) { return line.itemId === menuAction.dataset.itemId; });
      const line = itemLines[0];
      if (menuAction.dataset.menuAction === 'edit' && line) { openProduct(line.itemId, line.id); return; }
      if (menuAction.dataset.menuAction === 'remove') {
        lines = lines.filter(function (entry) { return entry.itemId !== menuAction.dataset.itemId; });
      } else if (line && menuAction.dataset.menuAction === 'increase') {
        adjustLineQuantity(line, 1);
      } else if (line && menuAction.dataset.menuAction === 'decrease') {
        if (line.quantity > 1) adjustLineQuantity(line, -1);
        else lines = lines.filter(function (entry) { return entry.id !== line.id; });
      }
      persist();
      renderBasket();
      return;
    }
    const add = event.target.closest('[data-add-id]');
    if (add) { openProduct(add.dataset.addId); return; }
    const order = event.target.closest('.order-cta');
    if (order) { event.preventDefault(); openBasket(); }
  });
  checkoutForm.addEventListener('submit', function (event) {
    event.preventDefault();
    checkoutError.hidden = true;
    if (!lines.length) return;
    const configured = String((window.SSC_CONFIG || {}).whatsappNumber || '');
    const number = configured.replace(/\D/g, '');
    if (!/^\d{10,15}$/.test(number)) {
      checkoutError.textContent = 'WhatsApp ordering is unavailable right now. Please try again later.';
      checkoutError.hidden = false;
      return;
    }
    const url = 'https://wa.me/' + number + '?text=' + encodeURIComponent(buildMessage());
    const tab = window.open('', '_blank');
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.href = url;
    }
  });
  window.addEventListener('storage', function (event) {
    if (event.key === storageKey) { lines = loadLines(); renderBasket(); }
  });
  restoreCheckoutDetails();
  renderBasket();
  syncDeliveryFields();
}());
