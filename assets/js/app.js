/* ============================================================
   app — language, rendering, scroll engine, form
   ============================================================ */
(function(){
  "use strict";
  var D = document, W = window;
  /* ------------------------------------------------------------
   CONTACT ENDPOINT — one line to connect later.
   Put the form endpoint URL here (Formspree / Cloudflare Function /
   Apps Script). While it is empty the form says, on screen, that
   sending is not connected yet. It never claims a message was sent.
   ------------------------------------------------------------ */
  var FORM_ENDPOINT = "";
  var lang = D.documentElement.getAttribute("data-lang") || "ar";
  var reduce = W.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s,c){ return (c||D).querySelector(s); }
  function $$(s,c){ return Array.prototype.slice.call((c||D).querySelectorAll(s)); }
  function t(k){ var d = SMA.I18N[lang]||SMA.I18N.ar; return (k in d)? d[k] : (SMA.I18N.ar[k]||k); }
  function L(o){ return o ? (o[lang] || o.ar) : ""; }
  function el(tag, cls, html){ var e=D.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }

  /* ---------------- language ---------------- */
  function applyLang(next, first){
    lang = next;
    var html = D.documentElement;
    html.lang = lang;
    html.dir = (lang==="ar")?"rtl":"ltr";
    html.setAttribute("data-lang", lang);
    try{ localStorage.setItem("sma-lang", lang); }catch(e){}

    $$("[data-i18n]").forEach(function(node){
      var k = node.getAttribute("data-i18n");
      var v = t(k);
      if(v) node.textContent = v;
    });
    D.title = t("meta.title");
    var md = $('meta[name="description"]'); if(md) md.setAttribute("content", t("meta.desc"));
    var og = $('meta[property="og:title"]'); if(og) og.setAttribute("content", t("meta.title"));

    $$(".lang__opt").forEach(function(o){ o.classList.toggle("is-on", o.getAttribute("data-l")===lang); });
    $("#langBtn").setAttribute("aria-label", lang==="ar"?"Switch to English":"التبديل للعربية");

    renderAll();
    if(W.SMA && W.SMA.scene && W.SMA.scene.setDir) W.SMA.scene.setDir();
    if(!first){ closeModal($("#svcModal")); closeModal($("#workModal")); }
  }

  function setLang(next){
    if(next===lang) return;
    applyLang(next,false);
    try{
      var u = new URL(location.href);
      if(next==="en"){ u.searchParams.set("lang","en"); } else { u.searchParams.delete("lang"); }
      history.replaceState(null,"",u.pathname+u.search+u.hash);
    }catch(e){}
    requestAnimationFrame(measure);
  }

  /* ---------------- render ---------------- */
  function renderServices(){
    var host = $("#servicesGrid"); host.innerHTML="";
    SMA.SERVICES.forEach(function(s,i){
      var b = el("button","svc reveal");
      b.type="button";
      b.setAttribute("data-svc", s.id);
      b.style.transitionDelay = ((i%4)*60)+"ms";
      b.innerHTML =
        '<span class="svc__ico"><svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">'+(SMA.ICONS[s.icon]||"")+'</svg></span>'+
        '<span>'+
          '<span class="svc__n">'+String(i+1).padStart(2,"0")+'</span>'+
          '<span class="svc__t">'+L(s.t)+'</span>'+
          '<span class="svc__d">'+L(s.d)+'</span>'+
          '<span class="svc__go">'+t("svc.more")+' <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></span>'+
        '</span>';
      host.appendChild(b);
    });
  }

  function renderSystem(){
    var host = $("#orbitNodes"); host.innerHTML="";
    var n = SMA.SYSTEM.length;
    SMA.SYSTEM.forEach(function(s,i){
      var a = (-90 + i*(360/n)) * Math.PI/180;
      var b = el("button","node");
      b.type="button";
      b.setAttribute("data-node", s.id);
      b.style.left = (50 + 40*Math.cos(a))+"%";
      b.style.top  = (50 + 40*Math.sin(a))+"%";
      b.innerHTML = '<span class="node__dot"></span>'+L(s.t);
      host.appendChild(b);
    });
    selectNode(SMA.SYSTEM[0].id, true);
  }

  function selectNode(id, silent){
    $$(".node").forEach(function(b){ b.classList.toggle("is-on", b.getAttribute("data-node")===id); });
    var s = SMA.SYSTEM.filter(function(x){return x.id===id;})[0] || SMA.SYSTEM[0];
    var i = SMA.SYSTEM.indexOf(s);
    var p = $("#systemPanel");
    p.innerHTML =
      '<span class="sp__n">'+String(i+1).padStart(2,"0")+' / 06</span>'+
      '<h3>'+L(s.t)+'</h3>'+
      '<p>'+L(s.p)+'</p>'+
      '<div class="sp__flow">'+
        '<div><b>'+t("sys.in")+'</b><span>'+L(s.i)+'</span></div>'+
        '<div><b>'+t("sys.out")+'</b><span>'+L(s.o)+'</span></div>'+
      '</div>';
  }

  function renderWorkflow(){
    var host = $("#wfTrack"); host.innerHTML="";
    SMA.WORKFLOW.forEach(function(w,i){
      var d = el("article","wf__step");
      d.innerHTML =
        '<span class="wf__n">'+String(i+1).padStart(2,"0")+'</span>'+
        '<h3>'+L(w.t)+'</h3><p>'+L(w.d)+'</p>'+
        '<div class="wf__out">'+t("wf.output")+': '+L(w.o)+'</div>';
      host.appendChild(d);
    });
  }

  function renderWork(){
    var host = $("#workGrid"); host.innerHTML="";
    SMA.WORK.forEach(function(w,i){
      var c = el("button","card reveal");
      c.type="button";
      c.setAttribute("data-work", w.id);
      c.style.transitionDelay = ((i%2)*80)+"ms";
      var tags = (L(w.tags)||[]).map(function(x){ return "<span>"+x+"</span>"; }).join("");
      c.innerHTML =
        '<span class="card__art"><span class="card__badge">'+t("work.badge")+'</span>'+
          '<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+SMA.ART[i%SMA.ART.length]+'</svg>'+
        '</span>'+
        '<span class="card__body">'+
          '<span class="card__cat">'+L(w.cat)+'</span>'+
          '<span class="card__t">'+L(w.t)+'</span>'+
          '<span class="card__d">'+L(w.d)+'</span>'+
          '<span class="card__tags">'+tags+'</span>'+
        '</span>';
      host.appendChild(c);
    });
  }

  function renderPillars(){
    var host = $("#pillars"); host.innerHTML="";
    SMA.PILLARS.forEach(function(p){
      var li = el("li","reveal");
      li.innerHTML = '<h3><i></i>'+L(p.t)+'</h3><p>'+L(p.d)+'</p>';
      host.appendChild(li);
    });
  }

  function renderServiceSelect(){
    var sel = $("#fService"); if(!sel) return;
    var keep = sel.value;
    sel.innerHTML = "";
    var o0 = el("option", null, t("ct.opt0")); o0.value=""; sel.appendChild(o0);
    SMA.SERVICES.forEach(function(s){
      var o = el("option", null, L(s.t)); o.value = s.id; sel.appendChild(o);
    });
    sel.value = keep || "";
  }

  function renderAll(){
    renderServices(); renderSystem(); renderWorkflow(); renderWork();
    renderPillars(); renderServiceSelect();
    observeReveals();
    requestAnimationFrame(function(){ measure(); tick(); });
  }

  /* ---------------- modals ---------------- */
  function openModal(dlg, html){
    var body = $(".modal__in > div", dlg);
    body.innerHTML = html;
    if(dlg.showModal){ if(!dlg.open) dlg.showModal(); } else { dlg.setAttribute("open",""); }
    D.documentElement.style.overflow="hidden";
  }
  function closeModal(dlg){
    if(!dlg) return;
    if(dlg.open && dlg.close) dlg.close(); else dlg.removeAttribute("open");
    D.documentElement.style.overflow="";
  }

  function serviceModal(id){
    var s = SMA.SERVICES.filter(function(x){return x.id===id;})[0]; if(!s) return;
    var i = SMA.SERVICES.indexOf(s);
    var bullets = s.b.map(function(b){
      return '<li><b>'+String(s.b.indexOf(b)+1).padStart(2,"0")+'</b><span>'+L(b)+'</span></li>';
    }).join("");
    openModal($("#svcModal"),
      '<span class="m__n">'+String(i+1).padStart(2,"0")+' / 10</span>'+
      '<h3 id="svcModalTitle">'+L(s.t)+'</h3>'+
      '<p class="m__lead">'+L(s.l)+'</p>'+
      '<ul>'+bullets+'</ul>'+
      '<div class="m__cta"><a class="btn btn--gold" href="#contact" data-close-goto>'+t("svc.modal.cta")+'</a></div>');
    try{ history.replaceState(null,"","#service-"+s.id); }catch(e){}
  }

  function workModal(id){
    var w = SMA.WORK.filter(function(x){return x.id===id;})[0]; if(!w) return;
    var items = (L(w.det)||[]).map(function(x){
      return '<li><b>&mdash;</b><span>'+x+'</span></li>';
    }).join("");
    openModal($("#workModal"),
      '<span class="m__n">'+L(w.cat)+'</span>'+
      '<h3 id="workModalTitle">'+L(w.t)+'</h3>'+
      '<ul>'+items+'</ul>'+
      '<p class="m__demo">'+t("work.demo")+'</p>'+
      '<div class="m__cta"><a class="btn btn--line" href="#contact" data-close-goto>'+t("nav.cta")+'</a></div>');
  }

  /* ---------------- scroll engine ---------------- */
  var metrics = { vh:0, secTop:0, dist:0, revTop:0, revSpan:0, wfTop:0, wfDist:0, horizontal:true, max:1 };

  function measure(){
    var vh = W.innerHeight;
    metrics.vh = vh;

    var wf = $("#workflow"), track = $("#wfTrack");
    metrics.horizontal = W.innerWidth > 860;
    if(wf && track){
      if(metrics.horizontal){
        var dist = Math.max(0, track.scrollWidth - W.innerWidth + 40);
        metrics.wfDist = dist;
        wf.style.height = (vh + dist) + "px";
        metrics.wfTop = wf.getBoundingClientRect().top + W.scrollY;
      } else {
        wf.style.height = "auto";
        metrics.wfDist = 0;
        track.style.transform = "none";
      }
    }
    var rev = $("#revolution");
    if(rev){
      metrics.revTop = rev.getBoundingClientRect().top + W.scrollY;
      metrics.revSpan = Math.max(1, rev.offsetHeight - vh);
    }
    metrics.max = Math.max(1, D.documentElement.scrollHeight - vh);
  }

  var ticking = false;
  function onScroll(){ if(!ticking){ ticking=true; requestAnimationFrame(function(){ ticking=false; tick(); }); } }

  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }

  function tick(){
    var y = W.scrollY;

    var pb = $("#progressBar");
    if(pb) pb.style.width = (clamp(y/metrics.max,0,1)*100)+"%";

    var nav = $("#nav");
    if(nav) nav.classList.toggle("is-stuck", y > 40);

    /* revolution beats */
    var rp = clamp((y - metrics.revTop)/metrics.revSpan, 0, 1);
    var idx = Math.min(2, Math.floor(rp*3));
    $$(".beat").forEach(function(b,i){ b.classList.toggle("is-live", i===idx); });
    $$(".rev__rail i").forEach(function(b,i){ b.classList.toggle("on", i===idx); });

    /* workflow horizontal */
    if(metrics.horizontal && metrics.wfDist > 0){
      var wp = clamp((y - metrics.wfTop)/metrics.wfDist, 0, 1);
      var sign = (lang==="ar") ? 1 : -1;
      var track = $("#wfTrack");
      if(track) track.style.transform = "translate3d("+(sign*wp*metrics.wfDist)+"px,0,0)";
      var bar = $("#wfBar"); if(bar) bar.style.width = (wp*100)+"%";
      $$(".wf__step").forEach(function(s,i){ s.classList.toggle("is-seen", wp > i/6 - 0.05); });
    }

    /* 3d hook */
    if(W.SMA && W.SMA.scene) W.SMA.scene.scroll(y, metrics);
  }

  function observeReveals(){
    var nodes = $$(".reveal:not(.is-in)");
    if(!("IntersectionObserver" in W)){
      nodes.forEach(function(n){ n.classList.add("is-in"); }); return;
    }
    if(!observeReveals.io){
      observeReveals.io = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if(e.isIntersecting){ e.target.classList.add("is-in"); observeReveals.io.unobserve(e.target); }
        });
      }, { rootMargin:"0px 0px -8% 0px", threshold:.12 });
    }
    nodes.forEach(function(n){ observeReveals.io.observe(n); });
  }

  /* ---------------- form ---------------- */
  function validContact(v){
    v = (v||"").trim();
    if(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true;
    if(/^\+?[\d\s()\-]{7,20}$/.test(v)) return true;
    return false;
  }

  function setErr(name, msg){
    var f = $("#f"+name.charAt(0).toUpperCase()+name.slice(1));
    var wrap = f ? f.closest(".field") : null;
    var box = $('[data-err="'+name+'"]');
    if(wrap) wrap.classList.toggle("has-err", !!msg);
    if(box) box.textContent = msg || "";
  }

  function initForm(){
    var form = $("#contactForm"); if(!form) return;
    form.addEventListener("submit", function(ev){
      ev.preventDefault();
      var name = $("#fName").value.trim();
      var contact = $("#fContact").value.trim();
      var msg = $("#fMsg").value.trim();
      var svc = $("#fService").value;
      var state = $("#formState");
      var ok = true;

      setErr("name",""); setErr("contact",""); setErr("message","");
      if(name.length < 2){ setErr("name", t("ct.err.name")); ok=false; }
      if(!validContact(contact)){ setErr("contact", t("ct.err.contact")); ok=false; }
      if(msg.length < 10){ setErr("message", t("ct.err.msg")); ok=false; }
      if(!ok){ state.className="form__state bad"; state.textContent=""; return; }

      if($("#fHoney").value){ return; }

      var btn = $("#sendBtn"), label = $("span", btn);
      state.className = "form__state";

      /* not connected: say so plainly, send nothing, claim nothing */
      if(!FORM_ENDPOINT){
        state.className = "form__state off";
        state.textContent = t("ct.off");
        return;
      }

      btn.disabled = true; label.textContent = t("ct.sending");
      state.textContent = "";

      var svcTitle = "";
      if(svc){ var s = SMA.SERVICES.filter(function(x){return x.id===svc;})[0]; if(s) svcTitle = L(s.t); }

      fetch(FORM_ENDPOINT, {
        method:"POST",
        headers:{ "Content-Type":"application/json", "Accept":"application/json" },
        body: JSON.stringify({
          name:name, contact:contact, service:svcTitle || "—",
          message:msg, lang:lang,
          _subject:"Smart Marketing AI — new project request",
          page:location.href
        })
      }).then(function(r){ return r.json().catch(function(){ return {ok:r.ok}; }); })
        .then(function(j){
          if(j && (j.ok===true || j.success==="true" || j.success===true)){
            state.className="form__state ok"; state.textContent = t("ct.ok");
            form.reset();
          } else { throw new Error("rejected"); }
        })
        .catch(function(){
          state.className="form__state bad"; state.textContent = t("ct.bad");
        })
        .then(function(){
          btn.disabled=false; label.textContent = t("ct.send");
        });
    });
  }

  /* ---------------- boot ---------------- */
  function boot(){
    $("#langBtn").addEventListener("click", function(){ setLang(lang==="ar"?"en":"ar"); });

    /* ---------------- logo: only the variant the theme needs ---------------- */
    function applyLogo(){
      var light = D.documentElement.getAttribute("data-theme")==="light";
      document.querySelectorAll("img[data-dark-src]").forEach(function(img){
        var want = light ? img.getAttribute("data-light-src") : img.getAttribute("data-dark-src");
        if(want && img.getAttribute("src")!==want) img.setAttribute("src",want);
      });
    }
    applyLogo();

    /* ---------------- theme ---------------- */
    var themeBtn = $("#themeBtn");
    if(themeBtn){
      var syncTheme = function(){
        themeBtn.setAttribute("aria-pressed", D.documentElement.getAttribute("data-theme")==="light" ? "true" : "false");
      };
      syncTheme();
      themeBtn.addEventListener("click", function(){
        var nx = D.documentElement.getAttribute("data-theme")==="light" ? "dark" : "light";
        D.documentElement.setAttribute("data-theme", nx);
        applyLogo();
        try{ localStorage.setItem("sma-theme", nx); }catch(e){}
        syncTheme();
      });
    }

    var burger = $("#burger"), links = $("#navLinks");
    if(burger){
      burger.addEventListener("click", function(){
        var open = links.classList.toggle("is-open");
        burger.setAttribute("aria-expanded", open?"true":"false");
        D.documentElement.style.overflow = open?"hidden":"";
      });
      $$("a", links).forEach(function(a){
        a.addEventListener("click", function(){
          links.classList.remove("is-open");
          burger.setAttribute("aria-expanded","false");
          D.documentElement.style.overflow="";
        });
      });
    }

    D.addEventListener("click", function(e){
      var svc = e.target.closest("[data-svc]");
      if(svc){ serviceModal(svc.getAttribute("data-svc")); return; }
      var wk = e.target.closest("[data-work]");
      if(wk){ workModal(wk.getAttribute("data-work")); return; }
      var node = e.target.closest("[data-node]");
      if(node){ selectNode(node.getAttribute("data-node")); return; }
      var cl = e.target.closest("[data-close]");
      if(cl){ closeModal(cl.closest("dialog")); return; }
      var go = e.target.closest("[data-close-goto]");
      if(go){ closeModal(go.closest("dialog")); return; }
    });

    $$("dialog.modal").forEach(function(dlg){
      dlg.addEventListener("click", function(e){ if(e.target===dlg) closeModal(dlg); });
      dlg.addEventListener("close", function(){ D.documentElement.style.overflow=""; });
    });

    D.addEventListener("keydown", function(e){
      if(e.key==="Escape"){ $$("dialog.modal[open]").forEach(closeModal); }
    });

    $("#year").textContent = new Date().getFullYear();

    applyLang(lang, true);
    initForm();

    W.addEventListener("scroll", onScroll, {passive:true});
    W.addEventListener("resize", function(){ measure(); tick(); }, {passive:true});
    W.addEventListener("orientationchange", function(){ setTimeout(function(){ measure(); tick(); }, 200); });

    measure(); tick();

    function ready(){
      setTimeout(function(){
        var ld = $("#loader");
        if(ld) ld.classList.add("is-done");
        D.body.classList.add("is-ready");
        measure(); tick();
      }, reduce?0:520);
    }
    if(D.readyState==="complete") ready();
    else W.addEventListener("load", ready);
    setTimeout(function(){
      var ld = $("#loader");
      if(ld && !ld.classList.contains("is-done")){ ld.classList.add("is-done"); D.body.classList.add("is-ready"); }
    }, 2600);

    /* deep link */
    if(location.hash.indexOf("#service-")===0){
      serviceModal(location.hash.replace("#service-",""));
    }
  }

  SMA.app = { setLang:setLang, measure:measure, tick:tick, t:t, L:L, lang:function(){return lang;} };

  if(D.readyState==="loading") D.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
