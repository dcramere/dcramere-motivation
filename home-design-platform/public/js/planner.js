const Planner = (() => {
  const stage = () => document.getElementById('planner-stage');
  let photoDataUrl = null;
  let placedCounter = 0;
  let selected = null;

  function init() {
    document.getElementById('p-upload').addEventListener('change', onUpload);
    document.getElementById('p-clear').addEventListener('click', clearStage);
    document.getElementById('p-export').addEventListener('click', exportComposition);
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        selected.remove();
        selected = null;
      }
    });
  }

  function onUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      photoDataUrl = reader.result;
      const s = stage();
      s.style.backgroundImage = `url(${photoDataUrl})`;
      s.classList.add('has-photo');
      const empty = document.getElementById('planner-empty');
      if (empty) empty.remove();
    };
    reader.readAsDataURL(file);
  }

  function clearStage() {
    stage().querySelectorAll('.placed-item').forEach((el) => el.remove());
    selected = null;
  }

  function addToTray(product) {
    const tray = document.getElementById('p-tray-source');
    const el = document.createElement('div');
    el.className = 'tray-item';
    el.title = `${product.name.split(' - ')[0]} (${product.color || product.colors[0]})`;
    el.draggable = true;
    el.innerHTML = PlaceholderArt.productSvgMarkup(product.category, product.color || product.colors[0]);
    el.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('application/json', JSON.stringify({
        category: product.category,
        color: product.color || product.colors[0],
        name: product.name.split(' - ')[0],
      }));
    });
    tray.appendChild(el);

    stage().addEventListener('dragover', (e) => e.preventDefault());
    stage().addEventListener('drop', onDrop);
  }

  function onDrop(e) {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    const item = JSON.parse(raw);
    const rect = stage().getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    placeItem(item, xPct, yPct);
  }

  function placeItem(item, xPct, yPct) {
    const s = stage();
    const el = document.createElement('div');
    placedCounter++;
    el.className = 'placed-item';
    el.dataset.category = item.category;
    el.dataset.color = item.color;
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    el.style.width = '15%';
    el.style.height = '15%';
    el.innerHTML = PlaceholderArt.productSvgMarkup(item.category, item.color);

    const handle = document.createElement('div');
    handle.className = 'resize-handle';
    el.appendChild(handle);

    el.addEventListener('mousedown', (e) => {
      if (e.target === handle) return;
      selectItem(el);
      startMove(e, el);
    });
    handle.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      selectItem(el);
      startResize(e, el);
    });

    s.appendChild(el);
    selectItem(el);
  }

  function selectItem(el) {
    if (selected) selected.classList.remove('selected');
    selected = el;
    el.classList.add('selected');
  }

  function startMove(e, el) {
    e.preventDefault();
    const s = stage();
    const rect = s.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startLeft = parseFloat(el.style.left);
    const startTop = parseFloat(el.style.top);

    function onMove(ev) {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      el.style.left = `${startLeft + dxPct}%`;
      el.style.top = `${startTop + dyPct}%`;
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  function startResize(e, el) {
    e.preventDefault();
    const s = stage();
    const rect = s.getBoundingClientRect();
    const startX = e.clientX;
    const startWidthPct = parseFloat(el.style.width);

    function onMove(ev) {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const next = Math.max(5, Math.min(80, startWidthPct + dxPct));
      el.style.width = `${next}%`;
      el.style.height = `${next}%`;
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  async function exportComposition() {
    const s = stage();
    const rect = s.getBoundingClientRect();
    const W = 1200;
    const H = Math.round((rect.height / rect.width) * W);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f1ede4';
    ctx.fillRect(0, 0, W, H);

    if (photoDataUrl) {
      const bg = await loadImage(photoDataUrl);
      drawCover(ctx, bg, W, H);
    }

    const items = [...s.querySelectorAll('.placed-item')];
    for (const el of items) {
      const svg = el.querySelector('svg').outerHTML;
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const img = await loadImage(url);
      const x = (parseFloat(el.style.left) / 100) * W;
      const y = (parseFloat(el.style.top) / 100) * H;
      const w = (parseFloat(el.style.width) / 100) * W;
      const h = (parseFloat(el.style.height) / 100) * H;
      ctx.drawImage(img, x, y, w, h);
      URL.revokeObjectURL(url);
    }

    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'room-arrangement.png';
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function drawCover(ctx, img, W, H) {
    const scale = Math.max(W / img.width, H / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }

  return { init, addToTray };
})();

window.Planner = Planner;
