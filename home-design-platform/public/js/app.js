const ProductModal = (() => {
  const modal = () => document.getElementById('product-modal');
  const body = () => document.getElementById('modal-body');

  function open(p) {
    body().innerHTML = `
      <div class="product-thumb" style="max-width:220px;margin:0 auto 1rem;">${PlaceholderArt.productSvgMarkup(p.category, p.colors[0])}</div>
      <div class="product-store">${p.store}${p.storeTier ? ' · ' + p.storeTier + ' tier' : ''}</div>
      <h3 style="margin:0.2rem 0;">${p.name}</h3>
      <p class="hint">${p.description || ''}</p>
      <p><strong>$${p.price.toLocaleString()}</strong> ${p.rating ? '· ★ ' + p.rating : ''} ${p.inStock ? '' : '· <span class="out-of-stock">Out of stock</span>'}</p>
      <label class="field"><span>Size</span><select id="modal-size">${p.sizes.map((s) => `<option>${s}</option>`).join('')}</select></label>
      <label class="field"><span>Color</span><select id="modal-color">${p.colors.map((c) => `<option>${c}</option>`).join('')}</select></label>
      <button class="btn-primary" id="modal-add">+ Add to Room Planner</button>
    `;
    document.getElementById('modal-add').addEventListener('click', () => {
      const size = document.getElementById('modal-size').value;
      const color = document.getElementById('modal-color').value;
      window.Planner.addToTray({ ...p, size, color });
      switchTab('planner');
      close();
    });
    modal().classList.remove('hidden');
  }

  function openAlternatives(item) {
    body().innerHTML = `<h3 style="margin-top:0;">Alternatives for ${item.name.split(' - ')[0]}</h3>`;
    const list = document.createElement('div');
    item.alternatives.forEach((alt) => {
      const row = document.createElement('div');
      row.className = 'rec-item';
      row.innerHTML = `
        <div class="rec-thumb">${PlaceholderArt.productSvgMarkup(item.category, alt.colors[0])}</div>
        <div>
          <div class="product-store">${alt.store}</div>
          <div class="product-name">${alt.name.split(' - ')[0]}</div>
          <div class="product-meta"><span class="product-price">$${alt.price.toLocaleString()}</span><span class="product-rating">${alt.rating ? '★ ' + alt.rating : ''}</span></div>
        </div>`;
      const btn = document.createElement('button');
      btn.className = 'btn-link';
      btn.textContent = '+ Add to Planner';
      btn.addEventListener('click', () => {
        window.Planner.addToTray({ category: item.category, name: alt.name, colors: alt.colors, color: alt.colors[0] });
        switchTab('planner');
        close();
      });
      row.appendChild(btn);
      list.appendChild(row);
    });
    body().appendChild(list);
    modal().classList.remove('hidden');
  }

  function close() {
    modal().classList.add('hidden');
  }

  document.getElementById('modal-close').addEventListener('click', close);
  modal().addEventListener('click', (e) => { if (e.target === modal()) close(); });

  return { open, close, openAlternatives };
})();
window.ProductModal = ProductModal;

function switchTab(name) {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === name;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', active);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${name}`);
  });
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

(async function boot() {
  await Browse.init();
  await Recommend.init();
  Planner.init();
})();
