/* ============================================================
   scene3d — WebGL chapter (lazy, capability-gated)
   Three.js from CDN, loaded only when the device can carry it.
   ============================================================ */
(function(){
  "use strict";
  var html = document.documentElement;
  if(html.getAttribute("data-gpu") !== "full") return;

  var CDN = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";
  var started = false, failed = false;

  function fallback(){
    if(failed) return;
    failed = true;
    html.setAttribute("data-gpu","lite");
    html.setAttribute("data-gpu-reason","webgl-init");
    var st = document.getElementById("stage");
    if(st) st.classList.remove("is-on");
  }

  function boot(){
    var THREE = window.__THREE;
    if(!THREE) return fallback();
    try{ build(THREE); }catch(e){ fallback(); }
  }

  function build(THREE){
    if(started) return;
    started = true;

    var canvas = document.getElementById("gl");
    var stage = document.getElementById("stage");
    if(!canvas || !stage) return;

    var isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
    var renderer;
    try{
      renderer = new THREE.WebGLRenderer({canvas:canvas, antialias:!isSmall, alpha:true, powerPreference:"high-performance"});
    }catch(e){ return fallback(); }
    if(!renderer || !renderer.getContext()) return fallback();

    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, isSmall?2:1.9));
    renderer.setClearColor(0x000000, 0);
    if("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 6.4);

    /* --- procedural environment: gives the metal something real to reflect --- */
    function envTexture(){
      var c = document.createElement("canvas");
      c.width = 1024; c.height = 512;
      var x = c.getContext("2d");
      var g = x.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#070a14");
      g.addColorStop(0.34, "#0b1226");
      g.addColorStop(0.47, "#39445c");
      g.addColorStop(0.515, "#e6ebf3");
      g.addColorStop(0.545, "#9aa3b1");
      g.addColorStop(0.66, "#141c33");
      g.addColorStop(1, "#05060a");
      x.fillStyle = g; x.fillRect(0, 0, 1024, 512);

      var warm = x.createLinearGradient(560, 0, 900, 0);
      warm.addColorStop(0, "rgba(228,199,123,0)");
      warm.addColorStop(.5, "rgba(240,214,150,.95)");
      warm.addColorStop(1, "rgba(228,199,123,0)");
      x.fillStyle = warm; x.fillRect(560, 92, 340, 16);

      var cool = x.createLinearGradient(60, 0, 420, 0);
      cool.addColorStop(0, "rgba(90,150,255,0)");
      cool.addColorStop(.5, "rgba(120,175,255,.85)");
      cool.addColorStop(1, "rgba(90,150,255,0)");
      x.fillStyle = cool; x.fillRect(60, 150, 360, 12);

      x.fillStyle = "rgba(255,255,255,.9)"; x.fillRect(300, 40, 120, 6);

      var tex = new THREE.CanvasTexture(c);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      if("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envMap = pmrem.fromEquirectangular(envTexture()).texture;
    pmrem.dispose();

    var world = new THREE.Group();
    scene.add(world);

    /* layout: keep the object on the empty side of the headline */
    var baseX = 0, baseY = 0, baseScale = 1;
    function layout(){
      var rtl = document.documentElement.dir === "rtl";
      var w = window.innerWidth;
      if(w < 700){ baseX = 0; baseY = 2.05; baseScale = 0.50; }
      else if(w < 1080){ baseX = rtl ? -1.65 : 1.65; baseY = 0.08; baseScale = 0.80; }
      else { baseX = rtl ? -2.42 : 2.42; baseY = 0.04; baseScale = 0.94; }
      world.position.set(baseX, baseY, 0);
      world.scale.setScalar(baseScale);
    }
    layout();

    /* --- the metal knot --- */
    var knotGeo = new THREE.TorusKnotGeometry(1.0, 0.30, isSmall?160:250, isSmall?24:40, 2, 3);
    var knotMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfe5ee, metalness: 1, roughness: 0.17,
      envMap: envMap, envMapIntensity: 1.55,
      clearcoat: 1, clearcoatRoughness: 0.22,
      transparent: true, opacity: 1
    });
    var knot = new THREE.Mesh(knotGeo, knotMat);
    knot.rotation.set(0.35, 0.2, 0);
    world.add(knot);

    /* --- gold orbit rings --- */
    var ringMat = new THREE.MeshStandardMaterial({color:0xE4C77B, metalness:1, roughness:0.28, envMap:envMap, envMapIntensity:1.2, transparent:true, opacity:.9});
    var ringA = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.006, 6, 220), ringMat);
    ringA.rotation.set(Math.PI/2.35, 0, 0.3);
    var ringB = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.004, 6, 220), ringMat.clone());
    ringB.material.opacity = 0.55;
    ringB.rotation.set(Math.PI/1.85, 0.6, -0.2);
    world.add(ringA, ringB);

    /* --- particle field (the ecosystem) --- */
    var COUNT = isSmall ? 1500 : 3400;
    var pos = new Float32Array(COUNT*3);
    var seeds = new Float32Array(COUNT);
    for(var i=0;i<COUNT;i++){
      var r = 2.2 + Math.pow(Math.random(), 0.7) * 3.4;
      var th = Math.random()*Math.PI*2;
      var ph = Math.acos(2*Math.random()-1);
      pos[i*3]   = r*Math.sin(ph)*Math.cos(th);
      pos[i*3+1] = r*Math.cos(ph)*0.72;
      pos[i*3+2] = r*Math.sin(ph)*Math.sin(th);
      seeds[i] = Math.random();
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos,3));
    var pMat = new THREE.PointsMaterial({
      color: 0xA8BEDD, size: isSmall?0.030:0.024, sizeAttenuation:true,
      transparent:true, opacity:0.55, depthWrite:false
    });
    var points = new THREE.Points(pGeo, pMat);
    world.add(points);

    /* --- a thin lattice: three big circles suggesting a system --- */
    var latticeMat = new THREE.MeshBasicMaterial({color:0x8FB6FF, transparent:true, opacity:0.10});
    for(var k=0;k<3;k++){
      var ring = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.0025, 4, 160), latticeMat);
      ring.rotation.set(k*Math.PI/3, k*Math.PI/4, k*Math.PI/5);
      world.add(ring);
    }

    /* --- lights (metal needs them even with an env map) --- */
    var key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(4,5,6); scene.add(key);
    var gold = new THREE.PointLight(0xE4C77B, 22, 16); gold.position.set(-3.4,1.8,2.4); scene.add(gold);
    var blue = new THREE.PointLight(0x4C86FF, 16, 16); blue.position.set(3.2,-2.2,1.6); scene.add(blue);
    scene.add(new THREE.AmbientLight(0x1b2440, 0.9));

    /* --- state --- */
    var ptr = {x:0,y:0}, ptrT = {x:0,y:0};
    var prog = 0, progT = 0, visible = true, raf = 0, last = performance.now();
    var clockStart = last;

    function resize(){
      var w = window.innerWidth, h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
      layout();
    }
    resize();
    window.addEventListener("resize", resize, {passive:true});

    if(!("ontouchstart" in window)){
      window.addEventListener("mousemove", function(e){
        ptrT.x = (e.clientX / window.innerWidth - 0.5) * 2;
        ptrT.y = (e.clientY / window.innerHeight - 0.5) * 2;
      }, {passive:true});
    }

    function smooth(a,b,x){ var t = Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); }

    function frame(now){
      raf = requestAnimationFrame(frame);
      if(!visible) return;
      var dt = Math.min(0.05, (now-last)/1000); last = now;
      var tsec = (now - clockStart)/1000;

      ptr.x += (ptrT.x - ptr.x) * 0.045;
      ptr.y += (ptrT.y - ptr.y) * 0.045;
      prog += (progT - prog) * 0.075;

      var p = prog;
      var fadeKnot = 1 - smooth(0.34, 0.72, p);

      knot.rotation.y = 0.2 + p * 2.6 + tsec * 0.09 + ptr.x * 0.25;
      knot.rotation.x = 0.35 + p * 0.9 - ptr.y * 0.18;
      var ks = 1 + p * 0.18;
      knot.scale.setScalar(ks);
      knotMat.opacity = fadeKnot;
      knot.visible = fadeKnot > 0.01;

      ringA.rotation.z = 0.3 + tsec*0.06 + p*1.1;
      ringB.rotation.z = -0.2 - tsec*0.04 - p*0.8;
      ringA.material.opacity = 0.9 * (0.35 + 0.65*fadeKnot);
      ringB.material.opacity = 0.55 * (0.35 + 0.65*fadeKnot);

      var ps = 1 + smooth(0.05, 0.95, p) * 0.62;
      points.scale.setScalar(ps);
      points.rotation.y = tsec*0.035 + p*0.9 + ptr.x*0.12;
      points.rotation.x = ptr.y*0.08;
      pMat.opacity = 0.30 + smooth(0.12, 0.62, p)*0.52;

      world.rotation.z = p*0.22;
      world.rotation.x = -ptr.y*0.06;

      var pull = smooth(0.04, 0.78, p);
      world.position.x = baseX * (1-pull) + ptr.x*0.10;
      world.position.y = baseY * (1-pull) - ptr.y*0.10;
      world.scale.setScalar(baseScale * (1 + p*0.16));

      camera.position.z = (window.innerWidth < 700 ? 7.0 : 6.4) - smooth(0,1,p)*1.4;
      camera.position.x = ptr.x * 0.28;
      camera.position.y = -ptr.y * 0.20;
      camera.lookAt(0,0,0);

      renderer.render(scene, camera);
    }

    function startLoop(){
      if(!raf){ last = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function stopLoop(){
      if(raf){ cancelAnimationFrame(raf); raf = 0; }
    }

    document.addEventListener("visibilitychange", function(){
      visible = !document.hidden;
      if(visible) startLoop(); else stopLoop();
    });

    canvas.addEventListener("webglcontextlost", function(e){ e.preventDefault(); stopLoop(); fallback(); });

    window.SMA = window.SMA || {};
    window.SMA.scene = {
      scroll: function(y, m){
        var end = (m.revTop || 0) + (m.revSpan || 1);
        progT = Math.min(1, Math.max(0, y / Math.max(1, end)));
        var on = y < end + window.innerHeight * 0.35;
        if(on && !stage.classList.contains("is-on")){ stage.classList.add("is-on"); startLoop(); }
        if(!on && stage.classList.contains("is-on")){ stage.classList.remove("is-on"); }
      },
      setDir: function(){ layout(); },
      ready: true
    };

    stage.classList.add("is-on");
    startLoop();
  }

  /* --- load three only when the browser is idle and near the top --- */
  function inject(){
    var s = document.createElement("script");
    s.type = "module";
    s.textContent =
      "import * as THREE from '"+CDN+"';\n" +
      "window.__THREE = THREE;\n" +
      "window.dispatchEvent(new Event('sma-three-ready'));\n";
    s.onerror = fallback;
    document.head.appendChild(s);
  }

  window.addEventListener("sma-three-ready", boot, {once:true});
  setTimeout(function(){
    if("requestIdleCallback" in window) requestIdleCallback(inject, {timeout:2500});
    else setTimeout(inject, 400);
  }, 260);

  setTimeout(function(){ if(!started) fallback(); }, 9000);
})();
