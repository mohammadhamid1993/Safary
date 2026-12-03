/* ==========================================================================
   سفاري | SAFARI — منطق تطبيق الهاتف: المفضلة، المشاركة، الخرائط، والبنر المخصص
   ========================================================================== */
(function () {
  "use strict";

  var FAVORITES_KEY = "safari_favorites_v1";
  var CART_KEY = "safari_cart_v1";
  var ADMIN_DATA_KEY = "safari_menu_data_v1";
  var DEFAULT_WHATSAPP = "07726151606";
  var DEFAULT_DELIVERY_FEE = 2000;
  var DEFAULT_LOGO_SVG =
    '<svg width="24" height="24" viewBox="0 0 32 32" fill="none">' +
    '<path d="M16 4C11.5 4 8 7.4 8 11.8C8 14.5 9.4 16.8 11.4 18.2L10.5 26H21.5L20.6 18.2C22.6 16.8 24 14.5 24 11.8C24 7.4 20.5 4 16 4Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M12.5 11.5C12.5 9.6 14.1 8 16 8C17.9 8 19.5 9.6 19.5 11.5C19.5 13.4 16 15.8 16 15.8C16 15.8 12.5 13.4 12.5 11.5Z" fill="currentColor"/>' +
    '<path d="M8.5 26H23.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
    "</svg>";

  var state = {
    data: null,
    activeView: "menu",
    selectedCategoryId: "all",
    searchQuery: "",
    activeMeal: null,
    spotlightIndex: 0,
    spotlightTimer: null,
    favorites: [],
    cart: [],
    orderType: "dinein",
    toastTimer: null
  };

  var revealObserver = null;

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  var CACHE_KEY = "safari_menu_cache_v1";

  function sortByOrder(list) {
    return (list || [])
      .map(function (item, idx) {
        return { item: item, idx: idx };
      })
      .sort(function (a, b) {
        var oa = typeof a.item.order === "number" ? a.item.order : a.idx + 1;
        var ob = typeof b.item.order === "number" ? b.item.order : b.idx + 1;
        return oa !== ob ? oa - ob : a.idx - b.idx;
      })
      .map(function (entry) {
        return entry.item;
      });
  }

  function isValidMenuData(obj) {
    return Boolean(
      obj &&
        typeof obj === "object" &&
        obj.restaurant &&
        typeof obj.restaurant === "object" &&
        Array.isArray(obj.categories) &&
        Array.isArray(obj.meals)
    );
  }

  function prepareMenuData(obj) {
    var cloned = cloneData(obj);
    if (!cloned.restaurant) cloned.restaurant = {};
    if (!String(cloned.restaurant.whatsapp || "").trim()) {
      cloned.restaurant.whatsapp = DEFAULT_WHATSAPP;
    }
    var feeNum = Number(cloned.restaurant.deliveryFee);
    if (cloned.restaurant.deliveryFee === undefined || cloned.restaurant.deliveryFee === null || cloned.restaurant.deliveryFee === "" || isNaN(feeNum) || feeNum < 0) {
      cloned.restaurant.deliveryFee = DEFAULT_DELIVERY_FEE;
    } else {
      cloned.restaurant.deliveryFee = feeNum;
    }
    cloned.categories = sortByOrder(cloned.categories);
    cloned.meals = sortByOrder(cloned.meals);
    return cloned;
  }

  function loadAdminSavedMenuData() {
    try {
      var raw = localStorage.getItem(ADMIN_DATA_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (isValidMenuData(parsed)) {
          return prepareMenuData(parsed);
        }
      }
    } catch (e) {}
    return null;
  }

  function loadFallbackMenuData() {
    var adminSaved = loadAdminSavedMenuData();
    if (adminSaved) return adminSaved;

    try {
      var cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        var parsedCache = JSON.parse(cached);
        if (isValidMenuData(parsedCache)) {
          return prepareMenuData(parsedCache);
        }
      }
    } catch (e) {}
    return prepareMenuData(window.SAFARI_DEFAULT_DATA);
  }

  function loadMenuDataAsync() {
    var adminSaved = loadAdminSavedMenuData();
    if (adminSaved) {
      return Promise.resolve(adminSaved);
    }

    if (!/^https?:/i.test(window.location.protocol) || typeof fetch !== "function") {
      return Promise.resolve(loadFallbackMenuData());
    }

    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timeoutId = controller
      ? setTimeout(function () {
          controller.abort();
        }, 4000)
      : null;

    return fetch("./menu.json", {
      method: "GET",
      cache: "no-store",
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (!isValidMenuData(json)) throw new Error("Invalid menu.json schema");
        var prepared = prepareMenuData(json);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(prepared));
        } catch (e) {}
        return prepared;
      })
      .catch(function () {
        return loadFallbackMenuData();
      })
      .finally(function () {
        if (timeoutId) clearTimeout(timeoutId);
      });
  }

  function getUiText(key, fallback) {
    var ui = (state.data && state.data.restaurant && state.data.restaurant.uiTexts) || {};
    return typeof ui[key] === "string" && ui[key].trim() !== "" ? ui[key] : fallback;
  }

  function loadFavorites() {
    try {
      var raw = localStorage.getItem(FAVORITES_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(state.favorites));
    } catch (e) {}
  }

  function isFavorite(mealId) {
    return state.favorites.indexOf(mealId) !== -1;
  }

  function toggleFavorite(mealId) {
    var idx = state.favorites.indexOf(mealId);
    if (idx === -1) {
      state.favorites.push(mealId);
    } else {
      state.favorites.splice(idx, 1);
    }
    saveFavorites();
    updateFavoriteBadge();
    syncFavoriteButtons(mealId);
    if (state.activeView === "favorites") {
      renderFavorites();
    }
  }

  function updateFavoriteBadge() {
    var badge = document.getElementById("tab-fav-count");
    if (!badge) return;
    var visibleIds = getVisibleMeals().map(function (m) {
      return m.id;
    });
    var activeCount = state.favorites.filter(function (id) {
      return visibleIds.indexOf(id) !== -1;
    }).length;
    badge.textContent = activeCount;
    badge.classList.toggle("is-visible", activeCount > 0);
  }

  function syncFavoriteButtons(mealId) {
    var liked = isFavorite(mealId);
    document.querySelectorAll('.fav-heart-btn[data-meal-id="' + mealId + '"]').forEach(function (btn) {
      btn.classList.toggle("is-liked", liked);
      btn.setAttribute("aria-pressed", liked ? "true" : "false");
    });

    if (state.activeMeal && state.activeMeal.id === mealId) {
      var modalFavBtn = document.getElementById("modal-fav-btn");
      var modalFavLabel = document.getElementById("modal-fav-label");
      if (modalFavBtn) modalFavBtn.classList.toggle("is-liked", liked);
      if (modalFavLabel) {
        modalFavLabel.textContent = liked
          ? getUiText("favSavedLabel", "في المفضلة")
          : getUiText("favAddLabel", "إضافة للمفضلة");
      }
    }
  }

  function showAppToast(msg) {
    var el = document.getElementById("app-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 2600);
  }

  function formatPrice(value) {
    return (Number(value) || 0).toLocaleString("en-US");
  }

  function sanitizePhoneForTel(phone) {
    return String(phone || "").replace(/[^\d+]/g, "");
  }

  function formatWhatsappIntl(phone) {
    var digits = String(phone || DEFAULT_WHATSAPP).replace(/\D/g, "");
    if (!digits) digits = DEFAULT_WHATSAPP;
    if (digits.indexOf("00") === 0) {
      digits = digits.slice(2);
    }
    if (digits.indexOf("0") === 0) {
      digits = "964" + digits.slice(1);
    } else if (/^7\d{9}$/.test(digits)) {
      digits = "964" + digits;
    }
    return digits;
  }

  function getDeliveryFee() {
    var r = (state.data && state.data.restaurant) || {};
    var fee = Number(r.deliveryFee);
    return !isNaN(fee) && fee >= 0 ? fee : DEFAULT_DELIVERY_FEE;
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem(CART_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          return arr.filter(function (entry) {
            return entry && typeof entry.mealId === "string" && Number(entry.qty) > 0;
          });
        }
      }
    } catch (e) {}
    return [];
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch (e) {}
  }

  function getCartQty(mealId) {
    var found = state.cart.find(function (item) {
      return item.mealId === mealId;
    });
    return found ? found.qty : 0;
  }

  function getResolvedCartItems() {
    var visible = getVisibleMeals();
    var result = [];
    state.cart.forEach(function (entry) {
      var meal = visible.find(function (m) {
        return m.id === entry.mealId;
      });
      if (meal && entry.qty > 0) {
        result.push({ meal: meal, qty: entry.qty });
      }
    });
    return result;
  }

  function getCartTotalCount() {
    return getResolvedCartItems().reduce(function (sum, item) {
      return sum + item.qty;
    }, 0);
  }

  function updateCartBadge() {
    var badge = document.getElementById("tab-cart-count");
    if (!badge) return;
    var count = getCartTotalCount();
    badge.textContent = count;
    badge.classList.toggle("is-visible", count > 0);
  }

  function syncModalCartButton(mealId) {
    if (!state.activeMeal || state.activeMeal.id !== mealId) return;
    var label = document.getElementById("modal-add-cart-label");
    if (!label) return;
    var qty = getCartQty(mealId);
    label.textContent = qty > 0 ? "في السلة (" + qty + ") • +1" : "أضف للسلة";
  }

  function fillMealCartSlot(slot, mealId) {
    if (!slot) return;
    var qty = getCartQty(mealId);
    slot.innerHTML = "";

    if (qty <= 0) {
      var addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "meal-add-btn";
      addBtn.innerHTML =
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M5 12h14"/><path d="M12 5v14"/>' +
        "</svg>" +
        "<span>أضف للسلة</span>";
      addBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        addToCart(mealId, 1);
        showAppToast("تمت الإضافة إلى السلة");
      });
      slot.appendChild(addBtn);
      return;
    }

    var stepper = document.createElement("div");
    stepper.className = "meal-qty-stepper";

    var minusBtn = document.createElement("button");
    minusBtn.type = "button";
    minusBtn.setAttribute("aria-label", "إنقاص الكمية");
    minusBtn.textContent = "−";
    minusBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      addToCart(mealId, -1);
    });

    var countSpan = document.createElement("span");
    countSpan.className = "tabular-nums";
    countSpan.textContent = String(qty);

    var plusBtn = document.createElement("button");
    plusBtn.type = "button";
    plusBtn.setAttribute("aria-label", "زيادة الكمية");
    plusBtn.textContent = "+";
    plusBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      addToCart(mealId, 1);
    });

    stepper.appendChild(plusBtn);
    stepper.appendChild(countSpan);
    stepper.appendChild(minusBtn);
    slot.appendChild(stepper);
  }

  function syncMealCardCartSlots(mealId) {
    document.querySelectorAll('.meal-cart-slot[data-meal-id="' + mealId + '"]').forEach(function (slot) {
      fillMealCartSlot(slot, mealId);
    });
  }

  function syncAllCardCartSlots() {
    document.querySelectorAll(".meal-cart-slot[data-meal-id]").forEach(function (slot) {
      fillMealCartSlot(slot, slot.getAttribute("data-meal-id"));
    });
  }

  function addToCart(mealId, delta) {
    var idx = state.cart.findIndex(function (item) {
      return item.mealId === mealId;
    });
    if (idx === -1 && delta > 0) {
      state.cart.push({ mealId: mealId, qty: delta });
    } else if (idx !== -1) {
      state.cart[idx].qty += delta;
      if (state.cart[idx].qty <= 0) {
        state.cart.splice(idx, 1);
      }
    }
    saveCart();
    updateCartBadge();
    syncMealCardCartSlots(mealId);
    syncModalCartButton(mealId);
    if (state.activeView === "cart") {
      renderCart();
    }
  }

  function clearCart(silent) {
    state.cart = [];
    saveCart();
    updateCartBadge();
    syncAllCardCartSlots();
    if (state.activeMeal) {
      syncModalCartButton(state.activeMeal.id);
    }
    var phoneErr = document.getElementById("cart-phone-error");
    var addrErr = document.getElementById("cart-address-error");
    var phoneIn = document.getElementById("cart-phone-input");
    var addrIn = document.getElementById("cart-address-input");
    var tableIn = document.getElementById("cart-table-input");
    var pickupIn = document.getElementById("cart-pickup-input");
    var notesIn = document.getElementById("cart-notes-input");
    if (phoneErr) phoneErr.textContent = "";
    if (addrErr) addrErr.textContent = "";
    if (phoneIn) phoneIn.classList.remove("is-invalid");
    if (addrIn) addrIn.classList.remove("is-invalid");
    if (tableIn) tableIn.value = "";
    if (pickupIn) pickupIn.value = "";
    if (notesIn) notesIn.value = "";
    renderCart();
    if (!silent) {
      showAppToast("تم إفراغ السلة");
    }
  }

  function buildInstagramUrl(val) {
    var raw = String(val || "").trim();
    if (!raw) return "https://www.instagram.com/";
    if (/^https?:\/\//i.test(raw)) return raw;
    return "https://www.instagram.com/" + raw.replace(/^@/, "") + "/";
  }

  function buildOpenStreetMapUrl(mapUrl, address) {
    var raw = String(mapUrl || "").trim();
    if (/^https?:\/\//i.test(raw)) return raw;
    return "https://www.openstreetmap.org/search?query=" + encodeURIComponent(address || "");
  }

  function normalizeArabic(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .trim();
  }

  function createFallbackEl(label) {
    var div = document.createElement("div");
    div.className = "img-fallback";
    div.textContent = label || "سفاري";
    return div;
  }

  function createSafeImage(src, alt, fallbackLabel, eager) {
    var img = document.createElement("img");
    img.src = src || "";
    img.alt = alt || "";
    img.loading = eager ? "eager" : "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", function () {
      if (img.parentNode) {
        img.parentNode.replaceChild(createFallbackEl(fallbackLabel || alt), img);
      }
    });
    return img;
  }

  function getVisibleMeals() {
    return (state.data.meals || []).filter(function (m) {
      return m.visible !== false;
    });
  }

  function getFilteredMeals() {
    var visible = getVisibleMeals();
    var query = normalizeArabic(state.searchQuery);
    return visible.filter(function (meal) {
      var matchesCat =
        state.selectedCategoryId === "all" || meal.categoryId === state.selectedCategoryId;
      if (!matchesCat) return false;
      if (!query) return true;
      return normalizeArabic(meal.name + " " + meal.description).indexOf(query) !== -1;
    });
  }

  function getCategoryName(catId) {
    var found = (state.data.categories || []).find(function (c) {
      return c.id === catId;
    });
    return found ? found.name : "";
  }

  function renderLogoSlot(container, logoSrc, name, sizePx) {
    if (!container) return;
    container.innerHTML = "";
    if (logoSrc) {
      container.appendChild(createSafeImage(logoSrc, name, name, true));
    } else {
      container.innerHTML = DEFAULT_LOGO_SVG.replace(/width="24" height="24"/, 'width="' + sizePx + '" height="' + sizePx + '"');
    }
  }

  function renderRestaurantInfo() {
    var r = state.data.restaurant;
    var displayName = r.nameAr + " | " + r.nameEn;
    var telHref = "tel:" + sanitizePhoneForTel(r.phone);

    document.title = displayName;
    document.getElementById("header-brand-name").textContent = displayName;
    document.getElementById("header-call-btn").href = telHref;

    /* الشعار القابل للتعديل */
    renderLogoSlot(document.getElementById("header-logo-wrap"), r.logoImage, displayName, 22);
    renderLogoSlot(document.getElementById("profile-logo-wrap"), r.logoImage, displayName, 36);

    /* الخلفية القابلة للتعديل (لون + صورة اختيارية) */
    var shell = document.getElementById("app-shell");
    var bgColor = r.bgColor || "#FAF5EE";
    document.documentElement.style.setProperty("--bg-cream", bgColor);
    if (shell) {
      if (r.bgImage && !/[\s"'();<>\\]/.test(String(r.bgImage))) {
        shell.style.backgroundImage =
          "linear-gradient(rgba(250, 245, 238, 0.84), rgba(250, 245, 238, 0.88)), url('" + r.bgImage + "')";
        shell.style.backgroundSize = "cover";
        shell.style.backgroundPosition = "center";
        shell.style.backgroundAttachment = "fixed";
      } else {
        shell.style.backgroundImage = "";
        shell.style.backgroundColor = bgColor;
      }
    }

    /* النصوص القابلة للتعديل */
    var searchInput = document.getElementById("meal-search-input");
    if (searchInput) searchInput.placeholder = getUiText("searchPlaceholder", "ابحث في المنيو...");
    document.getElementById("tab-label-menu").textContent = getUiText("tabMenuLabel", "المنيو");
    document.getElementById("tab-label-fav").textContent = getUiText("tabFavLabel", "المفضلة");
    var cartTabLabel = document.getElementById("tab-label-cart");
    if (cartTabLabel) cartTabLabel.textContent = getUiText("tabCartLabel", "السلة");
    document.getElementById("tab-label-info").textContent = getUiText("tabInfoLabel", "المطعم");
    document.getElementById("fav-page-title").textContent = getUiText("favPageTitle", "وجباتي المفضلة");
    document.getElementById("info-call-title").textContent = getUiText("callBtnTitle", "اتصال مباشر");
    document.getElementById("info-ig-title").textContent = getUiText("igBtnTitle", "إنستغرام");
    document.getElementById("info-address-label").textContent = getUiText("addressLabel", "الموقع (اضغط للفتح على الخريطة)");
    document.getElementById("info-hours-label").textContent = getUiText("hoursLabel", "ساعات العمل");
    document.getElementById("info-service-label").textContent = getUiText("serviceLabel", "الضيافة والخدمة");
    document.getElementById("modal-share-label").textContent = getUiText("shareBtnLabel", "مشاركة");
    document.getElementById("modal-done-btn").textContent = getUiText("doneBtnLabel", "تم");

    document.getElementById("info-hero-img").src = r.heroImage;
    document.getElementById("info-rest-name").textContent = displayName;
    document.getElementById("info-rest-tagline").textContent = r.tagline;
    document.getElementById("info-address").textContent = r.address;
    document.getElementById("info-address-link").href = buildOpenStreetMapUrl(r.mapUrl, r.address);
    document.getElementById("info-hours").textContent = r.workingHours;
    document.getElementById("info-delivery").textContent = r.deliveryInfo;
    document.getElementById("info-phone-row").href = telHref;
    document.getElementById("info-phone").textContent = r.phone;

    var igRaw = String(r.instagram || "").trim();
    document.getElementById("info-instagram-btn").href = buildInstagramUrl(igRaw);
    document.getElementById("info-instagram-handle").textContent =
      /^https?:\/\//i.test(igRaw) ? "صفحة إنستغرام" : "@" + igRaw.replace(/^@/, "");
  }

  /* ==========================================================================
     1. البنر الإعلاني المتحرك (يقرأ الوجبات المختارة من لوحة التحكم)
     ========================================================================== */
  function getSpotlightMeals() {
    var visible = getVisibleMeals();
    var chosen = visible.filter(function (m) {
      return m.featured === true;
    });
    if (chosen.length > 0) return chosen;

    var fallback = [];
    var seenCats = {};
    visible.forEach(function (m) {
      if (!seenCats[m.categoryId] && fallback.length < 6) {
        seenCats[m.categoryId] = true;
        fallback.push(m);
      }
    });
    return fallback.length ? fallback : visible.slice(0, 6);
  }

  function renderSpotlight() {
    var stage = document.getElementById("spotlight-stage");
    var track = document.getElementById("spotlight-track");
    var dots = document.getElementById("spotlight-dots");
    if (!track || !dots) return;

    var items = getSpotlightMeals();
    if (!items.length) {
      if (stage) stage.style.display = "none";
      return;
    }
    if (stage) stage.style.display = "";
    if (state.spotlightIndex >= items.length) state.spotlightIndex = 0;

    track.innerHTML = "";
    dots.innerHTML = "";

    var currency = getUiText("currencyLabel", "د.ع");

    items.forEach(function (meal, idx) {
      var slide = document.createElement("div");
      slide.className = "spotlight-slide";
      slide.appendChild(createSafeImage(meal.image, meal.name, meal.name, true));

      var cap = document.createElement("div");
      cap.className = "spotlight-caption";
      cap.innerHTML =
        "<strong></strong>" +
        '<span class="spotlight-price tabular-nums">' +
        formatPrice(meal.price) +
        " " +
        currency +
        "</span>";
      cap.querySelector("strong").textContent = meal.name;
      slide.appendChild(cap);

      slide.addEventListener("click", function () {
        if (idx === state.spotlightIndex) {
          openMealModal(meal);
        } else {
          state.spotlightIndex = idx;
          updateSpotlightClasses(items.length);
          restartSpotlightTimer();
        }
      });

      track.appendChild(slide);

      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "spotlight-dot";
      dot.setAttribute("aria-label", meal.name);
      dot.addEventListener("click", function () {
        state.spotlightIndex = idx;
        updateSpotlightClasses(items.length);
        restartSpotlightTimer();
      });
      dots.appendChild(dot);
    });

    updateSpotlightClasses(items.length);
    initSpotlightSwipe(track, items.length);
    restartSpotlightTimer();
  }

  function updateSpotlightClasses(total) {
    var slides = document.querySelectorAll("#spotlight-track .spotlight-slide");
    var dots = document.querySelectorAll("#spotlight-dots .spotlight-dot");
    var curr = state.spotlightIndex;
    var prev = (curr - 1 + total) % total;
    var next = (curr + 1) % total;

    slides.forEach(function (s, i) {
      s.classList.remove("is-center", "is-prev", "is-next", "is-hidden");
      if (i === curr) s.classList.add("is-center");
      else if (total > 1 && i === prev) s.classList.add("is-prev");
      else if (total > 1 && i === next) s.classList.add("is-next");
      else s.classList.add("is-hidden");
    });

    dots.forEach(function (d, i) {
      d.classList.toggle("is-active", i === curr);
    });
  }

  function restartSpotlightTimer() {
    if (state.spotlightTimer) clearInterval(state.spotlightTimer);
    var total = document.querySelectorAll("#spotlight-track .spotlight-slide").length;
    if (total <= 1) return;
    state.spotlightTimer = setInterval(function () {
      if (state.activeView !== "menu" || state.activeMeal) return;
      state.spotlightIndex = (state.spotlightIndex + 1) % total;
      updateSpotlightClasses(total);
    }, 3400);
  }

  function initSpotlightSwipe(track, total) {
    var startX = 0;
    track.addEventListener(
      "touchstart",
      function (e) {
        if (e.touches && e.touches.length) startX = e.touches[0].clientX;
      },
      { passive: true }
    );
    track.addEventListener(
      "touchend",
      function (e) {
        if (!e.changedTouches || !e.changedTouches.length || total <= 1) return;
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 36) {
          state.spotlightIndex =
            dx < 0
              ? (state.spotlightIndex - 1 + total) % total
              : (state.spotlightIndex + 1) % total;
          updateSpotlightClasses(total);
          restartSpotlightTimer();
        }
      },
      { passive: true }
    );
  }

  /* ==========================================================================
     2. التصنيفات وبناء بطاقة الوجبة مع المفضلة
     ========================================================================== */
  function renderCategories() {
    var rail = document.getElementById("categories-grid");
    if (!rail) return;
    rail.innerHTML = "";

    function makeChip(id, name, image) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-chip" + (state.selectedCategoryId === id ? " is-active" : "");
      btn.addEventListener("click", function () {
        state.selectedCategoryId = id;
        renderCategories();
        renderMeals(true);
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      });

      var imgBox = document.createElement("div");
      imgBox.className = "cat-chip-img";
      imgBox.appendChild(createSafeImage(image, name, name, true));

      var label = document.createElement("span");
      label.className = "cat-chip-name";
      label.textContent = name;

      btn.appendChild(imgBox);
      btn.appendChild(label);
      return btn;
    }

    rail.appendChild(
      makeChip("all", getUiText("allCategoryLabel", "الكل"), state.data.restaurant.heroImage)
    );
    (state.data.categories || []).forEach(function (cat) {
      rail.appendChild(makeChip(cat.id, cat.name, cat.image));
    });
  }

  function buildMealCard(meal, index, instantReveal) {
    var card = document.createElement("article");
    card.className = "meal-card" + (instantReveal ? " is-revealed" : "");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.style.transitionDelay = Math.min((index % 8) * 40, 240) + "ms";

    card.addEventListener("click", function () {
      openMealModal(meal);
    });
    card.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        openMealModal(meal);
      }
    });

    var photo = document.createElement("div");
    photo.className = "meal-photo";
    photo.appendChild(createSafeImage(meal.image, meal.name, meal.name, index < 6));

    var favBtn = document.createElement("button");
    favBtn.type = "button";
    var liked = isFavorite(meal.id);
    favBtn.className = "fav-heart-btn" + (liked ? " is-liked" : "");
    favBtn.setAttribute("data-meal-id", meal.id);
    favBtn.setAttribute("aria-label", "إضافة للمفضلة");
    favBtn.setAttribute("aria-pressed", liked ? "true" : "false");
    favBtn.innerHTML =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' +
      "</svg>";
    favBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleFavorite(meal.id);
    });
    photo.appendChild(favBtn);

    var info = document.createElement("div");
    info.className = "meal-info";

    var name = document.createElement("h3");
    name.className = "meal-name";
    name.textContent = meal.name;

    var price = document.createElement("div");
    price.className = "meal-price tabular-nums";
    price.innerHTML =
      formatPrice(meal.price) + "<span>" + getUiText("currencyLabel", "د.ع") + "</span>";

    var cartSlot = document.createElement("div");
    cartSlot.className = "meal-cart-slot";
    cartSlot.setAttribute("data-meal-id", meal.id);
    fillMealCartSlot(cartSlot, meal.id);

    info.appendChild(name);
    info.appendChild(price);
    info.appendChild(cartSlot);
    card.appendChild(photo);
    card.appendChild(info);
    return card;
  }

  function setupRevealObserver() {
    if (revealObserver) revealObserver.disconnect();
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".meal-card").forEach(function (c) {
        c.classList.add("is-revealed");
      });
      return;
    }

    revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -18px 0px" }
    );

    document.querySelectorAll("#meals-grid .meal-card").forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  function renderMeals(cascadeNow) {
    var grid = document.getElementById("meals-grid");
    var titleEl = document.getElementById("menu-section-title");
    if (!grid) return;

    var meals = getFilteredMeals();
    if (titleEl) {
      titleEl.textContent =
        state.selectedCategoryId === "all"
          ? getUiText("allCategoryLabel", "الكل")
          : getCategoryName(state.selectedCategoryId);
    }

    grid.innerHTML = "";

    if (meals.length === 0) {
      var empty = document.createElement("div");
      empty.className = "empty-box";
      empty.innerHTML = "<p>لا توجد نتائج مطابقة</p>";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "empty-reset-btn";
      btn.textContent = getUiText("allCategoryLabel", "الكل");
      btn.addEventListener("click", function () {
        state.selectedCategoryId = "all";
        state.searchQuery = "";
        document.getElementById("meal-search-input").value = "";
        document.getElementById("meal-search-clear").classList.remove("is-visible");
        renderCategories();
        renderMeals(true);
      });
      empty.appendChild(btn);
      grid.appendChild(empty);
      return;
    }

    meals.forEach(function (meal, index) {
      var card = buildMealCard(meal, index, false);
      grid.appendChild(card);

      if (cascadeNow && index < 8) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            card.classList.add("is-revealed");
          });
        });
      }
    });

    setupRevealObserver();
  }

  /* ==========================================================================
     3. شاشة المفضلة
     ========================================================================== */
  function renderFavorites() {
    var grid = document.getElementById("favorites-grid");
    if (!grid) return;
    grid.innerHTML = "";

    var favMeals = getVisibleMeals().filter(function (m) {
      return isFavorite(m.id);
    });

    if (favMeals.length === 0) {
      var empty = document.createElement("div");
      empty.className = "empty-box";
      empty.innerHTML = "<p></p>";
      empty.querySelector("p").textContent = getUiText("favEmptyText", "قائمة المفضلة فارغة حالياً");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "empty-reset-btn";
      btn.textContent = getUiText("tabMenuLabel", "المنيو");
      btn.addEventListener("click", function () {
        switchAppView("menu");
      });
      empty.appendChild(btn);
      grid.appendChild(empty);
      return;
    }

    favMeals.forEach(function (meal, idx) {
      grid.appendChild(buildMealCard(meal, idx, true));
    });
  }

  /* ==========================================================================
     4. مشاركة الوجبة (Web Share API + نسخ للذاكرة كبديل)
     ========================================================================== */
  function shareActiveMeal() {
    var meal = state.activeMeal;
    if (!meal) return;

    var r = state.data.restaurant;
    var currency = getUiText("currencyLabel", "د.ع");
    var shareUrl = window.location.href.split("#")[0] + "#meal=" + encodeURIComponent(meal.id);
    var shareText =
      meal.name +
      " — " +
      formatPrice(meal.price) +
      " " +
      currency +
      "\n" +
      meal.description +
      "\n" +
      r.nameAr +
      " | " +
      r.nameEn;

    if (navigator.share && /^https?:/i.test(window.location.protocol)) {
      navigator
        .share({
          title: meal.name + " - " + r.nameAr,
          text: shareText,
          url: shareUrl
        })
        .catch(function () {});
      return;
    }

    var fullCopy = shareText + "\n" + shareUrl;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(fullCopy)
        .then(function () {
          showAppToast("تم نسخ تفاصيل ورابط الوجبة للمشاركة");
        })
        .catch(function () {
          fallbackCopy(fullCopy);
        });
    } else {
      fallbackCopy(fullCopy);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showAppToast("تم نسخ تفاصيل الوجبة للمشاركة");
    } catch (e) {
      showAppToast("تعذر النسخ التلقائي");
    }
    document.body.removeChild(ta);
  }

  /* ==========================================================================
     3B. شاشة السلة وإتمام الطلب على واتساب
     ========================================================================== */
  function setOrderType(type) {
    if (type === "delivery" || type === "takeaway") {
      state.orderType = type;
    } else {
      state.orderType = "dinein";
    }
    var isDineIn = state.orderType === "dinein";
    var isTakeaway = state.orderType === "takeaway";
    var isDelivery = state.orderType === "delivery";

    var dineBtn = document.getElementById("order-type-dinein");
    var takeBtn = document.getElementById("order-type-takeaway");
    var delBtn = document.getElementById("order-type-delivery");
    if (dineBtn) {
      dineBtn.classList.toggle("is-active", isDineIn);
      dineBtn.setAttribute("aria-pressed", isDineIn ? "true" : "false");
    }
    if (takeBtn) {
      takeBtn.classList.toggle("is-active", isTakeaway);
      takeBtn.setAttribute("aria-pressed", isTakeaway ? "true" : "false");
    }
    if (delBtn) {
      delBtn.classList.toggle("is-active", isDelivery);
      delBtn.setAttribute("aria-pressed", isDelivery ? "true" : "false");
    }

    var tableGroup = document.getElementById("cart-table-group");
    var pickupGroup = document.getElementById("cart-pickup-group");
    var phoneGroup = document.getElementById("cart-phone-group");
    var addressGroup = document.getElementById("cart-address-group");
    var hintEl = document.getElementById("order-type-hint");
    var currency = getUiText("currencyLabel", "د.ع");

    if (tableGroup) tableGroup.hidden = !isDineIn;
    if (pickupGroup) pickupGroup.hidden = !isTakeaway;
    if (phoneGroup) phoneGroup.hidden = !isDelivery;
    if (addressGroup) addressGroup.hidden = !isDelivery;

    if (!isDelivery) {
      var phoneErr = document.getElementById("cart-phone-error");
      var addrErr = document.getElementById("cart-address-error");
      var phoneIn = document.getElementById("cart-phone-input");
      var addrIn = document.getElementById("cart-address-input");
      if (phoneErr) phoneErr.textContent = "";
      if (addrErr) addrErr.textContent = "";
      if (phoneIn) phoneIn.classList.remove("is-invalid");
      if (addrIn) addrIn.classList.remove("is-invalid");
    }

    if (hintEl) {
      if (isDelivery) {
        hintEl.textContent =
          "تُضاف أجور التوصيل (" + formatPrice(getDeliveryFee()) + " " + currency + ") مع إدخال رقم الهاتف والعنوان";
      } else if (isTakeaway) {
        hintEl.textContent = "استلام الطلب سفري من المطعم مباشرة بدون رسوم توصيل";
      } else {
        hintEl.textContent = "الطلب داخل الصالة لا يتطلب رقم هاتف وبدون رسوم توصيل";
      }
    }

    updateCartSummary();
  }

  function updateCartSummary() {
    var items = getResolvedCartItems();
    var currency = getUiText("currencyLabel", "د.ع");
    var subtotal = items.reduce(function (sum, item) {
      return sum + (Number(item.meal.price) || 0) * item.qty;
    }, 0);
    var deliveryFee = state.orderType === "delivery" && items.length > 0 ? getDeliveryFee() : 0;
    var total = subtotal + deliveryFee;

    var subEl = document.getElementById("cart-subtotal-val");
    var delEl = document.getElementById("cart-delivery-val");
    var totEl = document.getElementById("cart-total-val");
    var delRow = document.getElementById("cart-delivery-row");

    if (subEl) subEl.textContent = formatPrice(subtotal) + " " + currency;
    if (delEl) {
      delEl.textContent =
        deliveryFee > 0 ? formatPrice(deliveryFee) + " " + currency : "مجاني (0 " + currency + ")";
    }
    if (delRow) {
      delRow.style.display = state.orderType === "delivery" ? "flex" : "flex";
    }
    if (totEl) totEl.textContent = formatPrice(total) + " " + currency;
  }

  function renderCart() {
    var emptyBox = document.getElementById("cart-empty-box");
    var checkoutWrap = document.getElementById("cart-checkout-wrap");
    var clearBtn = document.getElementById("cart-clear-btn");
    var listEl = document.getElementById("cart-items-list");
    if (!emptyBox || !checkoutWrap || !listEl) return;

    var items = getResolvedCartItems();
    var currency = getUiText("currencyLabel", "د.ع");

    if (items.length === 0) {
      emptyBox.hidden = false;
      checkoutWrap.hidden = true;
      if (clearBtn) clearBtn.hidden = true;
      listEl.innerHTML = "";
      updateCartSummary();
      return;
    }

    emptyBox.hidden = true;
    checkoutWrap.hidden = false;
    if (clearBtn) clearBtn.hidden = false;
    listEl.innerHTML = "";

    items.forEach(function (entry) {
      var meal = entry.meal;
      var qty = entry.qty;
      var lineTotal = (Number(meal.price) || 0) * qty;

      var row = document.createElement("div");
      row.className = "cart-item-row";

      var thumb = document.createElement("div");
      thumb.className = "cart-item-thumb";
      thumb.appendChild(createSafeImage(meal.image, meal.name, meal.name, true));

      var body = document.createElement("div");
      body.className = "cart-item-body";

      var nameEl = document.createElement("h3");
      nameEl.className = "cart-item-name";
      nameEl.textContent = meal.name;

      var unitEl = document.createElement("div");
      unitEl.className = "cart-item-unit tabular-nums";
      unitEl.textContent = formatPrice(meal.price) + " " + currency + " للقطعة";

      var lineEl = document.createElement("div");
      lineEl.className = "cart-item-line-price tabular-nums";
      lineEl.textContent = formatPrice(lineTotal) + " " + currency;

      body.appendChild(nameEl);
      body.appendChild(unitEl);
      body.appendChild(lineEl);

      var controls = document.createElement("div");
      controls.className = "cart-item-controls";

      var removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-remove-btn";
      removeBtn.setAttribute("aria-label", "حذف الوجبة");
      removeBtn.innerHTML = "×";
      removeBtn.addEventListener("click", function () {
        addToCart(meal.id, -qty);
      });

      var stepper = document.createElement("div");
      stepper.className = "cart-qty-stepper";

      var plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.setAttribute("aria-label", "زيادة");
      plusBtn.textContent = "+";
      plusBtn.addEventListener("click", function () {
        addToCart(meal.id, 1);
      });

      var qtySpan = document.createElement("span");
      qtySpan.className = "tabular-nums";
      qtySpan.textContent = String(qty);

      var minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.setAttribute("aria-label", "إنقاص");
      minusBtn.textContent = "−";
      minusBtn.addEventListener("click", function () {
        addToCart(meal.id, -1);
      });

      stepper.appendChild(plusBtn);
      stepper.appendChild(qtySpan);
      stepper.appendChild(minusBtn);

      controls.appendChild(removeBtn);
      controls.appendChild(stepper);

      row.appendChild(thumb);
      row.appendChild(body);
      row.appendChild(controls);
      listEl.appendChild(row);
    });

    setOrderType(state.orderType);
  }

  function triggerExternalLink(url) {
    var link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    setTimeout(function () {
      if (link.parentNode) link.parentNode.removeChild(link);
    }, 150);
  }

  function submitWhatsAppOrder() {
    var items = getResolvedCartItems();
    if (!items.length) {
      showAppToast("السلة فارغة حالياً");
      return;
    }

    var isDineIn = state.orderType === "dinein";
    var isTakeaway = state.orderType === "takeaway";
    var isDelivery = state.orderType === "delivery";
    var phoneInput = document.getElementById("cart-phone-input");
    var addressInput = document.getElementById("cart-address-input");
    var tableInput = document.getElementById("cart-table-input");
    var pickupInput = document.getElementById("cart-pickup-input");
    var notesInput = document.getElementById("cart-notes-input");
    var phoneError = document.getElementById("cart-phone-error");
    var addressError = document.getElementById("cart-address-error");

    var phoneVal = phoneInput ? phoneInput.value.trim() : "";
    var addressVal = addressInput ? addressInput.value.trim() : "";
    var tableVal = tableInput ? tableInput.value.trim() : "";
    var pickupVal = pickupInput ? pickupInput.value.trim() : "";
    var notesVal = notesInput ? notesInput.value.trim() : "";

    if (phoneError) phoneError.textContent = "";
    if (addressError) addressError.textContent = "";
    if (phoneInput) phoneInput.classList.remove("is-invalid");
    if (addressInput) addressInput.classList.remove("is-invalid");

    if (isDelivery) {
      var hasError = false;
      var firstInvalid = null;
      var cleanPhoneDigits = phoneVal.replace(/\D/g, "");
      if (cleanPhoneDigits.length < 7) {
        hasError = true;
        if (phoneError) phoneError.textContent = "يرجى إدخال رقم هاتف صحيح للتوصيل";
        if (phoneInput) {
          phoneInput.classList.add("is-invalid");
          firstInvalid = firstInvalid || phoneInput;
        }
      }
      if (!addressVal) {
        hasError = true;
        if (addressError) addressError.textContent = "يرجى إدخال عنوان التوصيل";
        if (addressInput) {
          addressInput.classList.add("is-invalid");
          firstInvalid = firstInvalid || addressInput;
        }
      }
      if (hasError) {
        if (firstInvalid) firstInvalid.focus();
        showAppToast("يرجى إكمال بيانات التوصيل");
        return;
      }
    }

    var r = state.data.restaurant || {};
    var currency = getUiText("currencyLabel", "د.ع");
    var subtotal = items.reduce(function (sum, item) {
      return sum + (Number(item.meal.price) || 0) * item.qty;
    }, 0);
    var deliveryFee = isDelivery ? getDeliveryFee() : 0;
    var grandTotal = subtotal + deliveryFee;

    var orderTypeLabel = isDelivery ? "توصيل" : isTakeaway ? "استلام سفري" : "داخل الصالة";
    var lines = [
      "طلب جديد - " + (r.nameAr || "سفاري") + " | " + (r.nameEn || "SAFARI"),
      "نوع الطلب: " + orderTypeLabel
    ];

    if (isDineIn && tableVal) {
      lines.push("رقم الطاولة: " + tableVal);
    }
    if (isTakeaway && pickupVal) {
      lines.push("بيانات الاستلام: " + pickupVal);
    }
    if (isDelivery) {
      lines.push("رقم الهاتف: " + phoneVal);
      lines.push("عنوان التوصيل: " + addressVal);
    }

    lines.push("----------------");
    lines.push("تفاصيل الطلب:");
    items.forEach(function (item) {
      var lineSum = (Number(item.meal.price) || 0) * item.qty;
      lines.push("• " + item.meal.name + " × " + item.qty + " = " + formatPrice(lineSum) + " " + currency);
    });
    lines.push("----------------");
    lines.push("مجموع الطلب: " + formatPrice(subtotal) + " " + currency);
    if (isDelivery) {
      lines.push("سعر التوصيل: " + formatPrice(deliveryFee) + " " + currency);
    }
    lines.push("الإجمالي النهائي: " + formatPrice(grandTotal) + " " + currency);

    if (notesVal) {
      lines.push("ملاحظات: " + notesVal);
    }

    var waNumber = formatWhatsappIntl(r.whatsapp || DEFAULT_WHATSAPP);
    var waUrl = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(lines.join("\n"));

    triggerExternalLink(waUrl);
    clearCart(true);
    showAppToast("تم فتح واتساب لإرسال الطلب وإفراغ السلة");
  }

  /* ==========================================================================
     5. تبديل شاشات التطبيق + فتح رابط الوجبة المباشر إن وجد
     ========================================================================== */
  function switchAppView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll(".app-view").forEach(function (v) {
      v.classList.toggle("is-active", v.id === "view-" + viewName);
    });
    document.querySelectorAll("#app-bottom-bar .tab-item").forEach(function (t) {
      t.classList.toggle("is-active", t.getAttribute("data-view") === viewName);
    });
    if (viewName === "favorites") {
      renderFavorites();
    } else if (viewName === "cart") {
      renderCart();
    } else if (viewName === "menu") {
      renderMeals(true);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openMealModal(meal) {
    state.activeMeal = meal;
    var modal = document.getElementById("meal-modal");
    var dialog = document.getElementById("modal-dialog");
    var imgWrap = document.getElementById("modal-image-wrap");

    if (!modal) return;
    if (dialog) dialog.style.transform = "";

    imgWrap.innerHTML = "";
    imgWrap.classList.remove("is-zoomed");
    imgWrap.appendChild(createSafeImage(meal.image, meal.name, meal.name, true));

    document.getElementById("modal-category").textContent = getCategoryName(meal.categoryId);
    document.getElementById("modal-title").textContent = meal.name;
    document.getElementById("modal-desc").textContent = meal.description;
    document.getElementById("modal-price").innerHTML =
      formatPrice(meal.price) + "<span>" + getUiText("currencyLabel", "د.ع") + "</span>";

    syncFavoriteButtons(meal.id);
    syncModalCartButton(meal.id);

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeMealModal() {
    var modal = document.getElementById("meal-modal");
    var dialog = document.getElementById("modal-dialog");
    if (!modal) return;
    if (dialog) dialog.style.transform = "";
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    state.activeMeal = null;
  }

  function initBottomSheetSwipe() {
    var dragZone = document.getElementById("sheet-drag-zone");
    var dialog = document.getElementById("modal-dialog");
    if (!dragZone || !dialog) return;

    var startY = 0;
    var delta = 0;
    var dragging = false;

    dragZone.addEventListener(
      "touchstart",
      function (e) {
        if (!e.touches || !e.touches.length) return;
        startY = e.touches[0].clientY;
        delta = 0;
        dragging = true;
        dialog.style.transition = "none";
      },
      { passive: true }
    );

    dragZone.addEventListener(
      "touchmove",
      function (e) {
        if (!dragging || !e.touches || !e.touches.length) return;
        var dy = e.touches[0].clientY - startY;
        if (dy > 0) {
          delta = dy;
          dialog.style.transform = "translate3d(0, " + dy + "px, 0)";
        }
      },
      { passive: true }
    );

    dragZone.addEventListener("touchend", function () {
      if (!dragging) return;
      dragging = false;
      dialog.style.transition = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)";
      if (delta > 85) closeMealModal();
      else dialog.style.transform = "";
      setTimeout(function () {
        dialog.style.transition = "";
      }, 280);
    });
  }

  function checkDeepLinkMeal() {
    var hash = window.location.hash || "";
    if (hash.indexOf("#meal=") === 0) {
      var targetId = decodeURIComponent(hash.slice(6));
      var found = getVisibleMeals().find(function (m) {
        return m.id === targetId;
      });
      if (found) {
        openMealModal(found);
      }
    }
  }

  function bindEvents() {
    document.querySelectorAll("#app-bottom-bar .tab-item").forEach(function (tab) {
      tab.addEventListener("click", function () {
        switchAppView(tab.getAttribute("data-view"));
      });
    });

    var searchInput = document.getElementById("meal-search-input");
    var clearBtn = document.getElementById("meal-search-clear");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        state.searchQuery = e.target.value || "";
        clearBtn.classList.toggle("is-visible", state.searchQuery.length > 0);
        renderMeals(true);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.searchQuery = "";
        searchInput.value = "";
        clearBtn.classList.remove("is-visible");
        renderMeals(true);
      });
    }

    var modal = document.getElementById("meal-modal");
    var imgWrap = document.getElementById("modal-image-wrap");
    document.getElementById("modal-close-btn").addEventListener("click", closeMealModal);
    document.getElementById("modal-done-btn").addEventListener("click", closeMealModal);
    document.getElementById("modal-share-btn").addEventListener("click", shareActiveMeal);
    document.getElementById("modal-add-cart-btn").addEventListener("click", function () {
      if (state.activeMeal) {
        addToCart(state.activeMeal.id, 1);
        showAppToast("تمت الإضافة إلى السلة");
      }
    });
    document.getElementById("modal-fav-btn").addEventListener("click", function () {
      if (state.activeMeal) {
        toggleFavorite(state.activeMeal.id);
      }
    });

    var cartGoMenuBtn = document.getElementById("cart-go-menu-btn");
    if (cartGoMenuBtn) {
      cartGoMenuBtn.addEventListener("click", function () {
        switchAppView("menu");
      });
    }
    var cartClearBtn = document.getElementById("cart-clear-btn");
    if (cartClearBtn) {
      cartClearBtn.addEventListener("click", function () {
        clearCart(false);
      });
    }
    var dineInBtn = document.getElementById("order-type-dinein");
    if (dineInBtn) {
      dineInBtn.addEventListener("click", function () {
        setOrderType("dinein");
      });
    }
    var takeawayBtn = document.getElementById("order-type-takeaway");
    if (takeawayBtn) {
      takeawayBtn.addEventListener("click", function () {
        setOrderType("takeaway");
      });
    }
    var deliveryBtn = document.getElementById("order-type-delivery");
    if (deliveryBtn) {
      deliveryBtn.addEventListener("click", function () {
        setOrderType("delivery");
      });
    }
    var cartWaBtn = document.getElementById("cart-whatsapp-btn");
    if (cartWaBtn) {
      cartWaBtn.addEventListener("click", submitWhatsAppOrder);
    }

    var cartPhoneInput = document.getElementById("cart-phone-input");
    if (cartPhoneInput) {
      cartPhoneInput.addEventListener("input", function () {
        cartPhoneInput.classList.remove("is-invalid");
        var err = document.getElementById("cart-phone-error");
        if (err) err.textContent = "";
      });
    }
    var cartAddressInput = document.getElementById("cart-address-input");
    if (cartAddressInput) {
      cartAddressInput.addEventListener("input", function () {
        cartAddressInput.classList.remove("is-invalid");
        var err = document.getElementById("cart-address-error");
        if (err) err.textContent = "";
      });
    }

    imgWrap.addEventListener("click", function () {
      imgWrap.classList.toggle("is-zoomed");
    });
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeMealModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.activeMeal) closeMealModal();
    });

    initBottomSheetSwipe();
  }

  function renderInitialApp(menuData) {
    state.data = menuData;
    state.favorites = loadFavorites();
    state.cart = loadCart();
    renderRestaurantInfo();
    renderSpotlight();
    renderCategories();
    renderMeals(true);
    updateFavoriteBadge();
    updateCartBadge();
    renderCart();
    bindEvents();
    checkDeepLinkMeal();
  }

  function init() {
    loadMenuDataAsync().then(function (menuData) {
      renderInitialApp(menuData || loadFallbackMenuData());
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
