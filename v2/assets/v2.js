/* v2 client: local cart, filters, honest gating */
(function(){
  var LANG = document.body.getAttribute("data-lang") || "ar";
  var KEY = "sma_v2_cart";
  var T = LANG === "ar"
    ? {empty:"السلة فاضية.", remove:"احذف", total:"الإجمالي", demo:"سعر تجريبي", notConn:"الدفع مش موصول — محتاج مزوّد دفع معتمد.", toCheckout:"كمّل الطلب", cont:"تصفح المنتجات", item:"منتج"}
    : {empty:"Your cart is empty.", remove:"Remove", total:"Subtotal", demo:"Demo price", notConn:"Payment is not connected — it needs an approved provider.", toCheckout:"Continue", cont:"Browse products", item:"item"};

  /* ---------- theme ---------- */
  function syncTheme(){
    var b = document.querySelector("[data-theme-toggle]"); if(!b) return;
    b.setAttribute("aria-pressed", document.documentElement.getAttribute("data-theme") === "light" ? "true" : "false");
  }
  document.addEventListener("click", function(e){
    var tb = e.target.closest("[data-theme-toggle]");
    if(tb){
      var nx = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", nx);
      try{ localStorage.setItem("sma_theme", nx); }catch(err){}
      syncTheme(); return;
    }
    var inMenu = e.target.closest(".menu__panel a");
    if(inMenu){ var d = document.querySelector(".menu[open]"); if(d) d.open = false; }
  });
  syncTheme();

  /* ---------- wishlist (local only) ---------- */
  var WKEY = "sma_v2_wish";
  function readWish(){ try{ return JSON.parse(localStorage.getItem(WKEY) || "{}"); }catch(e){ return {}; } }
  function paintWish(){
    var w = readWish();
    document.querySelectorAll("[data-wish]").forEach(function(b){
      b.setAttribute("aria-pressed", w[b.getAttribute("data-wish")] ? "true" : "false");
    });
  }
  document.addEventListener("click", function(e){
    var b = e.target.closest("[data-wish]"); if(!b) return;
    var k = b.getAttribute("data-wish"), w = readWish();
    if(w[k]) delete w[k]; else w[k] = 1;
    try{ localStorage.setItem(WKEY, JSON.stringify(w)); }catch(err){}
    paintWish();
  });
  paintWish();

  var PRODUCTS = {};
  document.querySelectorAll("[data-add]").forEach(function(b){ PRODUCTS[b.getAttribute("data-add")] = true; });

  function read(){ try{ return JSON.parse(localStorage.getItem(KEY)||"{}"); }catch(e){ return {}; } }
  function save(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} paint(); }
  function count(){ var c=read(), n=0; for(var k in c) n+=c[k].q; return n; }

  function paint(){
    var n = count();
    document.querySelectorAll("[data-cart-count]").forEach(function(el){
      el.textContent = n; el.classList.toggle("is-on", n>0);
    });
    renderCart(); renderSummary();
  }

  function meta(slug){
    var a = document.querySelector('[data-add="'+slug+'"]');
    var card = a ? a.closest(".card, .split") : null;
    var nm = a ? a.getAttribute("data-name") : "";
    var pr = a ? a.getAttribute("data-price") : "";
    var title = nm || (card ? (card.querySelector("h3, h1") || {}).textContent : slug);
    var priceEl = card ? card.querySelector(".price") : null;
    var price = 0;
    if(pr){ price = parseInt(pr, 10) || 0; }
    else if(priceEl){ var m = priceEl.textContent.match(/(\d+)/); if(m) price = parseInt(m[1],10); }
    return { t: String(title || slug).trim().slice(0,90), p: price };
  }
  /* an item saved before this fix may carry the slug as its title */
  function nameOf(k, it){
    var P = (window.SMA_V2_PRODUCTS || {})[k];
    if(P){ var n = LANG === "ar" ? P.ar : P.en; if(n) return n; }
    if(it && it.t && String(it.t).indexOf("demo-") !== 0) return it.t;
    var m = meta(k); return m.t || (it && it.t) || k;
  }

  function renderCart(){
    var host = document.querySelector("[data-cart-page]"); if(!host) return;
    var c = read(), keys = Object.keys(c);
    if(!keys.length){
      host.innerHTML = '<div class="notice"><span class="notice__i">◇</span><div><b>'+T.empty+'</b><p></p></div></div>'+
        '<a class="btn btn--gold" href="#" data-cont>'+T.cont+'</a>';
      var cont = host.querySelector("[data-cont]");
      if(cont) cont.setAttribute("href", location.pathname.replace(/cart\/?$/,"gaming/"));
      return;
    }
    var rows = keys.map(function(k){
      var it = c[k];
      return '<div class="cart-line"><div class="cart-line__g">◇</div>'+
        '<div><div class="cart-line__t">'+nameOf(k,it)+'</div><div class="cart-line__m">'+T.demo+' '+it.p+' EGP</div></div>'+
        '<div class="qty"><button data-dec="'+k+'" aria-label="-">−</button><span>'+it.q+'</span><button data-inc="'+k+'" aria-label="+">+</button></div>'+
        '<button class="btn btn--ghost" data-del="'+k+'">'+T.remove+'</button></div>';
    }).join("");
    var total = keys.reduce(function(s,k){ return s + c[k].p * c[k].q; }, 0);
    host.innerHTML = rows + '<div class="cart-total"><span>'+T.total+'</span><b>'+total+' EGP</b></div>'+
      '<div class="notice notice--off" style="margin-top:18px"><span class="notice__i">⊘</span><div><b>'+T.notConn+'</b></div></div>'+
      '<a class="btn btn--gold" href="../checkout/">'+T.toCheckout+'</a>';
  }

  function renderSummary(){
    var host = document.querySelector("[data-cart-summary]"); if(!host) return;
    var c = read(), keys = Object.keys(c);
    if(!keys.length){ host.innerHTML = '<p class="hint">'+T.empty+'</p>'; return; }
    var total = keys.reduce(function(s,k){ return s + c[k].p * c[k].q; }, 0);
    host.innerHTML = keys.map(function(k){
      return '<div class="cart-line" style="grid-template-columns:1fr auto"><div class="cart-line__t">'+nameOf(k,c[k])+' × '+c[k].q+'</div><div>'+c[k].p*c[k].q+' EGP</div></div>';
    }).join("") + '<div class="cart-total"><span>'+T.total+'</span><b>'+total+' EGP</b></div>';
  }

  document.addEventListener("click", function(e){
    var add = e.target.closest("[data-add]");
    if(add){
      var slug = add.getAttribute("data-add");
      var c = read(); var m = meta(slug);
      if(!c[slug]) c[slug] = { t:m.t, p:m.p, q:0 };
      c[slug].q += 1; save(c);
      add.textContent = LANG==="ar" ? "اتضاف ✓" : "Added ✓";
      setTimeout(function(){ add.textContent = LANG==="ar" ? "أضف للسلة" : "Add to cart"; }, 1200);
      return;
    }
    var inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), del = e.target.closest("[data-del]");
    if(inc || dec || del){
      var k = (inc||dec||del).getAttribute(inc?"data-inc":dec?"data-dec":"data-del");
      var cc = read();
      if(inc){ cc[k].q += 1; }
      else if(dec){ cc[k].q -= 1; if(cc[k].q < 1) delete cc[k]; }
      else { delete cc[k]; }
      save(cc); return;
    }
  });

  /* catalog filters + search */
  var grid = document.querySelector("[data-grid]");
  if(grid){
    var chips = document.querySelectorAll("[data-filter]");
    var search = document.querySelector("[data-search]");
    var empty = document.querySelector("[data-empty]");
    var active = "all";
    function apply(){
      var q = (search && search.value || "").trim().toLowerCase();
      var shown = 0;
      grid.querySelectorAll(".product-card").forEach(function(card){
        var okCat = active === "all" || card.getAttribute("data-cat") === active;
        var okQ = !q || (card.getAttribute("data-name")||"").indexOf(q) > -1;
        var ok = okCat && okQ;
        card.style.display = ok ? "" : "none";
        if(ok) shown++;
      });
      if(empty) empty.hidden = shown > 0;
    }
    chips.forEach(function(ch){
      ch.addEventListener("click", function(){
        chips.forEach(function(x){ x.classList.remove("is-on"); });
        ch.classList.add("is-on"); active = ch.getAttribute("data-filter"); apply();
      });
    });
    if(search) search.addEventListener("input", apply);
    apply();
  }

  /* top-up: package list depends on game; submit stays closed */
  var topup = document.querySelector("[data-topup]");
  if(topup){
    var game = topup.querySelector('[name=game]');
    var pack = topup.querySelector('[name=pack]');
    var all = Array.prototype.slice.call(pack.querySelectorAll("option[data-game]"));
    game.addEventListener("change", function(){
      pack.querySelectorAll("option[data-game]").forEach(function(o){
        var keep = o.getAttribute("data-game") === game.value;
        o.hidden = !keep; o.disabled = !keep;
      });
      pack.value = "";
    });
  }

  /* all non-connected forms stay inert */
  document.querySelectorAll("[data-contact],[data-request],[data-checkout],[data-topup],[data-track]").forEach(function(f){
    f.addEventListener("submit", function(e){ e.preventDefault(); });
  });

  var y = document.getElementById("yr"); if(y) y.textContent = new Date().getFullYear();
  paint();
})();
