(function () {
  'use strict';

  const menuBtn = document.getElementById('mobileMenuBtn');
  const drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      drawer.hidden = !drawer.hidden;
    });
  }

  function showToast(text) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const item = document.createElement('div');
    item.className = 'toast-item';
    item.textContent = text;
    stack.appendChild(item);
    setTimeout(() => item.remove(), 4000);
  }

  // Product modal popup
  const modal = document.getElementById('productModal');
  const modalBody = document.getElementById('modalBody');
  const modalCloseBtn = document.getElementById('modalCloseBtn');

  function closeModal() {
    if (modal) modal.hidden = true;
  }
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  async function openProductModal(productId) {
    if (!modal || !modalBody) return;
    modal.hidden = false;
    modalBody.innerHTML = '<p>در حال بارگذاری اطلاعات کارت...</p>';
    try {
      const res = await fetch('api/products.php?id=' + encodeURIComponent(productId));
      const data = await res.json();
      if (!res.ok || !data.product) throw new Error(data.error || 'خطا');
      const p = data.product;
      const imgs = p.images && p.images.length ? p.images : ['assets/images/card_square_cotton_foil_1796808585828.jpg'];

      modalBody.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'product-detail-box';
      wrap.style.border = '0';
      wrap.style.padding = '0';

      const galCol = document.createElement('div');
      const mainImg = document.createElement('img');
      mainImg.src = imgs[0];
      mainImg.alt = p.name;
      mainImg.className = 'detail-main-img';
      mainImg.style.cursor = 'zoom-in';
      mainImg.addEventListener('click', () => {
        const zoomed = mainImg.style.transform === 'scale(1.4)';
        mainImg.style.transform = zoomed ? 'scale(1)' : 'scale(1.4)';
        mainImg.style.cursor = zoomed ? 'zoom-in' : 'zoom-out';
      });
      galCol.appendChild(mainImg);

      if (imgs.length > 1) {
        const thumbRow = document.createElement('div');
        thumbRow.className = 'thumb-row';
        imgs.forEach((src) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'thumb-btn';
          const tImg = document.createElement('img');
          tImg.src = src;
          tImg.alt = p.name;
          btn.appendChild(tImg);
          btn.addEventListener('click', () => {
            mainImg.src = src;
          });
          thumbRow.appendChild(btn);
        });
        galCol.appendChild(thumbRow);
      }

      const infoCol = document.createElement('div');
      const meta = document.createElement('div');
      meta.className = 'meta-line';
      meta.textContent = p.material_name + ' · ' + p.shape_name + ' · کد ' + p.code;
      const title = document.createElement('h2');
      title.textContent = p.name;
      const price = document.createElement('p');
      price.className = 'price-large';
      price.textContent = p.price_formatted;
      const desc = document.createElement('p');
      desc.className = 'muted-text';
      desc.textContent = p.full_description || p.short_description;
      const orderLink = document.createElement('a');
      orderLink.href = 'order.php?product_id=' + encodeURIComponent(p.id);
      orderLink.className = 'btn-gold full-width';
      orderLink.textContent = 'ثبت سفارش این کارت';

      infoCol.append(meta, title, price, desc, orderLink);
      wrap.append(galCol, infoCol);
      modalBody.appendChild(wrap);
    } catch (err) {
      modalBody.textContent = 'امکان دریافت اطلاعات محصول وجود ندارد.';
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-open-product');
    if (btn) {
      const id = btn.getAttribute('data-id');
      if (id) openProductModal(id);
    }
  });

  // AJAX Gallery Search & Filter
  const galleryGrid = document.getElementById('galleryGrid');
  if (galleryGrid) {
    const qInput = document.getElementById('filterQuery');
    const shapeSel = document.getElementById('filterShape');
    const matSel = document.getElementById('filterMaterial');
    const minInput = document.getElementById('filterMinPrice');
    const maxInput = document.getElementById('filterMaxPrice');
    const sortSel = document.getElementById('filterSort');
    const resetBtn = document.getElementById('resetFiltersBtn');
    const countLabel = document.getElementById('resultsCount');
    const filterSidebar = document.getElementById('filterSidebar');
    const openDrawerBtn = document.getElementById('openFilterDrawerBtn');

    if (openDrawerBtn && filterSidebar) {
      openDrawerBtn.addEventListener('click', () => {
        filterSidebar.style.display = filterSidebar.style.display === 'block' ? '' : 'block';
      });
    }

    let timer = null;
    async function loadGallery() {
      const params = new URLSearchParams();
      if (qInput && qInput.value.trim()) params.set('q', qInput.value.trim());
      if (shapeSel && shapeSel.value !== 'all') params.set('shape', shapeSel.value);
      if (matSel && matSel.value !== 'all') params.set('material', matSel.value);
      if (minInput && minInput.value.trim()) params.set('min_price', minInput.value.trim());
      if (maxInput && maxInput.value.trim()) params.set('max_price', maxInput.value.trim());
      if (sortSel) params.set('sort', sortSel.value);

      galleryGrid.innerHTML = '<p>در حال جستجو...</p>';
      try {
        const res = await fetch('api/search.php?' + params.toString());
        const data = await res.json();
        if (countLabel) countLabel.textContent = (data.total || 0).toLocaleString('fa-IR') + ' مدل یافت شد';
        galleryGrid.innerHTML = '';
        if (!data.products || data.products.length === 0) {
          galleryGrid.innerHTML = '<div class="form-panel">هیچ کارتی با این فیلتر یافت نشد.</div>';
          return;
        }
        data.products.forEach((p) => {
          const card = document.createElement('article');
          card.className = 'product-card';

          const thumbBtn = document.createElement('button');
          thumbBtn.type = 'button';
          thumbBtn.className = 'card-thumb js-open-product';
          thumbBtn.setAttribute('data-id', p.id);
          const img = document.createElement('img');
          img.src = (p.images && p.images[0]) || 'assets/images/card_square_cotton_foil_1796808585828.jpg';
          img.alt = p.name;
          img.loading = 'lazy';
          thumbBtn.appendChild(img);

          const body = document.createElement('div');
          body.className = 'card-body';
          const meta = document.createElement('div');
          meta.className = 'meta-line';
          meta.textContent = p.material_name + ' · ' + p.shape_name + ' · ' + p.code;
          const h3 = document.createElement('h3');
          const tBtn = document.createElement('button');
          tBtn.type = 'button';
          tBtn.className = 'js-open-product';
          tBtn.setAttribute('data-id', p.id);
          tBtn.textContent = p.name;
          h3.appendChild(tBtn);

          const desc = document.createElement('p');
          desc.className = 'card-desc';
          desc.textContent = p.short_description || '';

          const footer = document.createElement('div');
          footer.className = 'card-footer';
          const pWrap = document.createElement('div');
          const strong = document.createElement('strong');
          strong.className = 'price-text';
          strong.textContent = p.price_formatted;
          pWrap.appendChild(strong);
          const dBtn = document.createElement('button');
          dBtn.type = 'button';
          dBtn.className = 'btn-outline-sm js-open-product';
          dBtn.setAttribute('data-id', p.id);
          dBtn.textContent = 'مشاهده جزئیات';
          footer.append(pWrap, dBtn);

          body.append(meta, h3, desc, footer);
          card.append(thumbBtn, body);
          galleryGrid.appendChild(card);
        });
      } catch {
        galleryGrid.innerHTML = '<div class="alert-box error">خطا در دریافت محصولات.</div>';
      }
    }

    function scheduleLoad() {
      clearTimeout(timer);
      timer = setTimeout(loadGallery, 180);
    }

    [qInput, minInput, maxInput].forEach((el) => el && el.addEventListener('input', scheduleLoad));
    [shapeSel, matSel, sortSel].forEach((el) => el && el.addEventListener('change', loadGallery));
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (qInput) qInput.value = '';
        if (shapeSel) shapeSel.value = 'all';
        if (matSel) matSel.value = 'all';
        if (minInput) minInput.value = '';
        if (maxInput) maxInput.value = '';
        if (sortSel) sortSel.value = 'newest';
        loadGallery();
      });
    }
    loadGallery();
  }

  // Order Form live total & submission
  const orderForm = document.getElementById('hiradOrderForm');
  if (orderForm) {
    const unitPrice = Number(orderForm.getAttribute('data-unit-price') || 0);
    const qtyInput = document.getElementById('ordQty');
    const summaryQty = document.getElementById('summaryQty');
    const summaryTotal = document.getElementById('summaryTotal');
    const alertBox = document.getElementById('orderAlert');

    if (qtyInput) {
      qtyInput.addEventListener('input', () => {
        const q = Math.max(0, Number(qtyInput.value) || 0);
        if (summaryQty) summaryQty.textContent = q.toLocaleString('fa-IR') + ' عدد';
        if (summaryTotal) summaryTotal.textContent = (q * unitPrice).toLocaleString('fa-IR') + ' تومان';
      });
    }

    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.hidden = true;
      const fd = new FormData(orderForm);
      const payload = Object.fromEntries(fd.entries());
      try {
        const res = await fetch('api/submit-order.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'خطا در ثبت سفارش');
        orderForm.parentElement.textContent = '';
        const box = document.createElement('div');
        box.className = 'alert-box success';
        const h2 = document.createElement('h2');
        h2.textContent = 'ثبت سفارش با موفقیت انجام شد';
        const p1 = document.createElement('p');
        p1.textContent = data.message || '';
        const p2 = document.createElement('p');
        const strong = document.createElement('strong');
        strong.textContent = 'کد پیگیری شما: ' + (data.order?.tracking_code || '');
        p2.appendChild(strong);
        const link = document.createElement('a');
        link.href = 'my-orders.php';
        link.className = 'btn-gold';
        link.textContent = 'مشاهده سفارش‌های من';
        box.append(h2, p1, p2, link);
        orderForm.parentElement.appendChild(box);
        showToast('سفارش شما با موفقیت ثبت شد.');
      } catch (err) {
        if (alertBox) {
          alertBox.hidden = false;
          alertBox.className = 'alert-box error';
          alertBox.textContent = err.message;
        }
      }
    });
  }

  // My Orders lookup
  const myOrdersForm = document.getElementById('myOrdersForm');
  if (myOrdersForm) {
    myOrdersForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const box = document.getElementById('myOrdersResult');
      const fd = new FormData(myOrdersForm);
      const res = await fetch('api/my-orders.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(fd.entries())),
      });
      const data = await res.json();
      box.textContent = '';
      if (!res.ok) {
        const errDiv = document.createElement('div');
        errDiv.className = 'alert-box error';
        errDiv.textContent = data.error || 'خطا';
        box.appendChild(errDiv);
        return;
      }
      data.orders.forEach((o) => {
        const card = document.createElement('div');
        card.className = 'summary-panel';
        card.style.marginBottom = '12px';
        card.textContent =
          'کد پیگیری: ' + o.tracking_code + ' | ' + o.product_name + ' (' + o.quantity + ' عدد) | ' + o.total_formatted + ' | وضعیت: ' + o.status_label;
        box.appendChild(card);
      });
    });
  }

  // Tracking lookup
  const trackingForm = document.getElementById('trackingForm');
  if (trackingForm) {
    trackingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const box = document.getElementById('trackingResult');
      const fd = new FormData(trackingForm);
      const params = new URLSearchParams(fd);
      const res = await fetch('api/tracking.php?' + params.toString());
      const data = await res.json();
      box.textContent = '';
      if (!res.ok) {
        const errDiv = document.createElement('div');
        errDiv.className = 'alert-box error';
        errDiv.textContent = data.error || 'یافت نشد';
        box.appendChild(errDiv);
        return;
      }
      const o = data.order;
      const panel = document.createElement('div');
      panel.className = 'summary-panel';
      panel.textContent =
        'کد پیگیری: ' + o.tracking_code + ' | وضعیت فعلی: ' + o.status_label + ' | مدل: ' + o.product_name + ' | مبلغ تخمینی: ' + o.total_formatted;
      box.appendChild(panel);
    });
  }
})();
