(function () {
  "use strict";

  var ADMIN_DATA_KEY = "safari_menu_data_v1";
  var CACHE_KEY = "safari_menu_cache_v1";
  var PASS_KEY = "safari_admin_pass_v1";
  var AUTH_SESSION_KEY = "safari_admin_auth_v1";
  var DEFAULT_PASS = "SAFARI1993";
  var DEFAULT_WHATSAPP = "07726151606";
  var DEFAULT_DELIVERY_FEE = 2000;

  var state = {
    data: null,
    mealSearch: "",
    mealCatFilter: "all",
    toastTimer: null
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function showToast(msg) {
    var el = document.getElementById("admin-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 2600);
  }

  function getAdminPass() {
    try {
      var saved = localStorage.getItem(PASS_KEY);
      if (saved && saved.trim()) return saved;
    } catch (e) {}
    return DEFAULT_PASS;
  }

  function setAdminPass(nextPass) {
    try {
      localStorage.setItem(PASS_KEY, nextPass);
    } catch (e) {}
  }

  function formatWhatsappIntl(phone) {
    var digits = String(phone || DEFAULT_WHATSAPP).replace(/\D/g, "");
    if (!digits) digits = DEFAULT_WHATSAPP;
    if (digits.indexOf("00") === 0) digits = digits.slice(2);
    if (digits.indexOf("0") === 0) digits = "964" + digits.slice(1);
    else if (/^7\d{9}$/.test(digits)) digits = "964" + digits;
    return digits;
  }

  function normalizeData(raw) {
    var data = clone(raw);
    if (!data.restaurant) data.restaurant = {};
    if (!String(data.restaurant.whatsapp || "").trim()) {
      data.restaurant.whatsapp = DEFAULT_WHATSAPP;
    }
    var fee = Number(data.restaurant.deliveryFee);
    if (data.restaurant.deliveryFee === undefined || data.restaurant.deliveryFee === "" || isNaN(fee) || fee < 0) {
      data.restaurant.deliveryFee = DEFAULT_DELIVERY_FEE;
    } else {
      data.restaurant.deliveryFee = fee;
    }
    if (!Array.isArray(data.categories)) data.categories = [];
    if (!Array.isArray(data.meals)) data.meals = [];
    return data;
  }

  function loadInitialData() {
    try {
      var localAdmin = localStorage.getItem(ADMIN_DATA_KEY);
      if (localAdmin) {
        var parsed = JSON.parse(localAdmin);
        if (parsed && parsed.restaurant && Array.isArray(parsed.meals)) {
          return Promise.resolve(normalizeData(parsed));
        }
      }
    } catch (e) {}

    if (/^https?:/i.test(window.location.protocol) && typeof fetch === "function") {
      return fetch("../menu.json", { cache: "no-store" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(normalizeData)
        .catch(function () {
          return normalizeData(window.SAFARI_DEFAULT_DATA);
        });
    }
    return Promise.resolve(normalizeData(window.SAFARI_DEFAULT_DATA));
  }

  function saveAllChanges() {
    readSettingsFromForm();
    try {
      var jsonStr = JSON.stringify(state.data);
      localStorage.setItem(ADMIN_DATA_KEY, jsonStr);
      localStorage.setItem(CACHE_KEY, jsonStr);
      showToast("تم حفظ التعديلات بنجاح وتحديث المنيو");
    } catch (e) {
      showToast("تعذر الحفظ في ذاكرة المتصفح");
    }
  }

  function downloadMenuJson() {
    readSettingsFromForm();
    var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "menu.json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
    showToast("تم تنزيل ملف menu.json");
  }

  function updateWhatsappPreview() {
    var waInput = document.getElementById("cfg-whatsapp");
    var preview = document.getElementById("cfg-whatsapp-preview");
    if (!waInput || !preview) return;
    var intl = formatWhatsappIntl(waInput.value);
    preview.textContent = "رابط الإرسال: https://wa.me/" + intl;
  }

  function populateSettingsForm() {
    var r = state.data.restaurant || {};
    document.getElementById("cfg-delivery-fee").value =
      r.deliveryFee !== undefined ? r.deliveryFee : DEFAULT_DELIVERY_FEE;
    document.getElementById("cfg-whatsapp").value = r.whatsapp || DEFAULT_WHATSAPP;
    document.getElementById("cfg-name-ar").value = r.nameAr || "";
    document.getElementById("cfg-name-en").value = r.nameEn || "";
    document.getElementById("cfg-phone").value = r.phone || "";
    document.getElementById("cfg-instagram").value = r.instagram || "";
    document.getElementById("cfg-tagline").value = r.tagline || "";
    document.getElementById("cfg-address").value = r.address || "";
    document.getElementById("cfg-hours").value = r.workingHours || "";
    document.getElementById("cfg-delivery-info").value = r.deliveryInfo || "";
    updateWhatsappPreview();
  }

  function readSettingsFromForm() {
    var r = state.data.restaurant || (state.data.restaurant = {});
    var feeRaw = Number(document.getElementById("cfg-delivery-fee").value);
    r.deliveryFee = !isNaN(feeRaw) && feeRaw >= 0 ? feeRaw : DEFAULT_DELIVERY_FEE;
    var waVal = document.getElementById("cfg-whatsapp").value.trim();
    r.whatsapp = waVal || DEFAULT_WHATSAPP;
    r.nameAr = document.getElementById("cfg-name-ar").value.trim() || "سفاري";
    r.nameEn = document.getElementById("cfg-name-en").value.trim() || "SAFARI";
    r.phone = document.getElementById("cfg-phone").value.trim();
    r.instagram = document.getElementById("cfg-instagram").value.trim();
    r.tagline = document.getElementById("cfg-tagline").value.trim();
    r.address = document.getElementById("cfg-address").value.trim();
    r.workingHours = document.getElementById("cfg-hours").value.trim();
    r.deliveryInfo = document.getElementById("cfg-delivery-info").value.trim();
  }

  function populateCategoryFilter() {
    var select = document.getElementById("admin-meal-cat-filter");
    if (!select) return;
    var curr = state.mealCatFilter;
    select.innerHTML = '<option value="all">كل التصنيفات</option>';
    state.data.categories.forEach(function (cat) {
      var opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      select.appendChild(opt);
    });
    select.value = curr;
  }

  function renderMealsEditor() {
    var list = document.getElementById("admin-meals-list");
    if (!list) return;
    list.innerHTML = "";

    var query = state.mealSearch.trim().toLowerCase();
    var filtered = state.data.meals.filter(function (m) {
      var catOk = state.mealCatFilter === "all" || m.categoryId === state.mealCatFilter;
      var qOk = !query || String(m.name + " " + (m.description || "")).toLowerCase().indexOf(query) !== -1;
      return catOk && qOk;
    });

    filtered.forEach(function (meal) {
      var card = document.createElement("div");
      card.className = "item-editor-card";

      var grid = document.createElement("div");
      grid.className = "item-editor-grid";

      var nameField = document.createElement("div");
      nameField.className = "field";
      nameField.innerHTML = "<label>اسم الوجبة</label>";
      var nameIn = document.createElement("input");
      nameIn.type = "text";
      nameIn.value = meal.name || "";
      nameIn.addEventListener("input", function () {
        meal.name = nameIn.value;
      });
      nameField.appendChild(nameIn);

      var priceField = document.createElement("div");
      priceField.className = "field";
      priceField.innerHTML = "<label>السعر (د.ع)</label>";
      var priceIn = document.createElement("input");
      priceIn.type = "number";
      priceIn.min = "0";
      priceIn.step = "250";
      priceIn.value = Number(meal.price) || 0;
      priceIn.addEventListener("input", function () {
        meal.price = Math.max(0, Number(priceIn.value) || 0);
      });
      priceField.appendChild(priceIn);

      var catField = document.createElement("div");
      catField.className = "field";
      catField.innerHTML = "<label>التصنيف</label>";
      var catSel = document.createElement("select");
      state.data.categories.forEach(function (cat) {
        var opt = document.createElement("option");
        opt.value = cat.id;
        opt.textContent = cat.name;
        catSel.appendChild(opt);
      });
      catSel.value = meal.categoryId || (state.data.categories[0] && state.data.categories[0].id) || "";
      catSel.addEventListener("change", function () {
        meal.categoryId = catSel.value;
      });
      catField.appendChild(catSel);

      var imgField = document.createElement("div");
      imgField.className = "field";
      imgField.innerHTML = "<label>مسار الصورة</label>";
      var imgIn = document.createElement("input");
      imgIn.type = "text";
      imgIn.dir = "ltr";
      imgIn.value = meal.image || "";
      imgIn.addEventListener("input", function () {
        meal.image = imgIn.value.trim();
      });
      imgField.appendChild(imgIn);

      var descField = document.createElement("div");
      descField.className = "field full-span";
      descField.innerHTML = "<label>الوصف</label>";
      var descIn = document.createElement("input");
      descIn.type = "text";
      descIn.value = meal.description || "";
      descIn.addEventListener("input", function () {
        meal.description = descIn.value;
      });
      descField.appendChild(descIn);

      grid.appendChild(nameField);
      grid.appendChild(priceField);
      grid.appendChild(catField);
      grid.appendChild(imgField);
      grid.appendChild(descField);

      var footer = document.createElement("div");
      footer.className = "item-editor-footer";

      var checks = document.createElement("div");
      checks.className = "toggle-checks";

      var visLabel = document.createElement("label");
      visLabel.className = "toggle-check";
      var visCb = document.createElement("input");
      visCb.type = "checkbox";
      visCb.checked = meal.visible !== false;
      visCb.addEventListener("change", function () {
        meal.visible = visCb.checked;
      });
      visLabel.appendChild(visCb);
      visLabel.appendChild(document.createTextNode("متوفر في المنيو"));

      var featLabel = document.createElement("label");
      featLabel.className = "toggle-check";
      var featCb = document.createElement("input");
      featCb.type = "checkbox";
      featCb.checked = meal.featured === true;
      featCb.addEventListener("change", function () {
        meal.featured = featCb.checked;
      });
      featLabel.appendChild(featCb);
      featLabel.appendChild(document.createTextNode("إظهار في البنر الإعلاني"));

      checks.appendChild(visLabel);
      checks.appendChild(featLabel);

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger-ghost";
      delBtn.textContent = "حذف";
      delBtn.addEventListener("click", function () {
        state.data.meals = state.data.meals.filter(function (x) {
          return x.id !== meal.id;
        });
        renderMealsEditor();
      });

      footer.appendChild(checks);
      footer.appendChild(delBtn);

      card.appendChild(grid);
      card.appendChild(footer);
      list.appendChild(card);
    });
  }

  function renderCategoriesEditor() {
    var list = document.getElementById("admin-cats-list");
    if (!list) return;
    list.innerHTML = "";

    state.data.categories.forEach(function (cat, idx) {
      var card = document.createElement("div");
      card.className = "item-editor-card";

      var grid = document.createElement("div");
      grid.className = "item-editor-grid";

      var nameField = document.createElement("div");
      nameField.className = "field";
      nameField.innerHTML = "<label>اسم التصنيف</label>";
      var nameIn = document.createElement("input");
      nameIn.type = "text";
      nameIn.value = cat.name || "";
      nameIn.addEventListener("input", function () {
        cat.name = nameIn.value;
        populateCategoryFilter();
      });
      nameField.appendChild(nameIn);

      var imgField = document.createElement("div");
      imgField.className = "field";
      imgField.innerHTML = "<label>صورة التصنيف</label>";
      var imgIn = document.createElement("input");
      imgIn.type = "text";
      imgIn.dir = "ltr";
      imgIn.value = cat.image || "";
      imgIn.addEventListener("input", function () {
        cat.image = imgIn.value.trim();
      });
      imgField.appendChild(imgIn);

      var ordField = document.createElement("div");
      ordField.className = "field";
      ordField.innerHTML = "<label>الترتيب</label>";
      var ordIn = document.createElement("input");
      ordIn.type = "number";
      ordIn.min = "1";
      ordIn.value = typeof cat.order === "number" ? cat.order : idx + 1;
      ordIn.addEventListener("input", function () {
        cat.order = Number(ordIn.value) || idx + 1;
      });
      ordField.appendChild(ordIn);

      grid.appendChild(nameField);
      grid.appendChild(imgField);
      grid.appendChild(ordField);

      var footer = document.createElement("div");
      footer.className = "item-editor-footer";
      var idInfo = document.createElement("small");
      idInfo.className = "field-hint";
      idInfo.textContent = "المعرف: " + cat.id;

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger-ghost";
      delBtn.textContent = "حذف التصنيف";
      delBtn.addEventListener("click", function () {
        if (state.data.categories.length <= 1) {
          showToast("يجب بقاء تصنيف واحد على الأقل");
          return;
        }
        state.data.categories = state.data.categories.filter(function (c) {
          return c.id !== cat.id;
        });
        renderCategoriesEditor();
        populateCategoryFilter();
        renderMealsEditor();
      });

      footer.appendChild(idInfo);
      footer.appendChild(delBtn);

      card.appendChild(grid);
      card.appendChild(footer);
      list.appendChild(card);
    });
  }

  function bindTabsAndActions() {
    document.querySelectorAll(".admin-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.getAttribute("data-tab");
        document.querySelectorAll(".admin-tab").forEach(function (t) {
          t.classList.toggle("is-active", t === tab);
        });
        document.querySelectorAll(".admin-panel").forEach(function (p) {
          p.classList.toggle("is-active", p.id === "panel-" + target);
        });
      });
    });

    document.getElementById("cfg-whatsapp").addEventListener("input", updateWhatsappPreview);
    document.getElementById("admin-save-btn").addEventListener("click", saveAllChanges);
    document.getElementById("admin-download-json-btn").addEventListener("click", downloadMenuJson);
    document.getElementById("admin-download-json-btn-2").addEventListener("click", downloadMenuJson);

    document.getElementById("admin-meal-search").addEventListener("input", function (e) {
      state.mealSearch = e.target.value || "";
      renderMealsEditor();
    });
    document.getElementById("admin-meal-cat-filter").addEventListener("change", function (e) {
      state.mealCatFilter = e.target.value || "all";
      renderMealsEditor();
    });

    document.getElementById("admin-add-meal-btn").addEventListener("click", function () {
      var firstCat = state.data.categories[0] ? state.data.categories[0].id : "cat-burgers";
      state.data.meals.unshift({
        id: "meal-" + Date.now(),
        categoryId: firstCat,
        name: "وجبة جديدة",
        description: "وصف الوجبة",
        price: 5000,
        image: "assets/images/burger-smash.jpg",
        visible: true,
        featured: false,
        order: state.data.meals.length + 1
      });
      renderMealsEditor();
      showToast("تمت إضافة وجبة جديدة — عدّل بياناتها ثم اضغط حفظ التعديلات");
    });

    document.getElementById("admin-add-cat-btn").addEventListener("click", function () {
      state.data.categories.push({
        id: "cat-" + Date.now(),
        name: "تصنيف جديد",
        image: "assets/images/hero-safari.jpg",
        order: state.data.categories.length + 1
      });
      renderCategoriesEditor();
      populateCategoryFilter();
      showToast("تمت إضافة تصنيف جديد");
    });

    document.getElementById("admin-reset-default-btn").addEventListener("click", function () {
      try {
        localStorage.removeItem(ADMIN_DATA_KEY);
        localStorage.removeItem(CACHE_KEY);
      } catch (e) {}
      loadInitialData().then(function (data) {
        state.data = data;
        populateSettingsForm();
        populateCategoryFilter();
        renderMealsEditor();
        renderCategoriesEditor();
        showToast("تمت استعادة البيانات الافتراضية");
      });
    });

    document.getElementById("admin-change-pass-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var curr = document.getElementById("sec-current-pass").value;
      var next = document.getElementById("sec-new-pass").value.trim();
      if (curr !== getAdminPass()) {
        showToast("الرمز الحالي غير صحيح");
        return;
      }
      if (next.length < 4) {
        showToast("الرمز الجديد يجب أن يكون 4 أحرف على الأقل");
        return;
      }
      setAdminPass(next);
      document.getElementById("sec-current-pass").value = "";
      document.getElementById("sec-new-pass").value = "";
      showToast("تم تحديث رمز لوحة التحكم بنجاح");
    });

    document.getElementById("admin-logout-btn").addEventListener("click", function () {
      try {
        sessionStorage.removeItem(AUTH_SESSION_KEY);
      } catch (e) {}
      document.getElementById("admin-app").hidden = true;
      document.getElementById("admin-auth-screen").hidden = false;
      document.getElementById("admin-pass-input").value = "";
    });
  }

  function enterDashboard() {
    document.getElementById("admin-auth-screen").hidden = true;
    document.getElementById("admin-app").hidden = false;
    loadInitialData().then(function (data) {
      state.data = data;
      populateSettingsForm();
      populateCategoryFilter();
      renderMealsEditor();
      renderCategoriesEditor();
    });
  }

  function init() {
    bindTabsAndActions();

    var authed = false;
    try {
      authed = sessionStorage.getItem(AUTH_SESSION_KEY) === "1";
    } catch (e) {}

    if (authed) {
      enterDashboard();
    }

    document.getElementById("admin-login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var pass = document.getElementById("admin-pass-input").value;
      var errEl = document.getElementById("admin-auth-error");
      if (pass === getAdminPass()) {
        errEl.textContent = "";
        try {
          sessionStorage.setItem(AUTH_SESSION_KEY, "1");
        } catch (err) {}
        enterDashboard();
      } else {
        errEl.textContent = "الرمز غير صحيح";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
