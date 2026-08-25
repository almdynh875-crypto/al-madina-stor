(function () {
  "use strict";
  var DATA = window.STORE_DATA;
  var settings = DATA.settings || {};
  var currency = settings.currency || "";
  var CART_KEY = "standalone_store_cart";
  var selectedVariants = {};

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveCart(cart) { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
  function cartCount() { return getCart().reduce(function (s, i) { return s + i.qty; }, 0); }

  function findProduct(id) {
    return (DATA.products || []).find(function (p) { return String(p.id) === String(id); });
  }
  function findCategory(id) {
    return (DATA.categories || []).find(function (c) { return String(c.id) === String(id); });
  }

  function money(v) { return v + " " + currency; }

  function navHref(item) {
    if (item.type === "home") return "#home";
    if (item.type === "shop") return "#shop";
    if (item.type === "category") {
      var m = (item.target || "").match(/category=([\w-]+)/);
      return m ? "#shop/" + m[1] : "#shop";
    }
    if (item.type === "external") return item.target || "#";
    return "#home"; // صفحات مخصّصة (page) غير مدعومة داخل الملف المستقل
  }

  function header() {
    var navItems = (DATA.navigation && DATA.navigation.length)
      ? DATA.navigation
      : [{ label: "الرئيسية", type: "home" }, { label: "المتجر", type: "shop" }];
    var navHtml = navItems.map(function (item) {
      var label = settings.rtl && item.label_ar ? item.label_ar : item.label;
      return '<a href="' + navHref(item) + '">' + label + "</a>";
    }).join("");
    return (
      '<header class="site-header"><div class="container header-inner">' +
      '<a href="#home" class="logo">' + (settings.rtl ? (settings.store_name_ar || settings.store_name) : settings.store_name) + "</a>" +
      '<nav class="main-nav">' + navHtml + "</nav>" +
      '<div class="header-actions"><a class="icon-btn cart-btn" href="#cart">🛒 <span>' + cartCount() + "</span></a></div>" +
      "</div></header>"
    );
  }
  function footer() {
    return '<footer class="site-footer"><div class="container footer-bottom">' +
      (settings.store_name || "المتجر") + " - متجر إلكتروني مستقل</div></footer>";
  }

  function renderSection(section) {
    var type = section.type;
    if (type === "announcement_bar") {
      return '<div class="announcement-bar">' + (section.title || "") + "</div>";
    }
    if (type === "hero_banner") {
      var style = section.image ? ' style="background-image:url(\'' + section.image + '\')"' : "";
      return '<section class="hero"' + style + '><div class="container hero-inner"><h1>' + (section.title || "") +
        "</h1><p>" + (section.subtitle || "") + "</p>" +
        (section.button_text ? '<a class="btn btn-primary" href="#shop">' + section.button_text + "</a>" : "") +
        "</div></section>";
    }
    if (type === "featured_categories") {
      var cats = DATA.categories || [];
      return '<section class="container section"><h2>' + (section.title || "تسوق حسب التصنيف") + '</h2><div class="category-grid">' +
        cats.map(function (c) {
          var img = c.image ? '<img src="' + c.image + '">' : '<div class="category-placeholder">' + (c.name || "?").charAt(0) + "</div>";
          return '<a class="category-card" href="#shop/' + c.id + '">' + img + "<span>" + (settings.rtl ? (c.name_ar || c.name) : c.name) + "</span></a>";
        }).join("") + "</div></section>";
    }
    if (type === "featured_products" || type === "new_arrivals" || type === "best_sellers") {
      var filterKey = type === "featured_products" ? "featured" : (type === "new_arrivals" ? "is_new" : "best_seller");
      var list = (DATA.products || []).filter(function (p) { return p[filterKey]; }).slice(0, 8);
      return '<section class="container section"><h2>' + (section.title || "") + '</h2><div class="product-grid">' +
        (list.map(productCard).join("") || "<p>لا توجد منتجات في هذا القسم بعد.</p>") + "</div></section>";
    }
    if (type === "promo_banner") {
      var pStyle = section.image ? ' style="background-image:url(\'' + section.image + '\')"' : "";
      return '<section class="promo-banner"' + pStyle + '><div class="container"><h2>' + (section.title || "") +
        "</h2><p>" + (section.subtitle || "") + "</p>" +
        (section.button_text ? '<a class="btn btn-accent" href="#shop">' + section.button_text + "</a>" : "") +
        "</div></section>";
    }
    if (type === "newsletter") {
      return '<section class="newsletter container section"><h2>' + (section.title || "") +
        '</h2><form onsubmit="event.preventDefault(); alert(\'شكرًا لاشتراكك!\');">' +
        '<input type="email" placeholder="بريدك الإلكتروني" required><button class="btn btn-primary" type="submit">اشتراك</button></form></section>';
    }
    return ""; // نوع قسم غير معروف - يتجاهل بدل ما يكسر الصفحة
  }

  function viewHome() {
    var sections = (DATA.homepage && DATA.homepage.sections) || [];
    sections = sections.slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    var html = sections.filter(function (s) { return s.enabled; }).map(renderSection).join("");
    return html || viewShop();
  }

  function productCard(p) {
    var img = (p.images && p.images[0]) || "";
    var imgHtml = img ? '<img src="' + img + '" loading="lazy">' : '<div class="product-placeholder">' + (p.name || "?").charAt(0) + "</div>";
    return (
      '<div class="product-card">' +
      '<a href="#product/' + p.id + '" class="product-thumb">' + imgHtml +
      (p.is_new ? '<span class="badge badge-new">جديد</span>' : "") +
      (p.old_price ? '<span class="badge badge-sale">خصم</span>' : "") + "</a>" +
      '<div class="product-info">' +
      '<a href="#product/' + p.id + '" class="product-name">' + (settings.rtl ? (p.name_ar || p.name) : p.name) + "</a>" +
      '<div class="product-price"><span class="price">' + money(p.price) + "</span>" +
      (p.old_price ? '<span class="old-price">' + money(p.old_price) + "</span>" : "") + "</div>" +
      '<button class="btn btn-small btn-primary" onclick="App.quickAdd(\'' + p.id + '\')">أضف للسلة</button>' +
      "</div></div>"
    );
  }

  function viewShop(categoryId) {
    var products = DATA.products || [];
    if (categoryId) products = products.filter(function (p) { return String(p.category_id) === String(categoryId); });
    var cats = DATA.categories || [];
    return (
      '<main class="container section"><div class="shop-layout"><aside class="shop-filters"><h3>التصنيفات</h3><ul class="filter-list">' +
      '<li><a href="#shop">الكل</a></li>' +
      cats.map(function (c) { return '<li><a href="#shop/' + c.id + '">' + (settings.rtl ? (c.name_ar || c.name) : c.name) + "</a></li>"; }).join("") +
      "</ul></aside><div class=\"shop-main\"><div class=\"product-grid\">" +
      (products.map(productCard).join("") || '<p class="empty-state">لا توجد منتجات.</p>') +
      "</div></div></div></main>"
    );
  }

  function viewProduct(id) {
    var p = findProduct(id);
    if (!p) return '<main class="container section"><p>المنتج غير موجود.</p></main>';
    var images = p.images || [];
    var colors = (p.variants || []).filter(function (v) { return v.type === "color"; });
    var sizes = (p.variants || []).filter(function (v) { return v.type === "size"; });
    return (
      '<main class="container section"><div class="product-detail-grid">' +
      '<div class="product-gallery"><div class="main-image">' +
      (images[0] ? '<img id="main-image-tag" src="' + images[0] + '">' : '<div class="product-placeholder large">' + p.name.charAt(0) + "</div>") +
      "</div>" + (images.length > 1 ? '<div class="thumb-row">' + images.map(function (i) {
        return '<img class="thumb" src="' + i + '" onclick="document.getElementById(\'main-image-tag\').src=this.src">';
      }).join("") + "</div>" : "") + "</div>" +
      '<div class="product-summary"><h1>' + (settings.rtl ? (p.name_ar || p.name) : p.name) + "</h1>" +
      '<div class="product-price large"><span class="price">' + money(p.price) + "</span>" +
      (p.old_price ? '<span class="old-price">' + money(p.old_price) + "</span>" : "") + "</div>" +
      "<p>" + (p.short_description || "") + "</p>" +
      (colors.length ? '<div class="variant-group"><label>اللون</label><div class="variant-options">' +
        colors.map(function (v) { return '<button class="variant-btn" data-value="' + v.value + '" onclick="App.selectVariant(this,\'color\')">' + v.value + "</button>"; }).join("") + "</div></div>" : "") +
      (sizes.length ? '<div class="variant-group"><label>المقاس</label><div class="variant-options">' +
        sizes.map(function (v) { return '<button class="variant-btn" data-value="' + v.value + '" onclick="App.selectVariant(this,\'size\')">' + v.value + "</button>"; }).join("") + "</div></div>" : "") +
      '<div class="qty-row"><label>الكمية</label><div class="qty-selector"><button onclick="App.changeQty(-1)">-</button>' +
      '<input type="number" id="qty-input" value="1" min="1"><button onclick="App.changeQty(1)">+</button></div></div>' +
      '<div class="product-actions"><button class="btn btn-primary btn-large" onclick="App.addFromDetail(\'' + p.id + '\')">أضف للسلة</button>' +
      '<button class="btn btn-accent btn-large" onclick="App.buyNow(\'' + p.id + '\')">اشتري الآن</button></div>' +
      '<div class="product-description"><h3>الوصف</h3><p>' + (p.description || "") + "</p></div>" +
      "</div></div></main>"
    );
  }

  function viewCart() {
    var cart = getCart();
    if (cart.length === 0) {
      return '<main class="container section"><h1>السلة</h1><p class="empty-state">السلة فارغة. <a href="#shop">تابع التسوق</a></p></main>';
    }
    var subtotal = 0;
    var linesHtml = cart.map(function (item) {
      subtotal += item.price * item.qty;
      var variantText = Object.keys(item.variant || {}).map(function (k) { return k + ": " + item.variant[k]; }).join("، ");
      return '<div class="cart-line"><img src="' + (item.image || "") + '" onerror="this.style.display=\'none\'">' +
        '<div class="cart-line-info"><strong>' + item.name + "</strong>" + (variantText ? '<div class="cart-line-variant">' + variantText + "</div>" : "") +
        '<div class="cart-qty"><button onclick="App.updateLineQty(\'' + item.key + '\',-1)">-</button><span>' + item.qty +
        '</span><button onclick="App.updateLineQty(\'' + item.key + '\',1)">+</button></div></div>' +
        "<div>" + money((item.price * item.qty).toFixed(2)) + '</div><button class="cart-remove" onclick="App.removeLine(\'' + item.key + '\')">✕</button></div>';
    }).join("");
    return '<main class="container section"><h1>السلة</h1><div>' + linesHtml + '</div>' +
      '<div class="cart-summary"><div class="summary-row"><span>الإجمالي الفرعي</span><span>' + money(subtotal.toFixed(2)) + '</span></div>' +
      '<a href="#checkout" class="btn btn-primary btn-large">إتمام الطلب</a></div></main>';
  }

  function viewCheckout() {
    var cart = getCart();
    if (cart.length === 0) { window.location.hash = "#cart"; return ""; }
    var subtotal = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var itemsHtml = cart.map(function (item) {
      var variantText = Object.keys(item.variant || {}).map(function (k) { return k + ": " + item.variant[k]; }).join("، ");
      return '<div class="summary-row"><span>' + item.name + (variantText ? " (" + variantText + ")" : "") + " × " + item.qty +
        "</span><span>" + money((item.price * item.qty).toFixed(2)) + "</span></div>";
    }).join("");
    return (
      '<main class="container section"><h1>إتمام الطلب</h1><div class="checkout-layout">' +
      '<form class="checkout-form" onsubmit="return false;">' +
      "<label>الاسم بالكامل *</label><input type=\"text\" id=\"f-name\" required>" +
      "<label>رقم الهاتف *</label><input type=\"tel\" id=\"f-phone\" required>" +
      "<label>المدينة *</label><input type=\"text\" id=\"f-city\" required onchange=\"App.updateShipping()\">" +
      "<label>العنوان بالتفصيل *</label><textarea id=\"f-address\" required></textarea>" +
      "<label>ملاحظات</label><textarea id=\"f-notes\"></textarea>" +
      "</form><div class=\"order-summary\"><h3>ملخص الطلب</h3>" + itemsHtml +
      '<div class="summary-row"><span>الإجمالي الفرعي</span><span id="co-subtotal">' + money(subtotal.toFixed(2)) + '</span></div>' +
      '<div class="summary-row"><span>الشحن</span><span id="co-shipping">0.00 ' + currency + '</span></div>' +
      '<div class="summary-row total"><span>الإجمالي</span><span id="co-total">' + money(subtotal.toFixed(2)) + '</span></div>' +
      '<button class="btn btn-primary btn-large" onclick="App.submitOrder()">إتمام الطلب عبر واتساب</button>' +
      "</div></div></main>"
    );
  }

  function computeShipping(city, subtotal) {
    var ship = DATA.shipping || {};
    var free = parseFloat(ship.free_shipping_threshold || 0);
    if (free && subtotal >= free) return 0;
    if (ship.mode === "flat") return parseFloat(ship.flat_rate || 0);
    if (ship.mode === "city_based") {
      var rule = (ship.rules || []).find(function (r) { return (r.city || "").toLowerCase() === (city || "").toLowerCase(); });
      return rule ? parseFloat(rule.cost) : parseFloat(ship.flat_rate || 0);
    }
    return 0;
  }

  function updateShipping() {
    var city = document.getElementById("f-city").value;
    var cart = getCart();
    var subtotal = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var cost = computeShipping(city, subtotal);
    document.getElementById("co-shipping").textContent = money(cost.toFixed(2));
    document.getElementById("co-total").textContent = money((subtotal + cost).toFixed(2));
  }

  function submitOrder() {
    var name = document.getElementById("f-name").value.trim();
    var phone = document.getElementById("f-phone").value.trim();
    var city = document.getElementById("f-city").value.trim();
    var address = document.getElementById("f-address").value.trim();
    if (!name || !phone || !address) { alert("من فضلك أدخل الاسم ورقم الهاتف والعنوان."); return; }

    var cart = getCart();
    var subtotal = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
    var shippingCost = computeShipping(city, subtotal);
    var total = subtotal + shippingCost;
    var orderId = "ORD-" + Date.now();
    var date = new Date().toLocaleString("ar-EG");

    var productsBlock = cart.map(function (item, idx) {
      var variantText = Object.keys(item.variant || {}).map(function (k) { return k + ": " + item.variant[k]; }).join("، ");
      return (idx + 1) + ". " + item.name + (variantText ? " (" + variantText + ")" : "") + " × " + item.qty + " - " + money(item.price);
    }).join("\n");

    var template = settings.whatsapp_template ||
      "طلب رقم {order_id}\nالعميل: {customer_name}\nالهاتف: {phone}\nالمدينة: {city}\nالعنوان: {address}\nالمنتجات:\n{products}\nالإجمالي: {total}";
    var message = template
      .replace("{order_id}", orderId).replace("{date}", date)
      .replace("{customer_name}", name).replace("{phone}", phone)
      .replace("{city}", city).replace("{address}", address)
      .replace("{notes}", document.getElementById("f-notes").value.trim() || "-")
      .replace("{products}", productsBlock)
      .replace("{subtotal}", money(subtotal.toFixed(2)))
      .replace("{shipping}", money(shippingCost.toFixed(2)))
      .replace("{total}", money(total.toFixed(2)));

    var waNumber = (settings.whatsapp_number || "").replace(/\D/g, "");
    var url = "https://wa.me/" + waNumber + "?text=" + encodeURIComponent(message);
    localStorage.removeItem(CART_KEY);
    window.open(url, "_blank");
    window.location.hash = "#home";
  }

  // ---------------- تفاعلات السلة والمنتج ----------------

  function addToCart(product, qty, variant) {
    var cart = getCart();
    var key = product.id + "::" + JSON.stringify(variant || {});
    var existing = cart.find(function (i) { return i.key === key; });
    if (existing) existing.qty += qty;
    else cart.push({ key: key, name: product.name, price: product.price, image: (product.images || [])[0] || "", qty: qty, variant: variant || {} });
    saveCart(cart);
  }
  function quickAdd(id) { var p = findProduct(id); if (p) { addToCart(p, 1, {}); render(); } }
  function addFromDetail(id) {
    var p = findProduct(id);
    if (!p) return;
    var qty = parseInt((document.getElementById("qty-input") || {}).value || "1", 10);
    addToCart(p, qty, Object.assign({}, selectedVariants));
    alert("تمت الإضافة إلى السلة.");
    render();
  }
  function buyNow(id) { addFromDetail(id); window.location.hash = "#checkout"; }
  function selectVariant(btn, type) {
    var group = btn.parentElement;
    Array.prototype.forEach.call(group.querySelectorAll(".variant-btn"), function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    selectedVariants[type] = btn.getAttribute("data-value");
  }
  function changeQty(delta) {
    var input = document.getElementById("qty-input");
    if (input) input.value = Math.max(1, parseInt(input.value || "1", 10) + delta);
  }
  function updateLineQty(key, delta) {
    var cart = getCart();
    var item = cart.find(function (i) { return i.key === key; });
    if (item) { item.qty = Math.max(1, item.qty + delta); saveCart(cart); render(); }
  }
  function removeLine(key) { saveCart(getCart().filter(function (i) { return i.key !== key; })); render(); }

  // ---------------- التوجيه (Routing) ----------------

  function render() {
    var hash = (window.location.hash || "#home").replace("#", "");
    var parts = hash.split("/");
    var root = document.getElementById("app-root");
    var body = "";
    if (parts[0] === "home" || parts[0] === "") body = viewHome();
    else if (parts[0] === "shop") body = viewShop(parts[1]);
    else if (parts[0] === "product") body = viewProduct(parts[1]);
    else if (parts[0] === "cart") body = viewCart();
    else if (parts[0] === "checkout") body = viewCheckout();
    else body = viewHome();

    root.innerHTML = header() + body + footer();
  }

  window.addEventListener("hashchange", render);
  document.addEventListener("DOMContentLoaded", render);

  window.App = {
    quickAdd: quickAdd, addFromDetail: addFromDetail, buyNow: buyNow,
    selectVariant: selectVariant, changeQty: changeQty,
    updateLineQty: updateLineQty, removeLine: removeLine,
    submitOrder: submitOrder, updateShipping: updateShipping,
  };
})();
