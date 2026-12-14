/* Anant Innovations store logic: catalogue render, cart, checkout */
(function () {
  var CART_KEY = "anant_cart_v1";
  var FAV_KEY = "anant_fav_v1";
  var WA_NUMBER = "918279385885";
  var FREE_SHIP_OVER = 999;
  var SHIP_FEE = 79;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "\u20B9" + Number(n).toLocaleString("en-IN"); };
  var byId = function (id) { return (window.PRODUCTS || []).find(function (p) { return p.id === id; }); };
  var catName = function (id) {
    var c = (window.CATEGORIES || []).find(function (x) { return x.id === id; });
    return c ? c.name : id;
  };
  var discount = function (p) { return p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0; };

  /* ---------- cart ---------- */
  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
  }
  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    paintCount();
  }
  function addToCart(id, qty) {
    var p = byId(id);
    if (!p) return;
    qty = Math.max(1, qty || 1);
    var cart = getCart();
    var row = cart.find(function (r) { return r.id === id; });
    if (row) row.qty = Math.min(99, row.qty + qty);
    else cart.push({ id: id, qty: qty });
    saveCart(cart);
    toast(p.name + " added to cart");
  }
  function setQty(id, qty) {
    var cart = getCart().map(function (r) { return r.id === id ? { id: id, qty: Math.max(1, Math.min(99, qty)) } : r; });
    saveCart(cart);
  }
  function removeItem(id) {
    saveCart(getCart().filter(function (r) { return r.id !== id; }));
    renderCart();
  }
  function cartCount() { return getCart().reduce(function (n, r) { return n + r.qty; }, 0); }
  function cartTotals() {
    var sub = getCart().reduce(function (n, r) { var p = byId(r.id); return n + (p ? p.price * r.qty : 0); }, 0);
    var ship = sub === 0 || sub >= FREE_SHIP_OVER ? 0 : SHIP_FEE;
    return { sub: sub, ship: ship, total: sub + ship };
  }
  function paintCount() {
    $$("[data-cart-count]").forEach(function (el) { el.textContent = cartCount(); });
  }

  /* ---------- favourites ---------- */
  function getFav() { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch (e) { return []; } }
  function toggleFav(id) {
    var fav = getFav();
    var i = fav.indexOf(id);
    if (i > -1) fav.splice(i, 1); else fav.push(id);
    localStorage.setItem(FAV_KEY, JSON.stringify(fav));
    $$('[data-fav="' + id + '"]').forEach(function (b) {
      b.classList.toggle("on", fav.indexOf(id) > -1);
      b.textContent = fav.indexOf(id) > -1 ? "\u2665" : "\u2661";
    });
    toast(fav.indexOf(id) > -1 ? "Saved to wishlist" : "Removed from wishlist");
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var el = $(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("on"); }, 2200);
  }

  /* ---------- card ---------- */
  function cardHTML(p) {
    var off = discount(p);
    var badge = p.badge === "sale" || (off >= 30 && !p.badge) ? '<span class="badge sale">Sale</span>'
      : p.badge === "new" ? '<span class="badge new">New</span>'
      : p.badge === "bestseller" ? '<span class="badge">Bestseller</span>' : "";
    var saved = getFav().indexOf(p.id) > -1;
    return '<article class="card">' +
      '<a class="card-media" href="product.html?id=' + p.id + '">' + badge +
        '<img src="' + p.img + '" alt="' + p.name + '" loading="lazy">' +
      '</a>' +
      '<button class="fav' + (saved ? " on" : "") + '" data-fav="' + p.id + '" aria-label="Wishlist">' + (saved ? "\u2665" : "\u2661") + '</button>' +
      '<div class="card-body">' +
        '<span class="card-brand">' + p.brand + '</span>' +
        '<a class="card-name" href="product.html?id=' + p.id + '">' + p.name + '</a>' +
        '<div class="card-foot">' +
          '<div class="price">' + money(p.price) +
            (p.mrp > p.price ? '<s>' + money(p.mrp) + '</s><span class="off">' + off + '% off</span>' : "") +
          '</div>' +
          '<button class="add" data-add="' + p.id + '" aria-label="Add to cart">+</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function bindCards(root) {
    $$("[data-add]", root).forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); addToCart(b.getAttribute("data-add"), 1); });
    });
    $$("[data-fav]", root).forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); toggleFav(b.getAttribute("data-fav")); });
    });
  }

  function renderInto(el, list, emptyMsg) {
    if (!el) return;
    if (!list.length) { el.innerHTML = '<div class="empty" style="grid-column:1/-1">' + (emptyMsg || "No products match your filters.") + "</div>"; return; }
    el.innerHTML = list.map(cardHTML).join("");
    bindCards(el);
  }

  /* ---------- home ---------- */
  function initHome() {
    var grid = $("#featured");
    if (!grid) return;
    var picked = window.PRODUCTS.filter(function (p) { return p.badge; }).slice(0, 8);
    renderInto(grid, picked);
    var catWrap = $("#cats");
    if (catWrap) {
      catWrap.innerHTML = window.CATEGORIES.map(function (c, i) {
        return '<a class="cat' + (i === 0 ? " cat-wide" : "") + '" href="shop.html?cat=' + c.id + '">' +
          '<img src="' + c.img + '" alt="' + c.name + '" loading="lazy">' +
          '<span>' + c.name + '<small>' + c.blurb + '</small></span></a>';
      }).join("");
    }
  }

  /* ---------- shop ---------- */
  function initShop() {
    var grid = $("#shopGrid");
    if (!grid) return;
    var params = new URLSearchParams(location.search);
    var state = {
      cat: params.get("cat") || "all",
      q: params.get("q") || "",
      sort: params.get("sort") || "featured",
      onSale: params.get("sale") === "1"
    };
    var searchEl = $("#search");
    if (searchEl) searchEl.value = state.q;

    function renderFilters() {
      var wrap = $("#catFilters");
      var counts = { all: window.PRODUCTS.length };
      window.PRODUCTS.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
      var rows = [{ id: "all", name: "All products" }].concat(window.CATEGORIES);
      wrap.innerHTML = rows.map(function (c) {
        return '<button data-cat="' + c.id + '" class="' + (state.cat === c.id ? "on" : "") + '">' +
          c.name + "<span>" + (counts[c.id] || 0) + "</span></button>";
      }).join("");
      $$("[data-cat]", wrap).forEach(function (b) {
        b.addEventListener("click", function () { state.cat = b.getAttribute("data-cat"); renderFilters(); render(); });
      });
      var saleBtn = $("#saleFilter");
      if (saleBtn) {
        saleBtn.classList.toggle("on", state.onSale);
        saleBtn.textContent = state.onSale ? "On sale \u2713" : "On sale only";
      }
    }

    function render() {
      var list = window.PRODUCTS.filter(function (p) {
        if (state.cat !== "all" && p.cat !== state.cat) return false;
        if (state.onSale && !(p.mrp > p.price)) return false;
        if (state.q && (p.name + " " + p.brand + " " + catName(p.cat)).toLowerCase().indexOf(state.q.toLowerCase()) < 0) return false;
        return true;
      });
      if (state.sort === "low") list.sort(function (a, b) { return a.price - b.price; });
      else if (state.sort === "high") list.sort(function (a, b) { return b.price - a.price; });
      else if (state.sort === "discount") list.sort(function (a, b) { return discount(b) - discount(a); });
      else if (state.sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
      renderInto(grid, list);
      var note = $("#resultNote");
      if (note) note.textContent = list.length + " product" + (list.length === 1 ? "" : "s") +
        (state.cat !== "all" ? " in " + catName(state.cat) : "") + (state.q ? ' for "' + state.q + '"' : "");
      var title = $("#shopTitle");
      if (title) title.textContent = state.cat === "all" ? "All products" : catName(state.cat);
      var sub = $("#shopSub");
      if (sub) {
        var c = window.CATEGORIES.find(function (x) { return x.id === state.cat; });
        sub.textContent = c ? c.blurb + " — picked and checked by our team." : "Watches, audio, attar, puja, care and drinks. One store, fair prices.";
      }
    }

    renderFilters();
    render();
    if (searchEl) searchEl.addEventListener("input", function () { state.q = searchEl.value; render(); });
    var sortEl = $("#sort");
    if (sortEl) sortEl.addEventListener("change", function () { state.sort = sortEl.value; render(); });
    var saleBtn = $("#saleFilter");
    if (saleBtn) saleBtn.addEventListener("click", function () { state.onSale = !state.onSale; renderFilters(); render(); });
    var clearBtn = $("#clearFilters");
    if (clearBtn) clearBtn.addEventListener("click", function () {
      state = { cat: "all", q: "", sort: "featured", onSale: false };
      if (searchEl) searchEl.value = "";
      if (sortEl) sortEl.value = "featured";
      renderFilters(); render();
    });
  }

  /* ---------- product page ---------- */
  function initProduct() {
    var root = $("#product");
    if (!root) return;
    var p = byId(new URLSearchParams(location.search).get("id")) || window.PRODUCTS[0];
    document.title = p.name + " | Anant Innovations";
    var off = discount(p);
    root.innerHTML =
      '<div class="crumbs"><a href="index.html">Home</a> / <a href="shop.html?cat=' + p.cat + '">' + catName(p.cat) + '</a> / <span>' + p.name + '</span></div>' +
      '<div class="pd">' +
        '<div><div class="pd-media"><img src="' + p.img + '" alt="' + p.name + '"></div>' +
          '<div class="pd-thumbs">' + [p.img, (window.CATEGORIES.find(function(c){return c.id===p.cat})||{}).img].filter(Boolean).map(function (src) {
            return '<img src="' + src + '" alt="' + p.name + ' view">';
          }).join("") +
          (window.PRODUCTS.filter(function(x){return x.cat===p.cat && x.id!==p.id}).slice(0,2).map(function(x){return '<img src="'+x.img+'" alt="'+x.name+'">'}).join("")) +
          '</div></div>' +
        '<div>' +
          '<span class="eyebrow">' + catName(p.cat) + ' · ' + p.brand + '</span>' +
          '<h1>' + p.name + '</h1>' +
          '<div class="rating">\u2605\u2605\u2605\u2605\u2606<span>' + p.rating + ' / 5 · 120+ reviews</span></div>' +
          '<div class="price" style="margin:.8rem 0">' + money(p.price) +
            (p.mrp > p.price ? '<s>' + money(p.mrp) + '</s><span class="off">' + off + '% off</span>' : "") + '</div>' +
          '<p class="pd-desc">' + p.desc + '</p>' +
          '<div class="pd-buy">' +
            '<div class="qty"><button data-q="-1" aria-label="Less">\u2212</button><input id="qty" value="1" inputmode="numeric" aria-label="Quantity"><button data-q="1" aria-label="More">+</button></div>' +
            '<button class="btn" id="addBtn">Add to cart</button>' +
            '<button class="btn btn-accent" id="buyBtn">Buy now</button>' +
          '</div>' +
          '<div class="pd-meta">' +
            '<div><b>Delivery</b><span>2–5 days across India. Free over ' + money(FREE_SHIP_OVER) + '.</span></div>' +
            '<div><b>Returns</b><span>7-day easy return on unused items in original packing.</span></div>' +
            '<div><b>Payment</b><span>UPI, cards, netbanking and cash on delivery.</span></div>' +
            '<div><b>SKU</b><span>AI-' + p.cat.toUpperCase() + '-' + p.id.toUpperCase() + '</span></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="section" style="padding-top:0"><div class="sec-head"><h2>You may also like</h2><a href="shop.html?cat=' + p.cat + '">View all</a></div><div class="grid" id="related"></div></div>';

    var qty = $("#qty");
    $$("[data-q]", root).forEach(function (b) {
      b.addEventListener("click", function () { qty.value = Math.max(1, Math.min(99, (parseInt(qty.value, 10) || 1) + Number(b.getAttribute("data-q")))); });
    });
    var qtyOf = function () { return Math.max(1, parseInt(qty.value, 10) || 1); };
    $("#addBtn").addEventListener("click", function () { addToCart(p.id, qtyOf()); });
    $("#buyBtn").addEventListener("click", function () { addToCart(p.id, qtyOf()); location.href = "cart.html"; });
    $$(".pd-thumbs img").forEach(function (im) {
      im.addEventListener("click", function () { $(".pd-media img").src = im.src; });
    });
    renderInto($("#related"), window.PRODUCTS.filter(function (x) { return x.cat === p.cat && x.id !== p.id; }).slice(0, 4));
  }

  /* ---------- cart page ---------- */
  function renderCart() {
    var wrap = $("#cartItems");
    if (!wrap) return;
    var cart = getCart().map(function (r) { var p = byId(r.id); return p ? { p: p, qty: r.qty } : null; }).filter(Boolean);
    var t = cartTotals();
    if (!cart.length) {
      wrap.innerHTML = '<div class="empty" style="margin-top:2rem">Your cart is empty.<br><br><a class="btn" href="shop.html">Start shopping</a></div>';
      $("#cartBody").style.display = "none";
      $("#cartSide").style.display = "none";
      return;
    }
    $("#cartBody").style.display = "";
    $("#cartSide").style.display = "";
    wrap.innerHTML = cart.map(function (row) {
      var p = row.p;
      return '<div class="cart-item">' +
        '<img src="' + p.img + '" alt="' + p.name + '">' +
        '<div><h4>' + p.name + '</h4><div class="sub">' + p.brand + ' · ' + money(p.price) + ' each</div>' +
          '<div style="display:flex;align-items:center;gap:10px;margin-top:.5rem">' +
            '<div class="qty"><button data-dec="' + p.id + '" aria-label="Less">\u2212</button><input value="' + row.qty + '" data-qty="' + p.id + '" inputmode="numeric" aria-label="Quantity"><button data-inc="' + p.id + '" aria-label="More">+</button></div>' +
            '<button class="link-x" data-rm="' + p.id + '">Remove</button>' +
          '</div>' +
        '</div>' +
        '<div class="line-price">' + money(p.price * row.qty) + '</div>' +
      '</div>';
    }).join("");
    var sum = $("#cartSummary");
    if (sum) {
      sum.innerHTML =
        '<div class="sum-row"><span>Subtotal</span><span>' + money(t.sub) + '</span></div>' +
        '<div class="sum-row"><span>Delivery</span><span>' + (t.ship ? money(t.ship) : "Free") + '</span></div>' +
        '<div class="sum-row total"><span>Total</span><span>' + money(t.total) + '</span></div>' +
        '<p class="note">Inclusive of all taxes. ' + (t.ship ? "Add " + money(FREE_SHIP_OVER - t.sub) + " more for free delivery." : "Free delivery applied.") + '</p>';
    }
    $$("[data-inc]", wrap).forEach(function (b) { b.addEventListener("click", function () { setQty(b.getAttribute("data-inc"), qtyIn(b.getAttribute("data-inc")) + 1); renderCart(); }); });
    $$("[data-dec]", wrap).forEach(function (b) { b.addEventListener("click", function () { setQty(b.getAttribute("data-dec"), qtyIn(b.getAttribute("data-dec")) - 1); renderCart(); }); });
    $$("[data-qty]", wrap).forEach(function (i) { i.addEventListener("change", function () { setQty(i.getAttribute("data-qty"), parseInt(i.value, 10) || 1); renderCart(); }); });
    $$("[data-rm]", wrap).forEach(function (b) { b.addEventListener("click", function () { removeItem(b.getAttribute("data-rm")); }); });
    function qtyIn(id) {
      var r = getCart().find(function (x) { return x.id === id; });
      return r ? r.qty : 1;
    }
  }

  function initCheckout() {
    var form = $("#orderForm");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var cart = getCart();
      if (!cart.length) { toast("Your cart is empty"); return; }
      var name = $("#cName").value.trim(), phone = $("#cPhone").value.trim(),
          addr = $("#cAddr").value.trim(), pin = $("#cPin").value.trim();
      if (!name || phone.replace(/\D/g, "").length < 10 || !addr || pin.length < 6) {
        toast("Please fill name, 10-digit phone, address and 6-digit PIN");
        return;
      }
      var t = cartTotals();
      var lines = cart.map(function (r) {
        var p = byId(r.id);
        return "\u2022 " + p.name + " x" + r.qty + " = " + money(p.price * r.qty);
      });
      var msg = "New order — Anant Innovations\n\n" + lines.join("\n") +
        "\n\nSubtotal: " + money(t.sub) +
        "\nDelivery: " + (t.ship ? money(t.ship) : "Free") +
        "\nTotal: " + money(t.total) +
        "\n\nName: " + name + "\nPhone: " + phone +
        "\nAddress: " + addr + "\nPIN: " + pin;
      var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg);
      window.open(url, "_blank");
      toast("Opening WhatsApp to confirm your order");
    });
  }

  /* ---------- chrome ---------- */
  function initChrome() {
    paintCount();
    var btn = $("#menuBtn"), nav = $("#nav");
    if (btn && nav) btn.addEventListener("click", function () { nav.classList.toggle("open"); });
    var here = location.pathname.split("/").pop() || "index.html";
    $$("#nav a").forEach(function (a) { if (a.getAttribute("href") === here) a.classList.add("active"); });
    $$("form[data-newsletter]").forEach(function (f) {
      f.addEventListener("submit", function (e) { e.preventDefault(); toast("Thanks. You are on the list."); f.reset(); });
    });
    $$("form[data-contact]").forEach(function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var n = $("#mName"), p = $("#mPhone"), m = $("#mMsg");
        if (!n.value.trim() || !p.value.trim() || !m.value.trim()) { toast("Please fill name, phone and message"); return; }
        var text = "Message from the website \u2014 Anant Innovations\n\nName: " + n.value.trim() +
          "\nPhone: " + p.value.trim() + "\n\n" + m.value.trim();
        window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(text), "_blank");
        toast("Opening WhatsApp with your message");
      });
    });
    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initChrome();
    initHome();
    initShop();
    initProduct();
    renderCart();
    initCheckout();
  });

  window.AnantStore = { addToCart: addToCart, money: money };
})();
