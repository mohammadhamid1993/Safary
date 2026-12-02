/* ==========================================================================
   سفاري | SAFARI — منطق لوحة الإدارة المحلية الشاملة والتصدير المستقل (ZIP)
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "safari_menu_data_v1";
  var PASSWORD_KEY = "safari_admin_password_v1";
  var SESSION_KEY = "safari_admin_session_v1";
  var MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

  var state = {
    data: null,
    searchQuery: "",
    filterCatId: "all",
    bannerSearchQuery: "",
    pendingMealImage: "",
    pendingCatImage: "",
    pendingHeroImage: "",
    pendingLogoImage: "",
    pendingBgImage: "",
    authToken: "",
    remoteConfigured: false,
    saveInFlight: false,
    saveQueued: false
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function showToast(message, type) {
    var container = document.getElementById("toast-container");
    if (!container) return;
    var el = document.createElement("div");
    el.className = "toast " + (type || "");
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3600);
  }

  function getDefaultPassword() {
    var enName =
      (state.data && state.data.restaurant && state.data.restaurant.nameEn) || "SAFARI";
    var clean = String(enName).replace(/\s+/g, "");
    return (clean || "SAFARI") + "1993";
  }

  function getStoredCustomPassword() {
    try {
      return localStorage.getItem(PASSWORD_KEY);
    } catch (e) {
      return null;
    }
  }

  function verifyPassword(input) {
    var custom = getStoredCustomPassword();
    if (custom !== null) {
      return input === custom;
    }
    var defPw = getDefaultPassword();
    return input === defPw || input.toUpperCase() === defPw.toUpperCase();
  }

  function savePassword(newPass) {
    localStorage.setItem(PASSWORD_KEY, newPass);
  }

  function clearCustomPassword() {
    localStorage.removeItem(PASSWORD_KEY);
  }

  function updateAuthHint() {
    var note = document.getElementById("auth-default-note");
    if (!note) return;
    if (getStoredCustomPassword() !== null) {
      note.textContent = "تم تفعيل رمز دخول مخصص لهذه اللوحة على جهازك.";
    } else {
      note.innerHTML =
        'الرمز الافتراضي: <strong dir="ltr">' +
        escapeHtml(getDefaultPassword()) +
        "</strong> (اسم المطعم بالإنكليزي + 1993) — يمكنك تغيير الرمز من داخل لوحة الإدارة.";
    }
  }

  function ensureDefaults(parsed) {
    var def = window.SAFARI_DEFAULT_DATA;
    if (!parsed.restaurant.uiTexts) {
      parsed.restaurant.uiTexts = clone(def.restaurant.uiTexts);
    } else {
      Object.keys(def.restaurant.uiTexts).forEach(function (k) {
        if (typeof parsed.restaurant.uiTexts[k] !== "string") {
          parsed.restaurant.uiTexts[k] = def.restaurant.uiTexts[k];
        }
      });
    }
    if (typeof parsed.restaurant.mapUrl !== "string") parsed.restaurant.mapUrl = def.restaurant.mapUrl;
    if (typeof parsed.restaurant.logoImage !== "string") parsed.restaurant.logoImage = "";
    if (typeof parsed.restaurant.bgImage !== "string") parsed.restaurant.bgImage = "";
    if (typeof parsed.restaurant.bgColor !== "string") parsed.restaurant.bgColor = "#FAF5EE";

    try {
      var syncKey = "safari_added_meal_61_v1";
      if (localStorage.getItem(syncKey) !== "1") {
        var icedCoffee = (def.meals || []).find(function (m) {
          return m.id === "meal-61";
        });
        if (icedCoffee && !parsed.meals.some(function (m) { return m.id === "meal-61"; })) {
          parsed.meals.push(clone(icedCoffee));
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        }
        localStorage.setItem(syncKey, "1");
      }
    } catch (e) {}

    return parsed;
  }

  function getApiBase() {
    var cfg = window.SAFARI_API_CONFIG || {};
    return String(cfg.apiBaseUrl || "").replace(/\/+$/, "");
  }

  function getMenuJsonUrl() {
    var cfg = window.SAFARI_API_CONFIG || {};
    return cfg.menuJsonUrl || "../menu.json";
  }

  function isHttpOrigin() {
    return /^https?:/i.test(window.location.protocol);
  }

  function normalizeOrders() {
    if (!state.data) return;
    if (Array.isArray(state.data.categories)) {
      state.data.categories.forEach(function (c, idx) {
        c.order = idx + 1;
      });
    }
    if (Array.isArray(state.data.meals)) {
      state.data.meals.forEach(function (m, idx) {
        m.order = idx + 1;
      });
    }
  }

  function sortByOrderField(list) {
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

  function applyLoadedMenu(parsed) {
    var normalized = ensureDefaults(clone(parsed));
    normalized.categories = sortByOrderField(normalized.categories);
    normalized.meals = sortByOrderField(normalized.meals);
    return normalized;
  }

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (validateMenuSchema(parsed).ok) {
          return applyLoadedMenu(parsed);
        }
      }
    } catch (e) {}
    return applyLoadedMenu(window.SAFARI_DEFAULT_DATA);
  }

  function checkRemoteHealth() {
    if (!isHttpOrigin() && !getApiBase()) return Promise.resolve(false);
    var healthUrl = getApiBase() + "/api/health";
    return fetch(healthUrl, { method: "GET", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) return false;
        return res.json();
      })
      .then(function (data) {
        state.remoteConfigured = Boolean(data && data.ok && data.configured);
        return state.remoteConfigured;
      })
      .catch(function () {
        state.remoteConfigured = false;
        return false;
      });
  }

  function fetchPublicMenuJson() {
    if (!isHttpOrigin()) return Promise.resolve(null);
    return fetch(getMenuJsonUrl(), { method: "GET", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (json) {
        if (json && validateMenuSchema(json).ok) {
          state.data = applyLoadedMenu(json);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
          } catch (e) {}
          updateAuthHint();
          return state.data;
        }
        return null;
      })
      .catch(function () {
        return null;
      });
  }

  function fetchLiveMenuFromWorker() {
    if (!state.remoteConfigured || !state.authToken) return Promise.resolve(null);
    return fetch(getApiBase() + "/api/menu", {
      method: "GET",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + state.authToken
      }
    })
      .then(function (res) {
        if (res.status === 401) {
          handleExpiredSession();
          return null;
        }
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (payload) {
        if (payload && payload.ok && payload.menu && validateMenuSchema(payload.menu).ok) {
          state.data = applyLoadedMenu(payload.menu);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
          } catch (e) {}
          refreshAllViews();
          return state.data;
        }
        return null;
      })
      .catch(function () {
        return null;
      });
  }

  function handleExpiredSession() {
    state.authToken = "";
    sessionStorage.removeItem(SESSION_KEY);
    document.getElementById("admin-app").classList.add("hidden");
    document.getElementById("auth-screen").classList.remove("hidden");
    updateAuthHint();
    showToast("انتهت جلسة الدخول، يرجى إعادة تسجيل الدخول لحفظ التعديلات.", "error");
  }

  function queueRemoteSave() {
    if (!state.remoteConfigured || !state.authToken) return;
    if (state.saveInFlight) {
      state.saveQueued = true;
      return;
    }

    state.saveInFlight = true;
    showToast("جاري حفظ التعديلات وإرسالها إلى GitHub...", "info");

    fetch(getApiBase() + "/api/menu", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + state.authToken
      },
      body: JSON.stringify({ menu: state.data })
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (body) {
            return { status: res.status, ok: res.ok, body: body };
          });
      })
      .then(function (res) {
        if (res.status === 401) {
          handleExpiredSession();
          return;
        }
        if (!res.ok || !res.body || !res.body.ok) {
          var errMsg = (res.body && res.body.error) || "تعذر إرسال التعديلات إلى GitHub.";
          showToast(errMsg, "error");
          return;
        }

        if (res.body.menu && validateMenuSchema(res.body.menu).ok) {
          state.data = applyLoadedMenu(res.body.menu);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
          } catch (e) {}
          refreshAllViews();
        }
        showToast("تم حفظ التعديلات في menu.json على GitHub، وسيبدأ النشر التلقائي عبر Cloudflare.", "success");
      })
      .catch(function () {
        showToast("تعذر الاتصال بواجهة Cloudflare Worker لحفظ التعديلات في GitHub.", "error");
      })
      .finally(function () {
        state.saveInFlight = false;
        if (state.saveQueued) {
          state.saveQueued = false;
          queueRemoteSave();
        }
      });
  }

  function persistData() {
    try {
      normalizeOrders();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
      if (state.remoteConfigured && state.authToken) {
        queueRemoteSave();
      }
      return true;
    } catch (err) {
      showToast("تعذر الحفظ في LocalStorage: المساحة ممتلئة، جرّب ضغط الصور أو حذف صور قديمة.", "error");
      return false;
    }
  }

  function validateMenuSchema(obj) {
    if (!obj || typeof obj !== "object") {
      return { ok: false, error: "الملف لا يحتوي على كائن JSON صالح." };
    }
    if (!obj.restaurant || typeof obj.restaurant !== "object") {
      return { ok: false, error: "بيانات المطعم (restaurant) مفقودة." };
    }
    var r = obj.restaurant;
    if (typeof r.nameAr !== "string" || typeof r.nameEn !== "string") {
      return { ok: false, error: "اسم المطعم بالعربي أو الإنكليزي غير صالح." };
    }
    if (!Array.isArray(obj.categories) || obj.categories.length === 0) {
      return { ok: false, error: "قائمة التصنيفات (categories) مفقودة أو فارغة." };
    }
    for (var i = 0; i < obj.categories.length; i++) {
      var c = obj.categories[i];
      if (!c || typeof c.id !== "string" || typeof c.name !== "string" || !c.name.trim()) {
        return { ok: false, error: "أحد التصنيفات غير مكتمل (id أو name مفقود)." };
      }
    }
    if (!Array.isArray(obj.meals)) {
      return { ok: false, error: "قائمة الوجبات (meals) يجب أن تكون مصفوفة." };
    }
    for (var j = 0; j < obj.meals.length; j++) {
      var m = obj.meals[j];
      if (!m || typeof m.id !== "string" || typeof m.name !== "string" || typeof m.categoryId !== "string") {
        return { ok: false, error: "بيانات إحدى الوجبات غير مكتملة." };
      }
      if (isNaN(Number(m.price)) || Number(m.price) < 0) {
        return { ok: false, error: "سعر الوجبة (" + m.name + ") غير صالح." };
      }
    }
    return { ok: true };
  }

  function resolvePreviewSrc(src) {
    if (!src) return "";
    if (src.indexOf("data:") === 0 || src.indexOf("http://") === 0 || src.indexOf("https://") === 0) {
      return src;
    }
    if (src.indexOf("../") === 0) return src;
    return "../" + src;
  }

  function compressImageFile(file, maxDimension, quality) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error("لم يتم اختيار ملف."));
        return;
      }
      if (!file.type || file.type.indexOf("image/") !== 0) {
        reject(new Error("يرجى اختيار ملف صورة صالح (JPG, PNG, WebP)."));
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        reject(new Error("حجم الصورة الأصلي كبير جداً (الحد الأقصى 15 ميجابايت)."));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("فشل قراءة ملف الصورة."));
      };
      reader.onload = function (e) {
        var img = new Image();
        img.onerror = function () {
          reject(new Error("تعذر معالجة الصورة المختارة."));
        };
        img.onload = function () {
          var width = img.naturalWidth || img.width;
          var height = img.naturalHeight || img.height;
          var targetMax = maxDimension || 900;

          if (width > targetMax || height > targetMax) {
            if (width >= height) {
              height = Math.round((height * targetMax) / width);
              width = targetMax;
            } else {
              width = Math.round((width * targetMax) / height);
              height = targetMax;
            }
          }

          var canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          var q = quality || 0.8;
          var dataUrl = canvas.toDataURL("image/webp", q);
          if (dataUrl.indexOf("data:image/webp") !== 0) {
            dataUrl = canvas.toDataURL("image/jpeg", q);
          }

          var approxKb = Math.round((dataUrl.length * 3) / 4 / 1024);
          resolve({ dataUrl: dataUrl, kb: approxKb, width: width, height: height });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function formatPrice(val) {
    return (Number(val) || 0).toLocaleString("en-US");
  }

  function getCategoryName(catId) {
    var cat = state.data.categories.find(function (c) {
      return c.id === catId;
    });
    return cat ? cat.name : "غير مصنف";
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderStats() {
    var meals = state.data.meals || [];
    var visible = meals.filter(function (m) {
      return m.visible !== false;
    }).length;
    var hidden = meals.length - visible;

    document.getElementById("stat-total-meals").textContent = meals.length;
    document.getElementById("stat-total-categories").textContent = state.data.categories.length;
    document.getElementById("stat-visible-meals").textContent = visible;
    document.getElementById("stat-hidden-meals").textContent = hidden;
  }

  function populateCategorySelects() {
    var filterSelect = document.getElementById("admin-meal-cat-filter");
    var editSelect = document.getElementById("edit-meal-category");

    if (filterSelect) {
      var prevFilter = state.filterCatId;
      filterSelect.innerHTML = '<option value="all">جميع التصنيفات</option>';
      state.data.categories.forEach(function (c) {
        var opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        filterSelect.appendChild(opt);
      });
      filterSelect.value = prevFilter;
    }

    if (editSelect) {
      editSelect.innerHTML = "";
      state.data.categories.forEach(function (c) {
        var opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        editSelect.appendChild(opt);
      });
    }
  }

  function renderMealsList() {
    var listEl = document.getElementById("admin-meals-list");
    if (!listEl) return;
    listEl.innerHTML = "";

    var q = state.searchQuery.trim().toLowerCase();
    var filtered = state.data.meals.filter(function (m) {
      var matchCat = state.filterCatId === "all" || m.categoryId === state.filterCatId;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().indexOf(q) !== -1 ||
        m.description.toLowerCase().indexOf(q) !== -1
      );
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="alert-box info">لا توجد وجبات مطابقة للتصفية الحالية.</div>';
      return;
    }

    filtered.forEach(function (meal, filteredIdx) {
      var isVisible = meal.visible !== false;
      var isFeatured = meal.featured === true;
      var row = document.createElement("div");
      row.className = "admin-meal-row" + (isVisible ? "" : " is-hidden-meal");

      var img = document.createElement("img");
      img.className = "admin-meal-thumb";
      img.src = resolvePreviewSrc(meal.image);
      img.alt = meal.name;

      var info = document.createElement("div");
      info.className = "admin-meal-info";

      var title = document.createElement("h4");
      title.textContent = meal.name;

      var meta = document.createElement("div");
      meta.className = "admin-meal-meta";
      meta.innerHTML =
        "<span>" +
        escapeHtml(getCategoryName(meal.categoryId)) +
        "</span>" +
        "<span>·</span>" +
        '<strong class="tabular-nums">' +
        formatPrice(meal.price) +
        " د.ع</strong>" +
        "<span>·</span>" +
        '<span class="status-text ' +
        (isVisible ? "visible" : "hidden-state") +
        '">' +
        (isVisible ? "ظاهرة" : "مخفية") +
        "</span>" +
        (isFeatured ? '<span>·</span><strong style="color:#CE4E0D;">★ في البنر</strong>' : "");

      info.appendChild(title);
      info.appendChild(meta);

      var actions = document.createElement("div");
      actions.className = "admin-meal-actions";

      var upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "btn btn-secondary btn-sm";
      upBtn.textContent = "↑";
      upBtn.title = "تحريك للأعلى";
      upBtn.disabled = filteredIdx === 0;
      upBtn.addEventListener("click", function () {
        if (filteredIdx === 0) return;
        var prevMeal = filtered[filteredIdx - 1];
        var idxA = state.data.meals.indexOf(meal);
        var idxB = state.data.meals.indexOf(prevMeal);
        if (idxA !== -1 && idxB !== -1) {
          state.data.meals[idxA] = prevMeal;
          state.data.meals[idxB] = meal;
          if (persistData()) {
            renderMealsList();
            renderBannerManager();
          }
        }
      });

      var downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "btn btn-secondary btn-sm";
      downBtn.textContent = "↓";
      downBtn.title = "تحريك للأسفل";
      downBtn.disabled = filteredIdx === filtered.length - 1;
      downBtn.addEventListener("click", function () {
        if (filteredIdx >= filtered.length - 1) return;
        var nextMeal = filtered[filteredIdx + 1];
        var idxA = state.data.meals.indexOf(meal);
        var idxB = state.data.meals.indexOf(nextMeal);
        if (idxA !== -1 && idxB !== -1) {
          state.data.meals[idxA] = nextMeal;
          state.data.meals[idxB] = meal;
          if (persistData()) {
            renderMealsList();
            renderBannerManager();
          }
        }
      });

      var bannerBtn = document.createElement("button");
      bannerBtn.type = "button";
      bannerBtn.className = "btn btn-sm " + (isFeatured ? "btn-primary" : "btn-secondary");
      bannerBtn.textContent = isFeatured ? "★ في البنر" : "+ للبنر";
      bannerBtn.addEventListener("click", function () {
        meal.featured = !isFeatured;
        if (persistData()) {
          renderMealsList();
          renderBannerManager();
          showToast(meal.featured ? "تمت إضافة الوجبة إلى البنر الإعلاني." : "تمت إزالة الوجبة من البنر الإعلاني.", "success");
        }
      });

      var toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn btn-secondary btn-sm";
      toggleBtn.textContent = isVisible ? "إخفاء" : "إظهار";
      toggleBtn.addEventListener("click", function () {
        meal.visible = !isVisible;
        if (persistData()) {
          renderStats();
          renderMealsList();
          renderBannerManager();
          showToast(meal.visible ? "تم إظهار الوجبة." : "تم إخفاء الوجبة.", "success");
        }
      });

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-secondary btn-sm";
      editBtn.textContent = "تعديل";
      editBtn.addEventListener("click", function () {
        openMealEditor(meal);
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "حذف";
      delBtn.addEventListener("click", function () {
        if (!confirm("هل أنت متأكد من حذف وجبة \"" + meal.name + "\"؟")) return;
        state.data.meals = state.data.meals.filter(function (x) {
          return x.id !== meal.id;
        });
        if (persistData()) {
          renderStats();
          renderMealsList();
          renderBannerManager();
          renderCategoriesGrid();
          showToast("تم حذف الوجبة بنجاح.", "success");
        }
      });

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(bannerBtn);
      actions.appendChild(toggleBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(actions);
      listEl.appendChild(row);
    });
  }

  /* إدارة وجبات البنر الإعلاني */
  function renderBannerManager() {
    var selectedEl = document.getElementById("banner-selected-list");
    var pickerEl = document.getElementById("banner-picker-list");
    var countEl = document.getElementById("banner-count-label");
    if (!selectedEl || !pickerEl) return;

    var visibleMeals = state.data.meals.filter(function (m) {
      return m.visible !== false;
    });
    var featuredMeals = visibleMeals.filter(function (m) {
      return m.featured === true;
    });

    if (countEl) countEl.textContent = featuredMeals.length;

    selectedEl.innerHTML = "";
    if (featuredMeals.length === 0) {
      selectedEl.innerHTML = '<div class="alert-box warn">لم يتم اختيار أي وجبات للبنر بعد — اختر وجبات من القائمة أدناه.</div>';
    } else {
      featuredMeals.forEach(function (meal) {
        var row = document.createElement("div");
        row.className = "admin-meal-row";
        row.innerHTML =
          '<img class="admin-meal-thumb" src="' +
          resolvePreviewSrc(meal.image) +
          '" alt="">' +
          '<div class="admin-meal-info"><h4>' +
          escapeHtml(meal.name) +
          '</h4><div class="admin-meal-meta"><span>' +
          escapeHtml(getCategoryName(meal.categoryId)) +
          '</span><span>·</span><strong class="tabular-nums">' +
          formatPrice(meal.price) +
          " د.ع</strong></div></div>" +
          '<div class="admin-meal-actions"><button type="button" class="btn btn-danger btn-sm">إزالة من البنر</button></div>';

        row.querySelector("button").addEventListener("click", function () {
          meal.featured = false;
          if (persistData()) {
            renderBannerManager();
            renderMealsList();
            showToast("تمت إزالة الوجبة من البنر.", "success");
          }
        });
        selectedEl.appendChild(row);
      });
    }

    var bq = state.bannerSearchQuery.trim().toLowerCase();
    var candidates = visibleMeals.filter(function (m) {
      if (!bq) return true;
      return m.name.toLowerCase().indexOf(bq) !== -1;
    });

    pickerEl.innerHTML = "";
    candidates.forEach(function (meal) {
      var isFeat = meal.featured === true;
      var row = document.createElement("div");
      row.className = "admin-meal-row";
      row.innerHTML =
        '<img class="admin-meal-thumb" src="' +
        resolvePreviewSrc(meal.image) +
        '" alt="">' +
        '<div class="admin-meal-info"><h4>' +
        escapeHtml(meal.name) +
        '</h4><div class="admin-meal-meta"><span>' +
        escapeHtml(getCategoryName(meal.categoryId)) +
        '</span><span>·</span><strong class="tabular-nums">' +
        formatPrice(meal.price) +
        " د.ع</strong></div></div>" +
        '<div class="admin-meal-actions"><button type="button" class="btn btn-sm ' +
        (isFeat ? "btn-primary" : "btn-secondary") +
        '">' +
        (isFeat ? "★ في البنر" : "+ أضف للبنر") +
        "</button></div>";

      row.querySelector("button").addEventListener("click", function () {
        meal.featured = !isFeat;
        if (persistData()) {
          renderBannerManager();
          renderMealsList();
          showToast(meal.featured ? "تمت إضافة الوجبة للبنر." : "تمت إزالة الوجبة من البنر.", "success");
        }
      });
      pickerEl.appendChild(row);
    });
  }

  function renderCategoriesGrid() {
    var grid = document.getElementById("admin-categories-grid");
    var transferBox = document.getElementById("category-transfer-box");
    if (!grid) return;
    grid.innerHTML = "";
    if (transferBox) {
      transferBox.classList.add("hidden");
      transferBox.innerHTML = "";
    }

    state.data.categories.forEach(function (cat, catIdx) {
      var mealCount = state.data.meals.filter(function (m) {
        return m.categoryId === cat.id;
      }).length;

      var card = document.createElement("div");
      card.className = "admin-cat-card";

      var img = document.createElement("img");
      img.className = "admin-cat-thumb";
      img.src = resolvePreviewSrc(cat.image);
      img.alt = cat.name;

      var body = document.createElement("div");
      body.className = "admin-cat-body";

      var h4 = document.createElement("h4");
      h4.textContent = cat.name;

      var countEl = document.createElement("div");
      countEl.className = "admin-cat-count tabular-nums";
      countEl.textContent = "عدد الوجبات المرتبطة: " + mealCount;

      var btns = document.createElement("div");
      btns.style.display = "flex";
      btns.style.flexWrap = "wrap";
      btns.style.gap = "8px";

      var prevBtn = document.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "btn btn-secondary btn-sm";
      prevBtn.textContent = "→";
      prevBtn.title = "تقديم التصنيف";
      prevBtn.disabled = catIdx === 0;
      prevBtn.addEventListener("click", function () {
        if (catIdx === 0) return;
        var prev = state.data.categories[catIdx - 1];
        state.data.categories[catIdx - 1] = cat;
        state.data.categories[catIdx] = prev;
        if (persistData()) {
          populateCategorySelects();
          renderCategoriesGrid();
          renderMealsList();
        }
      });

      var nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "btn btn-secondary btn-sm";
      nextBtn.textContent = "←";
      nextBtn.title = "تأخير التصنيف";
      nextBtn.disabled = catIdx === state.data.categories.length - 1;
      nextBtn.addEventListener("click", function () {
        if (catIdx >= state.data.categories.length - 1) return;
        var next = state.data.categories[catIdx + 1];
        state.data.categories[catIdx + 1] = cat;
        state.data.categories[catIdx] = next;
        if (persistData()) {
          populateCategorySelects();
          renderCategoriesGrid();
          renderMealsList();
        }
      });

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-secondary btn-sm";
      editBtn.textContent = "تعديل";
      editBtn.addEventListener("click", function () {
        openCategoryEditor(cat);
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "حذف";
      delBtn.addEventListener("click", function () {
        handleDeleteCategory(cat, mealCount);
      });

      btns.appendChild(prevBtn);
      btns.appendChild(nextBtn);
      btns.appendChild(editBtn);
      btns.appendChild(delBtn);
      body.appendChild(h4);
      body.appendChild(countEl);
      body.appendChild(btns);

      card.appendChild(img);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function handleDeleteCategory(cat, mealCount) {
    var transferBox = document.getElementById("category-transfer-box");
    if (mealCount > 0) {
      var others = state.data.categories.filter(function (c) {
        return c.id !== cat.id;
      });
      if (others.length === 0) {
        showToast("لا يمكن حذف التصنيف الوحيد المتبقي.", "error");
        return;
      }

      if (transferBox) {
        transferBox.classList.remove("hidden");
        transferBox.innerHTML =
          "<div><strong>لا يمكن حذف تصنيف \"" +
          escapeHtml(cat.name) +
          "\"</strong> لأنه يحتوي على " +
          mealCount +
          " وجبة. يرجى نقل الوجبات إلى تصنيف آخر أولاً:</div>" +
          '<div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; align-items:center;">' +
          '<select id="transfer-target-cat" class="form-control" style="max-width:220px; min-height:38px;"></select>' +
          '<button type="button" id="btn-confirm-transfer" class="btn btn-primary btn-sm">نقل الوجبات الآن</button>' +
          "</div>";

        var sel = document.getElementById("transfer-target-cat");
        others.forEach(function (o) {
          var opt = document.createElement("option");
          opt.value = o.id;
          opt.textContent = o.name;
          sel.appendChild(opt);
        });

        document.getElementById("btn-confirm-transfer").addEventListener("click", function () {
          var targetId = sel.value;
          state.data.meals.forEach(function (m) {
            if (m.categoryId === cat.id) m.categoryId = targetId;
          });
          if (persistData()) {
            populateCategorySelects();
            renderMealsList();
            renderBannerManager();
            renderCategoriesGrid();
            showToast("تم نقل الوجبات بنجاح. يمكنك الآن حذف التصنيف.", "success");
          }
        });
      }
      showToast("يرجى نقل وجبات هذا التصنيف قبل الحذف.", "warn");
      return;
    }

    if (!confirm("هل تريد حذف تصنيف \"" + cat.name + "\"؟")) return;
    state.data.categories = state.data.categories.filter(function (c) {
      return c.id !== cat.id;
    });
    if (persistData()) {
      renderStats();
      populateCategorySelects();
      renderCategoriesGrid();
      showToast("تم حذف التصنيف بنجاح.", "success");
    }
  }

  function renderRestaurantForm() {
    var r = state.data.restaurant;
    var ui = r.uiTexts || {};

    document.getElementById("rest-name-ar").value = r.nameAr || "";
    document.getElementById("rest-name-en").value = r.nameEn || "";
    document.getElementById("rest-tagline").value = r.tagline || "";
    document.getElementById("rest-about").value = r.aboutText || "";
    document.getElementById("rest-phone").value = r.phone || "";
    document.getElementById("rest-instagram").value = r.instagram || "";
    document.getElementById("rest-address").value = r.address || "";
    document.getElementById("rest-map-url").value = r.mapUrl || "";
    document.getElementById("rest-hours").value = r.workingHours || "";
    document.getElementById("rest-delivery").value = r.deliveryInfo || "";

    state.pendingHeroImage = r.heroImage || "";
    document.getElementById("rest-hero-preview").src = resolvePreviewSrc(state.pendingHeroImage);

    state.pendingLogoImage = r.logoImage || "";
    document.getElementById("rest-logo-preview").src = state.pendingLogoImage
      ? resolvePreviewSrc(state.pendingLogoImage)
      : resolvePreviewSrc(r.heroImage || "");

    state.pendingBgImage = r.bgImage || "";
    document.getElementById("rest-bg-preview").src = state.pendingBgImage
      ? resolvePreviewSrc(state.pendingBgImage)
      : "";
    document.getElementById("rest-bg-color").value = r.bgColor || "#FAF5EE";

    /* النصوص القابلة للتعديل */
    document.getElementById("ui-search-placeholder").value = ui.searchPlaceholder || "ابحث في المنيو...";
    document.getElementById("ui-all-label").value = ui.allCategoryLabel || "الكل";
    document.getElementById("ui-tab-menu").value = ui.tabMenuLabel || "المنيو";
    document.getElementById("ui-tab-fav").value = ui.tabFavLabel || "المفضلة";
    document.getElementById("ui-tab-info").value = ui.tabInfoLabel || "المطعم";
    document.getElementById("ui-currency-label").value = ui.currencyLabel || "د.ع";
    document.getElementById("ui-fav-title").value = ui.favPageTitle || "وجباتي المفضلة";
    document.getElementById("ui-fav-empty").value = ui.favEmptyText || "قائمة المفضلة فارغة حالياً";
    document.getElementById("ui-call-title").value = ui.callBtnTitle || "اتصال مباشر";
    document.getElementById("ui-ig-title").value = ui.igBtnTitle || "إنستغرام";
    document.getElementById("ui-address-label").value = ui.addressLabel || "الموقع (اضغط للفتح على الخريطة)";
    document.getElementById("ui-hours-label").value = ui.hoursLabel || "ساعات العمل";
    document.getElementById("ui-service-label").value = ui.serviceLabel || "الضيافة والخدمة";
    document.getElementById("ui-share-label").value = ui.shareBtnLabel || "مشاركة";
    document.getElementById("ui-fav-add").value = ui.favAddLabel || "إضافة للمفضلة";
    document.getElementById("ui-fav-saved").value = ui.favSavedLabel || "في المفضلة";
    document.getElementById("ui-done-label").value = ui.doneBtnLabel || "تم";
  }

  function openMealEditor(meal) {
    var modal = document.getElementById("meal-editor-modal");
    var isEdit = Boolean(meal);
    document.getElementById("meal-editor-title").textContent = isEdit ? "تعديل الوجبة" : "إضافة وجبة جديدة";
    document.getElementById("edit-meal-id").value = isEdit ? meal.id : "";
    document.getElementById("edit-meal-name").value = isEdit ? meal.name : "";
    document.getElementById("edit-meal-price").value = isEdit ? meal.price : "";
    document.getElementById("edit-meal-desc").value = isEdit ? meal.description : "";
    document.getElementById("edit-meal-visible").checked = isEdit ? meal.visible !== false : true;
    document.getElementById("edit-meal-featured").checked = isEdit ? meal.featured === true : false;

    populateCategorySelects();
    var catSelect = document.getElementById("edit-meal-category");
    if (isEdit && meal.categoryId) {
      catSelect.value = meal.categoryId;
    } else if (state.data.categories.length > 0) {
      catSelect.value = state.data.categories[0].id;
    }

    var defaultImg = isEdit
      ? meal.image
      : (state.data.categories[0] && state.data.categories[0].image) || "assets/images/burger-smash.jpg";
    state.pendingMealImage = defaultImg;
    document.getElementById("edit-meal-preview").src = resolvePreviewSrc(defaultImg);
    document.getElementById("edit-meal-file").value = "";
    document.getElementById("edit-meal-img-hint").textContent = "يتم فحص الحجم وضغط الصورة إلى WebP/JPEG تلقائياً.";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeMealEditor() {
    var modal = document.getElementById("meal-editor-modal");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }

  function openCategoryEditor(cat) {
    var modal = document.getElementById("cat-editor-modal");
    var isEdit = Boolean(cat);
    document.getElementById("cat-editor-title").textContent = isEdit ? "تعديل التصنيف" : "إضافة تصنيف جديد";
    document.getElementById("edit-cat-id").value = isEdit ? cat.id : "";
    document.getElementById("edit-cat-name").value = isEdit ? cat.name : "";

    var defaultImg = isEdit ? cat.image : "assets/images/hero-safari.jpg";
    state.pendingCatImage = defaultImg;
    document.getElementById("edit-cat-preview").src = resolvePreviewSrc(defaultImg);
    document.getElementById("edit-cat-file").value = "";
    document.getElementById("edit-cat-img-hint").textContent = "يتم ضغط الصورة تلقائياً قبل الحفظ.";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeCategoryEditor() {
    var modal = document.getElementById("cat-editor-modal");
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }


  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function downloadBackupJson() {
    var payload = {
      app: "SAFARI_MENU_BACKUP",
      version: 2,
      exportedAt: new Date().toISOString(),
      restaurant: state.data.restaurant,
      categories: state.data.categories,
      meals: state.data.meals
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var dateStr = new Date().toISOString().slice(0, 10);
    triggerDownload(blob, "safari-menu-backup-" + dateStr + ".json");
    showToast("تم تنزيل النسخة الاحتياطية JSON.", "success");
  }

  function handleImportJson(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var parsed = JSON.parse(e.target.result);
        var check = validateMenuSchema(parsed);
        if (!check.ok) {
          showToast("فشل الاستيراد: " + check.error + " (البيانات الحالية محفوظة ولم تتغير)", "error");
          return;
        }
        state.data = ensureDefaults({
          restaurant: parsed.restaurant,
          categories: parsed.categories,
          meals: parsed.meals
        });
        if (persistData()) {
          refreshAllViews();
          showToast("تم استيراد النسخة الاحتياطية وتطبيقها بنجاح.", "success");
        }
      } catch (err) {
        showToast("ملف JSON غير صالح أو تالف. لم تتغير البيانات الحالية.", "error");
      }
    };
    reader.readAsText(file);
  }

  function refreshAllViews() {
    renderStats();
    populateCategorySelects();
    renderMealsList();
    renderBannerManager();
    renderCategoriesGrid();
    renderRestaurantForm();
  }

  function showAdminDashboard() {
    document.getElementById("auth-screen").classList.add("hidden");
    document.getElementById("admin-app").classList.remove("hidden");
    refreshAllViews();
  }

  function bindEvents() {
    document.getElementById("login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = document.getElementById("login-password").value;
      var errBox = document.getElementById("login-error");
      var submitBtn = e.target.querySelector('button[type="submit"]');

      function finishLocalLogin() {
        if (verifyPassword(input)) {
          sessionStorage.setItem(SESSION_KEY, "1");
          errBox.classList.add("hidden");
          document.getElementById("login-password").value = "";
          showAdminDashboard();
        } else {
          errBox.textContent =
            getStoredCustomPassword() !== null
              ? "الرمز غير صحيح. تأكد من الرمز المخصص ثم أعد المحاولة."
              : "الرمز غير صحيح. الرمز الافتراضي هو: " + getDefaultPassword();
          errBox.classList.remove("hidden");
        }
      }

      if (!isHttpOrigin() && !getApiBase()) {
        finishLocalLogin();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      fetch(getApiBase() + "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: input })
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (body) {
              return { status: res.status, ok: res.ok, body: body };
            });
        })
        .then(function (res) {
          if (res.ok && res.body && res.body.token) {
            state.remoteConfigured = true;
            state.authToken = res.body.token;
            errBox.classList.add("hidden");
            document.getElementById("login-password").value = "";
            showAdminDashboard();
            fetchLiveMenuFromWorker();
            return;
          }

          if (res.status === 401) {
            state.remoteConfigured = true;
            errBox.textContent = (res.body && res.body.error) || "الرمز غير صحيح.";
            errBox.classList.remove("hidden");
            return;
          }

          // إذا لم تكن واجهة Worker مضبوطة بعد (404 أو 503)، نحافظ على وضع العمل المحلي الحالي دون تعطيل اللوحة
          state.remoteConfigured = false;
          finishLocalLogin();
        })
        .catch(function () {
          state.remoteConfigured = false;
          finishLocalLogin();
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });

    document.getElementById("btn-logout").addEventListener("click", function () {
      state.authToken = "";
      sessionStorage.removeItem(SESSION_KEY);
      document.getElementById("admin-app").classList.add("hidden");
      document.getElementById("auth-screen").classList.remove("hidden");
      updateAuthHint();
    });

    document.querySelectorAll(".tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-tab");
        document.querySelectorAll(".tab-btn").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        document.querySelectorAll(".tab-panel").forEach(function (panel) {
          panel.classList.toggle("hidden", panel.id !== "tab-" + target);
        });
      });
    });

    document.getElementById("admin-meal-search").addEventListener("input", function (e) {
      state.searchQuery = e.target.value || "";
      renderMealsList();
    });
    document.getElementById("admin-meal-cat-filter").addEventListener("change", function (e) {
      state.filterCatId = e.target.value;
      renderMealsList();
    });
    document.getElementById("banner-meal-search").addEventListener("input", function (e) {
      state.bannerSearchQuery = e.target.value || "";
      renderBannerManager();
    });

    /* نافذة الوجبة */
    document.getElementById("btn-add-meal").addEventListener("click", function () {
      openMealEditor(null);
    });
    document.getElementById("close-meal-editor").addEventListener("click", closeMealEditor);
    document.getElementById("cancel-meal-editor").addEventListener("click", closeMealEditor);
    document.getElementById("edit-meal-file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      compressImageFile(file, 850, 0.8)
        .then(function (res) {
          state.pendingMealImage = res.dataUrl;
          document.getElementById("edit-meal-preview").src = res.dataUrl;
          document.getElementById("edit-meal-img-hint").textContent =
            "تم ضغط الصورة بنجاح (" + res.width + "×" + res.height + " — " + res.kb + " كيلوبايت).";
        })
        .catch(function (err) {
          showToast(err.message, "error");
        });
    });

    document.getElementById("meal-editor-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var id = document.getElementById("edit-meal-id").value;
      var name = document.getElementById("edit-meal-name").value.trim();
      var categoryId = document.getElementById("edit-meal-category").value;
      var price = Number(document.getElementById("edit-meal-price").value) || 0;
      var description = document.getElementById("edit-meal-desc").value.trim();
      var visible = document.getElementById("edit-meal-visible").checked;
      var featured = document.getElementById("edit-meal-featured").checked;
      var image = state.pendingMealImage;

      if (!name || !categoryId) return;

      if (id) {
        var existing = state.data.meals.find(function (m) {
          return m.id === id;
        });
        if (existing) {
          existing.name = name;
          existing.categoryId = categoryId;
          existing.price = price;
          existing.description = description;
          existing.visible = visible;
          existing.featured = featured;
          existing.image = image;
        }
      } else {
        state.data.meals.unshift({
          id: "meal-" + Date.now(),
          name: name,
          categoryId: categoryId,
          price: price,
          description: description,
          image: image,
          visible: visible,
          featured: featured
        });
      }

      if (persistData()) {
        closeMealEditor();
        renderStats();
        renderMealsList();
        renderBannerManager();
        renderCategoriesGrid();
        showToast(id ? "تم تحديث بيانات الوجبة." : "تمت إضافة الوجبة الجديدة.", "success");
      }
    });

    /* نافذة التصنيف */
    document.getElementById("btn-add-category").addEventListener("click", function () {
      openCategoryEditor(null);
    });
    document.getElementById("close-cat-editor").addEventListener("click", closeCategoryEditor);
    document.getElementById("cancel-cat-editor").addEventListener("click", closeCategoryEditor);
    document.getElementById("edit-cat-file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      compressImageFile(file, 750, 0.8)
        .then(function (res) {
          state.pendingCatImage = res.dataUrl;
          document.getElementById("edit-cat-preview").src = res.dataUrl;
          document.getElementById("edit-cat-img-hint").textContent =
            "تم ضغط الصورة (" + res.kb + " كيلوبايت).";
        })
        .catch(function (err) {
          showToast(err.message, "error");
        });
    });

    document.getElementById("cat-editor-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var id = document.getElementById("edit-cat-id").value;
      var name = document.getElementById("edit-cat-name").value.trim();
      if (!name) return;

      if (id) {
        var existing = state.data.categories.find(function (c) {
          return c.id === id;
        });
        if (existing) {
          existing.name = name;
          existing.image = state.pendingCatImage;
        }
      } else {
        state.data.categories.push({
          id: "cat-" + Date.now(),
          name: name,
          image: state.pendingCatImage
        });
      }

      if (persistData()) {
        closeCategoryEditor();
        renderStats();
        populateCategorySelects();
        renderCategoriesGrid();
        renderMealsList();
        renderBannerManager();
        showToast(id ? "تم تحديث التصنيف." : "تمت إضافة التصنيف الجديد.", "success");
      }
    });

    /* اللوكو والغلاف والخلفية والخريطة والنصوص */
    document.getElementById("rest-logo-file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      compressImageFile(file, 420, 0.86)
        .then(function (res) {
          state.pendingLogoImage = res.dataUrl;
          document.getElementById("rest-logo-preview").src = res.dataUrl;
          document.getElementById("rest-logo-hint").textContent =
            "تم رفع وضغط الشعار (" + res.kb + " كيلوبايت).";
        })
        .catch(function (err) {
          showToast(err.message, "error");
        });
    });

    document.getElementById("btn-reset-logo").addEventListener("click", function () {
      state.pendingLogoImage = "";
      document.getElementById("rest-logo-file").value = "";
      document.getElementById("rest-logo-preview").src = resolvePreviewSrc(state.pendingHeroImage);
      document.getElementById("rest-logo-hint").textContent = "تمت إعادة الشعار إلى اللوكو الافتراضي.";
    });

    document.getElementById("rest-hero-file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      compressImageFile(file, 1280, 0.82)
        .then(function (res) {
          state.pendingHeroImage = res.dataUrl;
          document.getElementById("rest-hero-preview").src = res.dataUrl;
          document.getElementById("rest-hero-size-hint").textContent =
            "تم ضغط صورة الغلاف (" + res.width + "×" + res.height + " — " + res.kb + " كيلوبايت).";
        })
        .catch(function (err) {
          showToast(err.message, "error");
        });
    });

    document.getElementById("rest-bg-file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      compressImageFile(file, 1280, 0.78)
        .then(function (res) {
          state.pendingBgImage = res.dataUrl;
          document.getElementById("rest-bg-preview").src = res.dataUrl;
          document.getElementById("rest-bg-hint").textContent =
            "تم رفع وضغط صورة الخلفية (" + res.kb + " كيلوبايت).";
        })
        .catch(function (err) {
          showToast(err.message, "error");
        });
    });

    document.getElementById("btn-clear-bg").addEventListener("click", function () {
      state.pendingBgImage = "";
      document.getElementById("rest-bg-file").value = "";
      document.getElementById("rest-bg-preview").src = "";
      document.getElementById("rest-bg-hint").textContent = "تمت إزالة صورة الخلفية.";
    });

    document.getElementById("btn-reset-bgcolor").addEventListener("click", function () {
      document.getElementById("rest-bg-color").value = "#FAF5EE";
    });

    document.getElementById("btn-gen-osm").addEventListener("click", function () {
      var addr = document.getElementById("rest-address").value.trim();
      document.getElementById("rest-map-url").value =
        "https://www.openstreetmap.org/search?query=" + encodeURIComponent(addr || "البصرة");
      showToast("تم توليد رابط خرائط OpenStreetMap من العنوان.", "success");
    });

    document.getElementById("restaurant-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var r = state.data.restaurant;
      r.nameAr = document.getElementById("rest-name-ar").value.trim();
      r.nameEn = document.getElementById("rest-name-en").value.trim();
      r.tagline = document.getElementById("rest-tagline").value.trim();
      r.aboutText = document.getElementById("rest-about").value.trim();
      r.phone = document.getElementById("rest-phone").value.trim();
      r.instagram = document.getElementById("rest-instagram").value.trim();
      r.address = document.getElementById("rest-address").value.trim();
      r.mapUrl = document.getElementById("rest-map-url").value.trim();
      r.workingHours = document.getElementById("rest-hours").value.trim();
      r.deliveryInfo = document.getElementById("rest-delivery").value.trim();
      r.heroImage = state.pendingHeroImage;
      r.logoImage = state.pendingLogoImage;
      r.bgImage = state.pendingBgImage;
      r.bgColor = document.getElementById("rest-bg-color").value || "#FAF5EE";

      r.uiTexts = {
        searchPlaceholder: document.getElementById("ui-search-placeholder").value.trim(),
        allCategoryLabel: document.getElementById("ui-all-label").value.trim(),
        tabMenuLabel: document.getElementById("ui-tab-menu").value.trim(),
        tabFavLabel: document.getElementById("ui-tab-fav").value.trim(),
        tabInfoLabel: document.getElementById("ui-tab-info").value.trim(),
        currencyLabel: document.getElementById("ui-currency-label").value.trim(),
        favPageTitle: document.getElementById("ui-fav-title").value.trim(),
        favEmptyText: document.getElementById("ui-fav-empty").value.trim(),
        callBtnTitle: document.getElementById("ui-call-title").value.trim(),
        igBtnTitle: document.getElementById("ui-ig-title").value.trim(),
        addressLabel: document.getElementById("ui-address-label").value.trim(),
        hoursLabel: document.getElementById("ui-hours-label").value.trim(),
        serviceLabel: document.getElementById("ui-service-label").value.trim(),
        shareBtnLabel: document.getElementById("ui-share-label").value.trim(),
        favAddLabel: document.getElementById("ui-fav-add").value.trim(),
        favSavedLabel: document.getElementById("ui-fav-saved").value.trim(),
        doneBtnLabel: document.getElementById("ui-done-label").value.trim()
      };

      if (persistData()) {
        updateAuthHint();
        showToast("تم حفظ جميع التعديلات والصور والنصوص بنجاح.", "success");
      }
    });

    /* النسخ الاحتياطي */
    document.getElementById("btn-download-json").addEventListener("click", downloadBackupJson);

    document.getElementById("input-import-json").addEventListener("change", function (e) {
      var file = e.target.files[0];
      handleImportJson(file);
      e.target.value = "";
    });

    document.getElementById("btn-reset-default").addEventListener("click", function () {
      if (!confirm("هل تريد استعادة جميع الوجبات والتصنيفات الافتراضية؟ سيتم استبدال التعديلات الحالية.")) return;
      state.data = clone(window.SAFARI_DEFAULT_DATA);
      if (persistData()) {
        refreshAllViews();
        showToast("تمت استعادة البيانات الافتراضية بنجاح.", "success");
      }
    });

    /* تغيير رمز الدخول */
    document.getElementById("password-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var curr = document.getElementById("pw-current").value;
      var next = document.getElementById("pw-new").value;
      var conf = document.getElementById("pw-confirm").value;

      if (!state.remoteConfigured && !verifyPassword(curr)) {
        showToast("الرمز الحالي غير صحيح.", "error");
        return;
      }
      if (next.length < 4) {
        showToast("الرمز الجديد يجب أن يكون 4 أحرف أو أرقام على الأقل.", "error");
        return;
      }
      if (next !== conf) {
        showToast("الرمزان غير متطابقين.", "error");
        return;
      }
      savePassword(next);
      document.getElementById("password-form").reset();
      updateAuthHint();
      showToast(
        state.remoteConfigured
          ? "تم حفظ الرمز محلياً؛ لتحديث رمز الدخول في النشر الحي عدّل ADMIN_PASSWORD في أسرار Cloudflare Worker."
          : "تم تغيير رمز الدخول بنجاح.",
        "success"
      );
    });

    document.getElementById("btn-reset-password").addEventListener("click", function () {
      var defPw = getDefaultPassword();
      if (!confirm("هل تريد استعادة الرمز الافتراضي (" + defPw + ")؟")) return;
      clearCustomPassword();
      document.getElementById("password-form").reset();
      updateAuthHint();
      showToast("تمت استعادة الرمز الافتراضي: " + defPw, "success");
    });
  }

  function init() {
    state.data = loadData();
    updateAuthHint();
    bindEvents();

    Promise.all([checkRemoteHealth(), fetchPublicMenuJson()]).then(function () {
      // في الوضع المتصل مع Cloudflare Worker نطلب تسجيل الدخول للحصول على توكن الجلسة في الذاكرة؛
      // أما في الوضع المحلي (بدون Worker) فيستمر سلوك الجلسة المعتاد دون أي تغيير.
      if (!state.remoteConfigured && sessionStorage.getItem(SESSION_KEY) === "1") {
        showAdminDashboard();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
