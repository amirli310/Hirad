(function () {
  'use strict';

  const menuBtn = document.getElementById('mobileMenuBtn');
  const drawer = document.getElementById('mobileDrawer');
  if (menuBtn && drawer) {
    const setDrawerOpen = (open) => {
      drawer.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
      menuBtn.textContent = open ? '×' : '☰';
    };
    setDrawerOpen(false);
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setDrawerOpen(drawer.hidden);
    });
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });
    document.addEventListener('click', (e) => {
      if (!drawer.hidden && !drawer.contains(e.target) && !menuBtn.contains(e.target)) {
        setDrawerOpen(false);
      }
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

  function formatOrderExtras(o) {
    if (!o) return '';
    const parts = [];
    if (Number(o.no_children) === 1 || o.no_children === true) {
      parts.push('ورود کودکان ممنوع');
    }
    if (Number(o.rsvp_notice) === 1 || o.rsvp_notice === true) {
      const phone = o.rsvp_phone ? ' (' + o.rsvp_phone + ')' : '';
      parts.push('اطلاع‌رسانی عدم حضور تا ۳ روز قبل' + phone);
    }
    return parts.join('، ');
  }

  // Favorites / Likes state (guest localStorage + server sync when logged in)
  const LIKED_KEY = 'hirad_liked_ids';
  let customerAuthenticated = false;
  let likedIds = readGuestLiked();

  function readGuestLiked() {
    try {
      const raw = window.localStorage.getItem(LIKED_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return Array.from(new Set(parsed.map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))).slice(0, 200);
    } catch {
      return [];
    }
  }

  function writeGuestLiked(ids) {
    try {
      window.localStorage.setItem(LIKED_KEY, JSON.stringify(ids.slice(0, 200)));
    } catch {
      // ignore storage errors
    }
  }

  function isProductLiked(id) {
    return likedIds.includes(Number(id));
  }

  function createHeartSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z');
    svg.appendChild(path);
    return svg;
  }

  function syncLikeButtonsUI() {
    document.querySelectorAll('.js-like-btn').forEach((btn) => {
      const id = Number(btn.getAttribute('data-id') || 0);
      const liked = isProductLiked(id);
      btn.classList.toggle('liked', liked);
      btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
      btn.setAttribute('aria-label', liked ? 'حذف از پسندیده‌ها' : 'پسندیدن کارت');
      const label = btn.querySelector('.js-like-label');
      if (label) label.textContent = liked ? 'پسندیده‌شده' : 'پسندیدن';
    });
    const favBadge = document.getElementById('favCountBadge');
    if (favBadge) {
      favBadge.hidden = likedIds.length === 0;
      favBadge.textContent = likedIds.length.toLocaleString('fa-IR');
    }
  }

  async function toggleLike(productId) {
    const id = Number(productId);
    if (!Number.isInteger(id) || id <= 0) return;
    const exists = likedIds.includes(id);
    likedIds = exists ? likedIds.filter((x) => x !== id) : [id, ...likedIds];
    writeGuestLiked(likedIds);
    syncLikeButtonsUI();
    showToast(exists ? 'کارت از پسندیده‌ها حذف شد.' : 'کارت به فهرست پسندیده‌های شما اضافه شد.');
    if (typeof window.__hiradOnFavoritesChange === 'function') {
      window.__hiradOnFavoritesChange();
    }
    if (customerAuthenticated) {
      try {
        const res = await fetch('api/favorites.php', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'toggle', product_id: id }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.favorite_ids)) {
            likedIds = data.favorite_ids.map((n) => Number(n));
            writeGuestLiked(likedIds);
            syncLikeButtonsUI();
          }
        }
      } catch {
        // keep optimistic local state
      }
    }
  }

  document.addEventListener('click', (e) => {
    const likeBtn = e.target.closest('.js-like-btn');
    if (likeBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleLike(likeBtn.getAttribute('data-id'));
    }
  });

  async function initCustomerFavorites() {
    syncLikeButtonsUI();
    try {
      const res = await fetch('api/favorites.php', { credentials: 'same-origin' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data.authenticated) return;
      customerAuthenticated = true;
      const serverIds = Array.isArray(data.favorite_ids) ? data.favorite_ids.map((n) => Number(n)) : [];
      const hasUnsynced = likedIds.some((id) => !serverIds.includes(id));
      if (hasUnsynced) {
        const syncRes = await fetch('api/favorites.php', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'sync', product_ids: likedIds }),
        });
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          if (Array.isArray(syncData.favorite_ids)) {
            likedIds = syncData.favorite_ids.map((n) => Number(n));
          }
        }
      } else {
        likedIds = serverIds;
      }
      writeGuestLiked(likedIds);
      syncLikeButtonsUI();
      if (typeof window.__hiradOnFavoritesChange === 'function') {
        window.__hiradOnFavoritesChange();
      }
    } catch {
      // ignore
    }
  }

  function buildProductCardEl(p) {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.setAttribute('data-product-id', p.id);

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'card-thumb-wrap';

    const thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'card-thumb js-open-product';
    thumbBtn.setAttribute('data-id', p.id);
    if (p.images && p.images[0]) {
      const img = document.createElement('img');
      img.src = p.images[0];
      img.alt = p.name;
      img.loading = 'lazy';
      thumbBtn.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'card-placeholder';
      const phName = document.createElement('strong');
      phName.textContent = p.name;
      const phCode = document.createElement('span');
      phCode.textContent = 'کد ' + p.code;
      ph.append(phName, phCode);
      thumbBtn.appendChild(ph);
    }

    const likeBtn = document.createElement('button');
    likeBtn.type = 'button';
    likeBtn.className = 'like-btn js-like-btn' + (isProductLiked(p.id) ? ' liked' : '');
    likeBtn.setAttribute('data-id', p.id);
    likeBtn.setAttribute('aria-pressed', isProductLiked(p.id) ? 'true' : 'false');
    likeBtn.setAttribute('aria-label', isProductLiked(p.id) ? 'حذف از پسندیده‌ها' : 'پسندیدن کارت');
    likeBtn.appendChild(createHeartSvg());
    thumbWrap.append(thumbBtn, likeBtn);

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
    card.append(thumbWrap, body);
    return card;
  }

  initCustomerFavorites();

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
      const imgs = p.images && p.images.length ? p.images : [];

      modalBody.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'product-detail-box';
      wrap.style.border = '0';
      wrap.style.padding = '0';

      const galCol = document.createElement('div');
      if (imgs.length > 0) {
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
      } else {
        const ph = document.createElement('div');
        ph.className = 'card-placeholder detail-placeholder';
        const phTitle = document.createElement('strong');
        phTitle.textContent = p.name;
        const phCode = document.createElement('span');
        phCode.textContent = 'کد ' + p.code;
        const phNote = document.createElement('small');
        phNote.textContent = 'تصویر این کارت هنوز بارگذاری نشده است';
        ph.append(phTitle, phCode, phNote);
        galCol.appendChild(ph);
      }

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
      const actionsRow = document.createElement('div');
      actionsRow.className = 'detail-actions-row';
      const orderLink = document.createElement('a');
      orderLink.href = 'order.php?product_id=' + encodeURIComponent(p.id);
      orderLink.className = 'btn-gold';
      orderLink.textContent = 'ثبت سفارش این کارت';

      const modalLikeBtn = document.createElement('button');
      modalLikeBtn.type = 'button';
      modalLikeBtn.className = 'btn-outline like-detail-btn js-like-btn' + (isProductLiked(p.id) ? ' liked' : '');
      modalLikeBtn.setAttribute('data-id', p.id);
      modalLikeBtn.setAttribute('aria-pressed', isProductLiked(p.id) ? 'true' : 'false');
      modalLikeBtn.setAttribute('aria-label', isProductLiked(p.id) ? 'حذف از پسندیده‌ها' : 'پسندیدن کارت');
      modalLikeBtn.appendChild(createHeartSvg());
      const likeLbl = document.createElement('span');
      likeLbl.className = 'js-like-label';
      likeLbl.textContent = isProductLiked(p.id) ? 'پسندیده‌شده' : 'پسندیدن';
      modalLikeBtn.appendChild(likeLbl);

      actionsRow.append(orderLink, modalLikeBtn);
      infoCol.append(meta, title, price, desc, actionsRow);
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
    const favFilterBtn = document.getElementById('filterFavBtn');
    let onlyFavorites = false;
    let lastLoadedProducts = [];

    if (openDrawerBtn && filterSidebar) {
      openDrawerBtn.addEventListener('click', () => {
        filterSidebar.style.display = filterSidebar.style.display === 'block' ? '' : 'block';
      });
    }

    function renderGalleryProducts() {
      const list = onlyFavorites
        ? lastLoadedProducts.filter((p) => isProductLiked(p.id))
        : lastLoadedProducts;
      if (countLabel) countLabel.textContent = list.length.toLocaleString('fa-IR') + ' مدل یافت شد';
      galleryGrid.innerHTML = '';
      if (list.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'form-panel';
        empty.textContent = onlyFavorites
          ? 'هنوز کارتی در لیست پسندیده‌های شما نیست. روی آیکون قلب گوشه هر کارت بزنید.'
          : 'هیچ کارتی با این فیلتر یافت نشد.';
        galleryGrid.appendChild(empty);
        return;
      }
      list.forEach((p) => {
        galleryGrid.appendChild(buildProductCardEl(p));
      });
    }

    if (favFilterBtn) {
      favFilterBtn.addEventListener('click', () => {
        onlyFavorites = !onlyFavorites;
        favFilterBtn.classList.toggle('active', onlyFavorites);
        favFilterBtn.setAttribute('aria-pressed', onlyFavorites ? 'true' : 'false');
        renderGalleryProducts();
      });
    }

    window.__hiradOnFavoritesChange = () => {
      if (onlyFavorites) renderGalleryProducts();
    };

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
        lastLoadedProducts = Array.isArray(data.products) ? data.products : [];
        renderGalleryProducts();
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
        onlyFavorites = false;
        if (favFilterBtn) {
          favFilterBtn.classList.remove('active');
          favFilterBtn.setAttribute('aria-pressed', 'false');
        }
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

    const noChildrenInput = document.getElementById('ordNoChildren');
    const rsvpNoticeInput = document.getElementById('ordRsvpNotice');
    const rsvpPhoneWrap = document.getElementById('rsvpPhoneWrap');
    const rsvpPhoneInput = document.getElementById('ordRsvpPhone');

    const syncRsvpField = () => {
      const checked = Boolean(rsvpNoticeInput && rsvpNoticeInput.checked);
      if (rsvpPhoneWrap) rsvpPhoneWrap.hidden = !checked;
      if (rsvpPhoneInput) {
        rsvpPhoneInput.required = checked;
        if (!checked) rsvpPhoneInput.value = '';
      }
    };
    if (rsvpNoticeInput) {
      rsvpNoticeInput.addEventListener('change', syncRsvpField);
      syncRsvpField();
    }

    orderForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (alertBox) alertBox.hidden = true;
      const fd = new FormData(orderForm);
      const payload = Object.fromEntries(fd.entries());
      payload.no_children = noChildrenInput && noChildrenInput.checked ? 1 : 0;
      payload.rsvp_notice = rsvpNoticeInput && rsvpNoticeInput.checked ? 1 : 0;
      payload.rsvp_phone = payload.rsvp_notice && rsvpPhoneInput ? rsvpPhoneInput.value.trim() : '';
      payload.favorite_ids = likedIds;
      try {
        const res = await fetch('api/submit-order.php', {
          method: 'POST',
          credentials: 'same-origin',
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
        box.append(h2, p1, p2);
        const extras = formatOrderExtras(data.order);
        if (extras) {
          const pExtra = document.createElement('p');
          pExtra.textContent = 'گزینه‌های اضافی چاپ: ' + extras;
          box.appendChild(pExtra);
        }
        const link = document.createElement('a');
        link.href = 'my-orders.php';
        link.className = 'btn-gold';
        link.textContent = 'مشاهده سفارش‌های من';
        box.appendChild(link);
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

  // My Orders lookup + Logout + Favorites Grid
  const myOrdersForm = document.getElementById('myOrdersForm');
  if (myOrdersForm) {
    myOrdersForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const box = document.getElementById('myOrdersResult');
      const fd = new FormData(myOrdersForm);
      const payload = Object.fromEntries(fd.entries());
      payload.favorite_ids = likedIds;
      const res = await fetch('api/my-orders.php', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
      if (Array.isArray(data.favorite_ids)) {
        likedIds = data.favorite_ids.map((n) => Number(n));
        writeGuestLiked(likedIds);
        syncLikeButtonsUI();
      }
      window.location.reload();
    });
  }

  const customerLogoutBtn = document.getElementById('customerLogoutBtn');
  if (customerLogoutBtn) {
    customerLogoutBtn.addEventListener('click', async () => {
      await fetch('api/my-orders.php', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      window.location.reload();
    });
  }

  const myFavoritesGrid = document.getElementById('myFavoritesGrid');
  if (myFavoritesGrid) {
    let cachedAllProducts = [];
    async function renderMyFavoritesGrid() {
      if (likedIds.length === 0) {
        myFavoritesGrid.textContent = '';
        const empty = document.createElement('p');
        empty.className = 'muted-text';
        empty.textContent = 'هنوز کارتی نپسندیده‌اید. در گالری روی آیکون قلب گوشه هر کارت بزنید.';
        myFavoritesGrid.appendChild(empty);
        return;
      }
      if (cachedAllProducts.length === 0) {
        try {
          const res = await fetch('api/search.php?sort=newest');
          const data = await res.json();
          cachedAllProducts = Array.isArray(data.products) ? data.products : [];
        } catch {
          myFavoritesGrid.textContent = 'خطا در دریافت کارت‌های پسندیده‌شده.';
          return;
        }
      }
      const matched = cachedAllProducts.filter((p) => isProductLiked(p.id));
      myFavoritesGrid.textContent = '';
      if (matched.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'muted-text';
        empty.textContent = 'کارت‌های پسندیده‌شده شما در حال حاضر موجود نیستند.';
        myFavoritesGrid.appendChild(empty);
        return;
      }
      matched.forEach((p) => {
        myFavoritesGrid.appendChild(buildProductCardEl(p));
      });
    }
    window.__hiradOnFavoritesChange = renderMyFavoritesGrid;
    renderMyFavoritesGrid();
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
      const extras = formatOrderExtras(o);
      panel.textContent =
        'کد پیگیری: ' + o.tracking_code + ' | وضعیت فعلی: ' + o.status_label + ' | مدل: ' + o.product_name + ' | مبلغ تخمینی: ' + o.total_formatted + (extras ? ' | گزینه‌های اضافی: ' + extras : '');
      box.appendChild(panel);
    });
  }

  // Floating Rubika & Eitaa Chat Widget
  const chatBtn = document.getElementById('floatingChatBtn');
  const chatMenu = document.getElementById('floatingChatMenu');
  const chatClose = document.getElementById('floatingChatClose');
  if (chatBtn && chatMenu) {
    function setChatOpen(open) {
      chatMenu.hidden = !open;
      chatBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    chatBtn.addEventListener('click', () => {
      setChatOpen(chatMenu.hidden);
    });
    if (chatClose) {
      chatClose.addEventListener('click', () => setChatOpen(false));
    }
  }
})();
