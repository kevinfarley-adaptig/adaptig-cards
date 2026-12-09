(function () {
  var root = document.getElementById('build'); if (!root) return;
  var stage = root.querySelector('.build-stage'), svg = document.getElementById('buildsvg');
  var beats = [].slice.call(root.querySelectorAll('.beat'));
  var rail = root.querySelector('.steprail'), railBtns = [].slice.call(rail.querySelectorAll('button'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var E = {
    lin: function (t) { return t; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    io: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    back: function (t) { var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  };
  function seg(u, r) { return Math.min(1, Math.max(0, (u - r[0]) / (r[1] - r[0]))); }
  var items = [].map.call(svg.querySelectorAll('[data-a]'), function (el) {
    return { el: el, a: el.dataset.a.split(',').map(Number), o: el.dataset.o ? el.dataset.o.split(',').map(Number) : null, e: E[el.dataset.e || 'out'], last: -9 };
  });
  var sil = document.getElementById('silpath'), pencil = document.getElementById('pencil');
  var silLen = sil.getTotalLength(), silRange = sil.dataset.a.split(',').map(Number);

  // Camera: the box of the drawing that must stay in view at each moment (x, y, width, height).
  var CAM = {
    wide: [[0, [330, 430, 940, 450]], [.85, [380, 470, 840, 400]], [1.15, [420, 590, 760, 280]], [1.9, [420, 590, 760, 280]],
           [2.25, [400, 100, 830, 740]], [2.9, [400, 100, 830, 740]], [3.15, [380, 40, 990, 836]], [4.0, [380, 40, 990, 836]], [4.6, [250, 50, 1130, 850]], [5, [250, 50, 1130, 850]]],
    tall: [[0, [380, 470, 840, 400]], [.85, [400, 520, 800, 350]], [1.15, [424, 610, 752, 250]], [1.9, [424, 610, 752, 250]],
           [2.25, [410, 110, 810, 720]], [2.9, [410, 110, 810, 720]], [3.15, [420, 40, 940, 810]], [4.0, [420, 40, 940, 810]], [4.6, [384, 120, 832, 760]], [5, [384, 120, 832, 760]]]
  };
  var W = 1, H = 1, desk = false, target = [0, 0, 1, 1];
  function measure() {
    var r = stage.getBoundingClientRect(); W = r.width; H = r.height;
    desk = window.matchMedia('(min-width: 900px)').matches && root.classList.contains('on');
    if (desk) {
      var left = Math.max(W * .40, (W - Math.min(W, 1080)) / 2 + 22 + 408 + 36);
      target = [left, H * .05, W - left - 24, H * .84];
    } else { target = [W * .03, H * .05, W * .94, H * .76]; }
  }
  function camera(u) {
    var k = desk ? CAM.wide : CAM.tall, i = 0;
    while (i < k.length - 2 && u > k[i + 1][0]) i++;
    var t = E.io(seg(u, [k[i][0], k[i + 1][0]])), a = k[i][1], b = k[i + 1][1];
    var f = [0, 1, 2, 3].map(function (n) { return a[n] + (b[n] - a[n]) * t; });
    var s = Math.min(target[2] / f[2], target[3] / f[3]);
    var vx = f[0] - (target[0] + (target[2] - f[2] * s) / 2) / s, vy = f[1] - (target[1] + (target[3] - f[3] * s) * (desk ? .82 : .5)) / s;
    svg.setAttribute('viewBox', vx.toFixed(1) + ' ' + vy.toFixed(1) + ' ' + (W / s).toFixed(1) + ' ' + (H / s).toFixed(1));
  }
  function apply(u) {
    for (var n = 0; n < items.length; n++) {
      var it = items[n], t = it.e(seg(u, it.a));
      if (it.o) t *= 1 - E.io(seg(u, it.o));
      t = Math.round(t * 1000) / 1000;
      if (t !== it.last) { it.last = t; it.el.style.setProperty('--t', t); }
    }
    var p = sil.getPointAtLength(E.io(seg(u, silRange)) * silLen);
    pencil.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ')');
    camera(u);
    var step = u < 1 ? 0 : u < 2 ? 1 : u < 3 ? 2 : u < 4.02 ? 3 : 4;
    rail.dataset.on = step > 0 ? '1' : '0';
    railBtns.forEach(function (b, n) { if (n + 1 === Math.min(step, 3)) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }
  function hands() {
    var d = new Date(), m = d.getMinutes(), h = d.getHours() % 12 + m / 60;
    document.getElementById('hh').setAttribute('transform', 'rotate(' + (h * 30) + ' 800 340)');
    document.getElementById('mh').setAttribute('transform', 'rotate(' + (m * 6) + ' 800 340)');
  }
  hands(); setInterval(hands, 30000);

  if (reduce) { measure(); return; }
  root.classList.add('on');
  function focusY() {
    if (desk) return window.innerHeight * .5;
    var r = stage.getBoundingClientRect();
    return (r.bottom + window.innerHeight) / 2;
  }
  function readU() {
    var f = focusY(), u = 0;
    for (var n = 0; n < beats.length; n++) {
      var r = beats[n].getBoundingClientRect();
      if (f >= r.bottom) { u = n + 1; continue; }
      if (f > r.top) {
        var span = r.height;
        if (n === beats.length - 1 && desk) span -= window.innerHeight - f; // finish before the scene lets go
        u = n + Math.min(1, (f - r.top) / span);
      }
      break;
    }
    return u;
  }
  var cur = 0, goal = 0, ticking = false;
  function frame() {
    cur += (goal - cur) * .16;
    if (Math.abs(goal - cur) < .0008) cur = goal;
    apply(cur);
    if (cur !== goal) requestAnimationFrame(frame); else ticking = false;
  }
  function kick() { goal = readU(); if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', function () { measure(); kick(); });
  railBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var beat = beats[Number(b.dataset.beat)], r = beat.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top + r.height * .62 - focusY(), behavior: 'smooth' });
    });
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { root.classList.toggle('live', en[0].isIntersecting); }).observe(stage);
  } else { root.classList.add('live'); }
  measure(); cur = goal = readU(); apply(cur);
  window.__buildU = function (u) { cur = goal = u; measure(); apply(u); };
})();

(function () {
  var Q = [
    ["f", "How many of your staff use AI in their work each week?", ["A few keen people", "Around half", "Most of us"]],
    ["f", "Have your staff had hands-on AI workshops?", ["Not yet", "Some have", "Most have"]],
    ["f", "Do staff share a common way of talking about AI, such as how to write a good prompt?", ["Not yet", "In pockets", "Yes, across the school"]],
    ["p", "Has your leadership team agreed what AI is for at your school?", ["Not yet", "We're discussing it", "Yes, it's agreed"]],
    ["p", "Do you have AI guidance that staff know and follow?", ["Not yet", "Drafted or partly in use", "Yes, in daily use"]],
    ["p", "Is there a plan for AI over the next year or two?", ["Not yet", "An informal one", "Written, with priorities"]],
    ["b", "Do you have a team of staff who build AI solutions for real school tasks and share them with colleagues?", ["Not yet", "A team exists, but it has not built anything yet", "Yes, and their solutions are in use"]],
    ["b", "Has AI changed how a real task gets done at your school?", ["Not yet", "One or two examples", "Several, and we track them"]]
  ];
  var R = {
    A: ["Ready to lay the foundation",
        "Some of your staff use AI and there has been some training, in bits and pieces. What turns that into progress is a clear strategy: everyone brought to a shared basic level, while your leadership starts on the plans.",
        ["Run a hands-on session for all staff, using their own real tasks", "Have leadership agree what AI is for at your school", "Notice who takes to it quickly. They are your future champions"]],
    B: ["Plans in hand. Time to lay the foundation",
        "Your leadership has direction, which many schools are still working towards. The next move is giving every member of staff the skills to follow it.",
        ["Run hands-on sessions for all staff, using their own real tasks", "Share the plan with staff in plain language", "Notice who takes to it quickly. They are your future champions"]],
    C: ["Foundation laid. Time to draw up the plans",
        "Your staff have the basics and a shared language. The next move is leadership agreeing priorities, so that energy has somewhere to go.",
        ["Have leadership agree what AI is for at your school", "Turn that into a short written roadmap with priorities", "Give staff clear guidance they can follow day to day"]],
    D: ["Foundation and plans in place. Ready to build",
        "Your staff have the skills and your leadership has a direction. The next move is a team of champions who build real solutions.",
        ["Name a group of around ten champions from across the school", "Give each one a real problem from their own job to solve", "Measure what changes and show it to leadership"]],
    E: ["You're building. Time to extend",
        "You have the foundation, the plans and people building on them. The next move is spreading what works.",
        ["Share your champions' solutions across departments", "Report the measured gains to leadership and governors", "Bring a second group of champions through"]]
  };
  var NAMES = { f: "Foundation", p: "Plans", b: "Build" };
  var LEVELS = [
    ["AI curious", "There is interest, some use and some training, in bits and pieces, without a clear strategy yet."],
    ["AI literate", "Your staff share the basics and a common language for AI."],
    ["AI native", "AI is part of how work gets done at your school."],
    ["AI institutionalised", "AI use runs on agreed plans and a named team, and does not depend on a few people."]
  ];
  var ans = [], i = 0;
  var $ = function (id) { return document.getElementById(id); };
  if (!$("checkBox")) return;

  function label(r) { return r < 0.34 ? "Getting started" : r <= 0.75 ? "Under way" : "In place"; }
  function ratios() {
    var t = { f: [0, 0], p: [0, 0], b: [0, 0] };
    Q.forEach(function (q, n) { t[q[0]][0] += ans[n]; t[q[0]][1] += 2; });
    return { f: t.f[0] / t.f[1], p: t.p[0] / t.p[1], b: t.b[0] / t.b[1] };
  }
  function showQ() {
    $("checkQ").hidden = false; $("checkR").hidden = true;
    $("qCount").textContent = "Question " + (i + 1) + " of " + Q.length;
    $("qText").textContent = Q[i][1];
    $("progBar").style.width = ((i + 1) / Q.length * 100) + "%";
    var box = $("qOpts"); box.textContent = "";
    Q[i][2].forEach(function (txt, v) {
      var b = document.createElement("button");
      b.className = "opt"; b.dataset.v = v; b.textContent = txt; box.appendChild(b);
    });
    $("qBack").hidden = i === 0;
    var qq = $("checkQ"); qq.classList.remove("swap"); void qq.offsetWidth; qq.classList.add("swap");
  }
  function showR() {
    var r = ratios(), ok = function (x) { return x > 0.75; };
    var key = !ok(r.f) ? (ok(r.p) ? "B" : "A") : !ok(r.p) ? "C" : !ok(r.b) ? "D" : "E";
    var res = R[key];
    $("checkQ").hidden = true; $("checkR").hidden = false;
    var lv = key === "A" || key === "B" ? 0 : key === "C" || key === "D" ? 1 : (r.f === 1 && r.p === 1 && r.b === 1) ? 3 : 2;
    $("rHead").textContent = "Your school is " + LEVELS[lv][0];
    $("rLevel").textContent = LEVELS[lv][1];
    var lad = $("rLadder"); lad.textContent = "";
    LEVELS.forEach(function (L, n) {
      var sp = document.createElement("span"); sp.textContent = L[0];
      if (n === lv) sp.className = "on"; lad.appendChild(sp);
    });
    $("rMove").textContent = res[0];
    var gap = { A: "the foundation and the plans are", B: "the foundation is", C: "the plans are" }[key];
    $("rText").textContent = res[1] + (gap && r.b >= 0.75 ? " You already have people building with AI. Until " + gap + " in place, what they build stays with them." : "");
    var m = $("rMeters"); m.textContent = "";
    ["f", "p", "b"].forEach(function (k) {
      var row = document.createElement("div"); row.className = "meter-row";
      var n = document.createElement("b"); n.textContent = NAMES[k];
      var bar = document.createElement("div"); bar.className = "meter-bar";
      var fill = document.createElement("span"); fill.style.width = Math.max(8, Math.round(r[k] * 100)) + "%";
      bar.appendChild(fill);
      var e = document.createElement("em"); e.textContent = label(r[k]);
      row.appendChild(n); row.appendChild(bar); row.appendChild(e); m.appendChild(row);
    });
    var ul = $("rSteps"); ul.textContent = "";
    res[2].forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    var body = "Hi Kevin,\n\nI took the AI adoption check on your site.\n\nLevel: " + LEVELS[lv][0] + "\nNext move: " + res[0] +
      "\nFoundation: " + label(r.f) + "\nPlans: " + label(r.p) + "\nBuild: " + label(r.b) + "\n\nMy answers:\n" +
      Q.map(function (q, n) { return (n + 1) + ". " + q[1] + " " + q[2][ans[n]]; }).join("\n") +
      "\n\nPlease send me the full report for my school.\n\nName:\nSchool:\nRole:\n";
    $("fLevel").value = LEVELS[lv][0];
    $("fMove").value = res[0];
    $("fAreas").value = "Foundation: " + label(r.f) + "; Plans: " + label(r.p) + "; Build: " + label(r.b);
    $("fAnswers").value = Q.map(function (q, n) { return (n + 1) + ". " + q[1] + " " + q[2][ans[n]]; }).join("\n");
    $("rMail").href = "mailto:kevin@adaptig.com?subject=" + encodeURIComponent("My school's AI adoption check: " + LEVELS[lv][0]) +
      "&body=" + encodeURIComponent(body);
  }
  $("qOpts").addEventListener("click", function (e) {
    var b = e.target.closest(".opt"); if (!b) return;
    ans[i] = Number(b.dataset.v);
    if (i < Q.length - 1) { i++; showQ(); } else { showR(); }
  });
  $("qBack").addEventListener("click", function () { if (i > 0) { i--; showQ(); } });
  $("rAgain").addEventListener("click", function () { ans = []; i = 0; showQ(); });
})();

(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var doc = document.documentElement;
  // reading progress under the header, and the story timeline
  var bar = document.querySelector('.readbar'), tl = document.querySelector('.timeline');
  var tlItems = tl ? [].slice.call(tl.children) : [];
  function onScroll() {
    var max = doc.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--read', max > 0 ? Math.min(1, window.scrollY / max) : 0);
    if (tl && !reduce) {
      var r = tl.getBoundingClientRect(), line = window.innerHeight * .62;
      tl.style.setProperty('--tp', Math.min(1, Math.max(0, (line - r.top - 26) / (r.height - 52))));
      tlItems.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top + 28 < line); });
    }
  }
  if (tl && reduce) tlItems.forEach(function (li) { li.classList.add('on'); });
  var tick = false;
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; onScroll(); }); } }, { passive: true });
  window.addEventListener('resize', onScroll); onScroll();

  // reveal on scroll
  var sel = '.sec-head:not(.beat-card), .fact, .worked h3, .names li, .case, .offer, .post, .view, .timeline li, .lines li, .adaptig-grid > div, .faq details, .book, .starts, .check, .how-card, .stat-card, .hq, .teachers .form, .ngo-grid > div, .contact .wrap > *';
  var els = [].slice.call(document.querySelectorAll(sel));
  var marks = [].slice.call(document.querySelectorAll('.mark.rvm'));
  if (reduce || !('IntersectionObserver' in window)) return;
  els.forEach(function (el) {
    el.classList.add('rv');
    var sibs = [].filter.call(el.parentNode.children, function (c) { return c.matches(sel); });
    el.style.setProperty('--i', Math.min(sibs.indexOf(el), 8));
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in'); io.unobserve(en.target);
      if (en.target.classList.contains('fact')) count(en.target.querySelector('b'));
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  els.concat(marks).forEach(function (el) { io.observe(el); });

  // numbers count up
  function count(b) {
    var m = b && b.textContent.match(/^(\d+)(.*)$/); if (!m) return;
    var end = Number(m[1]), tail = m[2], t0 = null, dur = 900 + Math.min(700, end * 2);
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      b.textContent = Math.round(end * e) + tail;
      if (p < 1) requestAnimationFrame(step);
    }
    b.textContent = '0' + tail; requestAnimationFrame(step);
  }
})();
(function () {
  var mb = document.querySelector('.menu-btn'), mm = document.getElementById('mobileMenu');
  var more = document.querySelector('.more'), moreBtn = document.querySelector('.more-btn');
  function setMenu(open) {
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    mb.querySelector('.menu-word').textContent = open ? 'Close' : 'Menu';
    mm.hidden = !open;
  }
  function setMore(open) { moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); more.classList.toggle('open', open); }
  if (mb && mm) {
    mb.addEventListener('click', function () { setMenu(mm.hidden); });
    mm.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1100) setMenu(false); });
  }
  if (more && moreBtn) {
    moreBtn.addEventListener('click', function (e) { e.stopPropagation(); setMore(!more.classList.contains('open')); });
    more.addEventListener('click', function (e) { if (e.target.closest('a')) setMore(false); });
    document.addEventListener('click', function (e) { if (!more.contains(e.target)) setMore(false); });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (mm && !mm.hidden) { setMenu(false); mb.focus(); }
    if (more && more.classList.contains('open')) { setMore(false); moreBtn.focus(); }
  });
})();
// quotes row: tabs jump to a group, arrows step through, nothing moves on its own
(function () {
  var reel = document.getElementById('saidReel'); if (!reel) return;
  var cards = [].slice.call(reel.children), tabs = [].slice.call(document.querySelectorAll('.said-tab'));
  var prev = document.getElementById('saidPrev'), next = document.getElementById('saidNext'), nEl = document.getElementById('saidN');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, first = 0, last = 0, tick = false, snapT = 0;
  function pos(i) { return cards[i].offsetLeft - cards[0].offsetLeft; }
  function max() { return reel.scrollWidth - reel.clientWidth; }
  function read() {
    tick = false;
    var R = reel.getBoundingClientRect(), f = -1, l = -1, near = 0, nd = 1e9;
    cards.forEach(function (c, i) {
      var r = c.getBoundingClientRect(), d = Math.abs(r.left - R.left);
      if (d < nd) { nd = d; near = i; }
      if (r.left >= R.left - 2 && r.right <= R.right + 2) { if (f < 0) f = i; l = i; }
    });
    if (f < 0) { f = l = near; }
    first = f; last = l;
    var g = cards[first].getAttribute('data-g');
    tabs.forEach(function (b) { var on = b.getAttribute('data-g') === g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    nEl.textContent = (first === last ? (first + 1) : (first + 1) + ' to ' + (last + 1)) + ' of ' + cards.length;
    prev.disabled = reel.scrollLeft < 4; next.disabled = reel.scrollLeft > max() - 4;
  }
  function snapBack() { clearTimeout(snapT); snapT = 0; reel.style.scrollSnapType = ''; }
  function go(i) {
    var x = Math.max(0, Math.min(max(), pos(Math.max(0, Math.min(cards.length - 1, i)))));
    // snapping fights a scripted scroll in Safari, so it is off while the row moves
    clearTimeout(snapT); reel.style.scrollSnapType = 'none';
    if (calm) { reel.scrollLeft = x; snapBack(); return; }
    reel.scrollTo({ left: x, behavior: 'smooth' });
    snapT = setTimeout(function () { if (Math.abs(reel.scrollLeft - x) > 2) reel.scrollLeft = x; snapBack(); }, 700);
  }
  reel.addEventListener('touchstart', function () { if (snapT) snapBack(); }, { passive: true });
  reel.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(read); } }, { passive: true });
  window.addEventListener('resize', read);
  prev.addEventListener('click', function () { go(first - Math.max(1, last - first + 1)); });
  next.addEventListener('click', function () { go(first + Math.max(1, last - first + 1)); });
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      var g = b.getAttribute('data-g');
      for (var i = 0; i < cards.length; i++) if (cards[i].getAttribute('data-g') === g) { go(i); break; }
    });
  });
  read();
})();

document.querySelectorAll(".js-form").forEach(function (f) {
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = f.querySelector("button[type=submit]"); btn.disabled = true;
    fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(new FormData(f)).toString() })
      .then(function (r) { if (!r.ok) throw r; f.hidden = true; f.nextElementSibling.hidden = false; var to = f.getAttribute("action"); if (to) window.location.href = to; })
      .catch(function () {
        btn.disabled = false;
        var lines = [];
        new FormData(f).forEach(function (v, k) { if (k !== "form-name" && k !== "bot-field" && v) lines.push(k.replace(/_/g, " ") + ": " + v); });
        var subj = f.getAttribute("name") === "adoption-check" ? "My school's AI adoption check" : "Please send me the three free pages";
        window.location.href = "mailto:kevin@adaptig.com?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(lines.join("\n"));
      });
  });
});
