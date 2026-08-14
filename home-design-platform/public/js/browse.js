const Browse = (() => {
  const state = {
    category: new Set(),
    store: new Set(),
    room: null,
    color: null,
    maxPrice: 2000,
    search: '',
  };

  function chip(label, value, group, multi) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'chip';
    el.textContent = label;
    el.dataset.value = value;
    el.addEventListener('click', () => {
      if (multi) {
        if (state[group].has(value)) {
          state[group].delete(value);
          el.classList.remove('active');
        } else {
          state[group].add(value);
          el.classList.add('active');
        }
      } else {
        const isActive = el.classList.contains('active');
        el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
        if (isActive) {
          state[group] = null;
        } else {
          el.classList.add('active');
          state[group] = value;
        }
      }
      refresh();
    });
    return el;
  }

  async function init() {
    const facets = await Api.getFacets();

    const catBox = document.getElementById('f-category');
    facets.categories.forEach((c) => catBox.appendChild(chip(cap(c), c, 'category', true)));

    const storeBox = document.getElementById('f-store');
    facets.stores.forEach((s) => storeBox.appendChild(chip(s, s, 'store', true)));

    const roomBox = document.getElementById('f-room');
    facets.roomTypes.forEach((r) => roomBox.appendChild(chip(cap(r.replace('-', ' ')), r, 'room', false)));

    const colorBox = document.getElementById('f-color');
    facets.colors.forEach((c) => {
      const el = chip('', c, 'color', false);
      const dot = document.createElement('span');
      dot.className = 'swatch-dot';
      dot.style.background = PlaceholderArt.hexFor(c);
      el.prepend(dot);
      el.append(c);
      colorBox.appendChild(el);
    });

    const priceInput = document.getElementById('f-price');
    priceInput.max = facets.priceRange.max;
    priceInput.value = facets.priceRange.max;
    state.maxPrice = facets.priceRange.max;
    document.getElementById('f-price-out').textContent = facets.priceRange.max;
    priceInput.addEventListener('input', () => {
      state.maxPrice = Number(priceInput.value);
      document.getElementById('f-price-out').textContent = priceInput.value;
      refresh();
    });

    let searchTimer;
    document.getElementById('f-search').addEventListener('input', (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = e.target.value;
        refresh();
      }, 200);
    });

    document.getElementById('f-reset').addEventListener('click', () => {
      state.category.clear();
      state.store.clear();
      state.room = null;
      state.color = null;
      state.maxPrice = facets.priceRange.max;
      state.search = '';
      document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      document.getElementById('f-search').value = '';
      priceInput.value = facets.priceRange.max;
      document.getElementById('f-price-out').textContent = facets.priceRange.max;
      refresh();
    });

    await refresh();
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  async function refresh() {
    const grid = document.getElementById('product-grid');
    const params = {
      category: [...state.category].join(','),
      store: [...state.store].join(','),
      roomType: state.room || '',
      color: state.color || '',
      maxPrice: state.maxPrice,
      q: state.search,
    };
    const { total, products } = await Api.getProducts(params);
    document.getElementById('results-count').textContent = `${total} product${total === 1 ? '' : 's'}`;
    grid.innerHTML = '';
    products.forEach((p) => grid.appendChild(card(p)));
  }

  function card(p) {
    const el = document.createElement('div');
    el.className = 'product-card';
    el.innerHTML = `
      <div class="product-thumb">${PlaceholderArt.productSvgMarkup(p.category, p.colors[0])}</div>
      <div class="product-info">
        <div class="product-store">${p.store}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-meta">
          <span class="product-price">$${p.price.toLocaleString()}</span>
          <span class="product-rating">${p.rating ? '★ ' + p.rating : ''}</span>
        </div>
        ${p.inStock ? '' : '<div class="out-of-stock">Out of stock</div>'}
      </div>`;
    el.addEventListener('click', () => window.ProductModal.open(p));
    return el;
  }

  return { init, refresh };
})();

window.Browse = Browse;
