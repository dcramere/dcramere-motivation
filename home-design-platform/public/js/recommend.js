const Recommend = (() => {
  async function init() {
    const { roomTypes } = await Api.getRoomTypes();
    const roomSelect = document.getElementById('r-room');
    roomTypes.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = r.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      roomSelect.appendChild(opt);
    });

    const { styles } = await Api.getFacets();
    const styleSelect = document.getElementById('r-style');
    styles.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s.charAt(0).toUpperCase() + s.slice(1);
      styleSelect.appendChild(opt);
    });

    const budgetInput = document.getElementById('r-budget');
    budgetInput.addEventListener('input', () => {
      document.getElementById('r-budget-out').textContent = Number(budgetInput.value).toLocaleString();
    });

    document.getElementById('recommend-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const budget = Number(budgetInput.value);
      const roomType = roomSelect.value;
      const style = styleSelect.value;
      const resultsBox = document.getElementById('recommend-results');
      resultsBox.innerHTML = '<p class="empty-state">Calculating…</p>';
      try {
        const result = await Api.recommend({ budget, roomType, style: style || undefined });
        render(result);
      } catch (err) {
        resultsBox.innerHTML = `<p class="empty-state">${err.message}</p>`;
      }
    });
  }

  function render(result) {
    const box = document.getElementById('recommend-results');
    box.innerHTML = '';

    const summary = document.createElement('div');
    summary.className = 'recommend-summary';
    summary.innerHTML = `
      <span>Total: <strong>$${result.totalPrice.toLocaleString()}</strong> of $${result.budget.toLocaleString()}</span>
      <span>${result.overBudget ? 'Over budget' : `$${result.remainingBudget.toLocaleString()} left over`}</span>`;
    box.appendChild(summary);

    if (!result.items.length) {
      box.appendChild(el('p', 'empty-state', 'No matching products found for this room and budget yet.'));
    }

    result.items.forEach((item) => box.appendChild(recItem(item)));

    if (result.skipped.length) {
      const skip = document.createElement('div');
      skip.className = 'skipped-box';
      skip.textContent = `Skipped: ${result.skipped
        .map((s) => `${s.slot.subcategory || s.slot.category} (${s.reason})`)
        .join('; ')}`;
      box.appendChild(skip);
    }

    const reasoning = document.createElement('div');
    reasoning.className = 'reasoning-box';
    reasoning.textContent = result.reasoning;
    box.appendChild(reasoning);
  }

  function recItem(item) {
    const row = document.createElement('div');
    row.className = 'rec-item';

    const thumb = document.createElement('div');
    thumb.className = 'rec-thumb';
    thumb.innerHTML = PlaceholderArt.productSvgMarkup(item.category, item.defaultColor);

    const info = document.createElement('div');
    const sizeId = `size-${item.id}`;
    const colorId = `color-${item.id}`;
    info.innerHTML = `
      <div class="product-store">${item.store}</div>
      <div class="product-name">${item.name.split(' - ')[0]}</div>
      <div class="product-meta"><span class="product-price">$${item.price.toLocaleString()}</span><span class="product-rating">${item.rating ? '★ ' + item.rating : ''}</span></div>
      <div class="rec-alt-select">
        <select id="${sizeId}">${item.sizes.map((s) => `<option>${s}</option>`).join('')}</select>
        <select id="${colorId}">${item.colors.map((c) => `<option>${c}</option>`).join('')}</select>
      </div>`;

    const actions = document.createElement('div');
    const addBtn = document.createElement('button');
    addBtn.className = 'btn-link';
    addBtn.textContent = '+ Add to Planner';
    addBtn.addEventListener('click', () => {
      const size = document.getElementById(sizeId).value;
      const color = document.getElementById(colorId).value;
      window.Planner.addToTray({ ...item, size, color });
      addBtn.textContent = 'Added ✓';
      setTimeout(() => (addBtn.textContent = '+ Add to Planner'), 1200);
    });
    actions.appendChild(addBtn);

    if (item.alternatives.length) {
      const altBtn = document.createElement('button');
      altBtn.className = 'btn-link';
      altBtn.style.display = 'block';
      altBtn.style.marginTop = '0.4rem';
      altBtn.textContent = 'View alternatives';
      altBtn.addEventListener('click', () => window.ProductModal.openAlternatives(item));
      actions.appendChild(altBtn);
    }

    row.appendChild(thumb);
    row.appendChild(info);
    row.appendChild(actions);
    return row;
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    e.className = cls;
    e.textContent = text;
    return e;
  }

  return { init };
})();

window.Recommend = Recommend;
