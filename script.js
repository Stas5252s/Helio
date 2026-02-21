// ─── Cursor ─────────────────────────────────────────────────────────────────
const curEl = document.getElementById("cur");
let mx = innerWidth / 2,
  my = innerHeight / 2;
document.addEventListener("mousemove", (e) => {
  mx = e.clientX;
  my = e.clientY;
  curEl.style.left = mx + "px";
  curEl.style.top = my + "px";
});

// ─── Ring ticks ──────────────────────────────────────────────────────────────
function mktick(g, cx, cy, r1, r2, angleDeg, stroke, sw) {
  const a = (angleDeg * Math.PI) / 180 - Math.PI / 2;
  const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
  l.setAttribute("x1", cx + r1 * Math.cos(a));
  l.setAttribute("y1", cy + r1 * Math.sin(a));
  l.setAttribute("x2", cx + r2 * Math.cos(a));
  l.setAttribute("y2", cy + r2 * Math.sin(a));
  l.setAttribute("stroke", stroke);
  l.setAttribute("stroke-width", sw);
  g.appendChild(l);
}
const og2 = document.getElementById("outer-ticks");
for (let i = 0; i < 60; i++)
  mktick(
    og2,
    185,
    185,
    i % 5 === 0 ? 154 : 159,
    166,
    i * 6,
    i % 5 === 0 ? "rgba(0,229,255,.3)" : "rgba(0,229,255,.1)",
    i % 5 === 0 ? 1.4 : 0.7
  );
const ig2 = document.getElementById("inner-ticks");
for (let i = 0; i < 24; i++)
  mktick(
    ig2,
    185,
    185,
    128,
    136,
    i * 15,
    "rgba(127,255,127,.22)",
    i % 6 === 0 ? 1.3 : 0.6
  );

// ─── Sky canvas ──────────────────────────────────────────────────────────────
const skyC = document.getElementById("sky-canvas"),
  sctx = skyC.getContext("2d");
const parC = document.getElementById("particle-canvas"),
  pctx = parC.getContext("2d");
let W,
  H,
  stars = [];
function resize() {
  W = skyC.width = parC.width = innerWidth;
  H = skyC.height = parC.height = innerHeight;
  buildStars();
}
function buildStars() {
  stars = Array.from({ length: 280 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.5 + 0.15,
    a: Math.random() * 0.9 + 0.1,
    tw: Math.random() * Math.PI * 2,
    sp: 0.004 + Math.random() * 0.01,
  }));
}
resize();
addEventListener("resize", resize);

const L = (a, b, t) => a + (b - a) * t;
const LC = (a, b, t) => ({
  r: L(a.r, b.r, t),
  g: L(a.g, b.g, t),
  b: L(a.b, b.b, t),
});
const rgbc = (c) => `rgb(${c.r | 0},${c.g | 0},${c.b | 0})`;
const rgbac = (c, a) => `rgba(${c.r | 0},${c.g | 0},${c.b | 0},${a})`;

const SKYPAL = [
  { t: 0, top: { r: 2, g: 3, b: 15 }, bot: { r: 5, g: 3, b: 20 } },
  { t: 0.08, top: { r: 4, g: 5, b: 24 }, bot: { r: 8, g: 6, b: 30 } },
  { t: 0.2, top: { r: 6, g: 10, b: 40 }, bot: { r: 25, g: 15, b: 50 } },
  { t: 0.33, top: { r: 12, g: 18, b: 68 }, bot: { r: 150, g: 55, b: 42 } },
  { t: 0.42, top: { r: 28, g: 48, b: 115 }, bot: { r: 255, g: 115, b: 50 } },
  { t: 0.5, top: { r: 50, g: 100, b: 185 }, bot: { r: 220, g: 170, b: 115 } },
  { t: 0.65, top: { r: 72, g: 140, b: 222 }, bot: { r: 150, g: 200, b: 238 } },
  { t: 0.78, top: { r: 85, g: 155, b: 240 }, bot: { r: 170, g: 215, b: 248 } },
  { t: 0.88, top: { r: 62, g: 122, b: 210 }, bot: { r: 255, g: 148, b: 68 } },
  { t: 0.95, top: { r: 20, g: 36, b: 92 }, bot: { r: 255, g: 80, b: 28 } },
  { t: 1, top: { r: 2, g: 3, b: 15 }, bot: { r: 5, g: 3, b: 20 } },
];
function getPalSky(b) {
  const clamp = Math.max(0, Math.min(1, b));
  for (let i = 1; i < SKYPAL.length; i++) {
    if (clamp <= SKYPAL[i].t) {
      const t = (clamp - SKYPAL[i - 1].t) / (SKYPAL[i].t - SKYPAL[i - 1].t);
      return {
        top: LC(SKYPAL[i - 1].top, SKYPAL[i].top, t),
        bot: LC(SKYPAL[i - 1].bot, SKYPAL[i].bot, t),
      };
    }
  }
  return {
    top: SKYPAL[SKYPAL.length - 1].top,
    bot: SKYPAL[SKYPAL.length - 1].bot,
  };
}

let curB = 0,
  tgtB = 0;
const particles = Array.from({ length: 55 }, () => ({
  x: Math.random() * 2,
  y: 0.85 + Math.random() * 0.2,
  vx: (Math.random() - 0.5) * 0.00018,
  vy: -0.00015 - Math.random() * 0.00018,
  life: Math.random(),
  sz: Math.random() * 2 + 0.4,
  hue: 160 + Math.random() * 60,
}));

function drawSky() {
  curB += (tgtB - curB) * 0.0025;
  const p = getPalSky(curB);
  const g = sctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgbc(p.top));
  g.addColorStop(1, rgbc(p.bot));
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, W, H);

  if (curB > 0.24 && curB < 0.76) {
    const qi = Math.sin(((curB - 0.24) / 0.52) * Math.PI) * 0.42;
    const ag = sctx.createRadialGradient(
      W / 2,
      H * 0.72,
      0,
      W / 2,
      H * 0.72,
      W * 0.68
    );
    ag.addColorStop(0, rgbac(p.bot, qi));
    ag.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = ag;
    sctx.fillRect(0, 0, W, H);
  }

  const sa = Math.max(0, 1 - curB * 4);
  stars.forEach((s) => {
    s.tw += s.sp;
    const a = s.a * (0.5 + 0.5 * Math.sin(s.tw)) * sa;
    if (a < 0.01) return;
    sctx.beginPath();
    sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    sctx.fillStyle = `rgba(255,255,255,${a})`;
    sctx.fill();
  });

  const now = new Date();
  const nm = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const frac = nm / 1440;
  const sA = frac * Math.PI * 2 - Math.PI * 0.5;
  const sx = W * 0.5 + Math.cos(sA) * W * 0.38,
    sy = H * 0.5 + Math.sin(sA) * H * 0.52;

  if (curB > 0.06) {
    const sr = 20 + curB * 140,
      si = Math.min(0.72, curB);
    const sg = sctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    sg.addColorStop(0, `rgba(255,228,155,${si})`);
    sg.addColorStop(0.18, `rgba(255,165,65,${si * 0.55})`);
    sg.addColorStop(0.45, `rgba(255,110,35,${si * 0.2})`);
    sg.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, W, H);
    if (curB > 0.45) {
      sctx.beginPath();
      sctx.arc(sx, sy, 5 + curB * 10, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(255,245,205,${Math.min(1, curB * 1.3)})`;
      sctx.fill();
    }
  } else {
    const ma = Math.max(0, sa * 0.4);
    if (ma > 0.01) {
      const mr = 10 + sa * 30;
      sctx.beginPath();
      sctx.arc(sx, sy, mr, 0, Math.PI * 2);
      sctx.fillStyle = `rgba(200,215,240,${ma})`;
      sctx.fill();
      const mg = sctx.createRadialGradient(sx, sy, 0, sx, sy, mr * 3.5);
      mg.addColorStop(0, `rgba(150,170,220,${ma * 0.4})`);
      mg.addColorStop(1, "rgba(0,0,0,0)");
      sctx.fillStyle = mg;
      sctx.fillRect(0, 0, W, H);
    }
  }

  pctx.clearRect(0, 0, W, H);
  const pa = Math.max(0, (1 - curB * 2.8) * 0.38);
  if (pa > 0.015) {
    particles.forEach((p2) => {
      p2.x += p2.vx;
      p2.y += p2.vy;
      p2.life += 0.0025;
      if (p2.y < 0 || p2.x < -1 || p2.x > 2) {
        p2.x = Math.random() * 2;
        p2.y = 0.9 + Math.random() * 0.15;
        p2.life = 0;
      }
      const fade = Math.sin(p2.life * Math.PI) * 0.5;
      pctx.beginPath();
      pctx.arc(p2.x * W, p2.y * H, p2.sz, 0, Math.PI * 2);
      pctx.fillStyle = `hsla(${p2.hue},100%,72%,${pa * fade})`;
      pctx.fill();
    });
  }
  requestAnimationFrame(drawSky);
}
drawSky();

// ─── Orbital update ───────────────────────────────────────────────────────────
function updOrb(nm) {
  const frac = nm / 1440,
    C = 1043,
    off = C * (1 - frac);
  document.getElementById("dp").setAttribute("stroke-dashoffset", off);
  document.getElementById("dpg").setAttribute("stroke-dashoffset", off);
  const a = frac * Math.PI * 2 - Math.PI * 0.5;
  const ox = 185 + 166 * Math.cos(a),
    oy = 185 + 166 * Math.sin(a);
  ["orb-o", "orb-og"].forEach((id) => {
    document.getElementById(id).setAttribute("cx", ox);
    document.getElementById(id).setAttribute("cy", oy);
  });
  const oc =
    curB > 0.3 ? "#ffcc00" : curB > 0.1 ? "#ff9040" : "rgba(180,200,242,.8)";
  document.getElementById("orb-o").setAttribute("fill", oc);
  const ogc =
    curB > 0.3
      ? `rgba(255,204,0,${0.18 + curB * 0.4})`
      : `rgba(100,130,230,${0.12 + curB * 0.3})`;
  document.getElementById("orb-og").setAttribute("fill", ogc);
}

// ─── State ────────────────────────────────────────────────────────────────────
const S = {
  sunrise: null,
  sunset: null,
  noon: null,
  wx: null,
  notif: { dawn: false, noon: false, dusk: false, mid: false },
};
const toMin = (h, m) => h * 60 + m;
const fmt = (m) => {
  const h = Math.floor(m / 60) % 24,
    mm = Math.floor(m % 60);
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};
function getBri(nm) {
  if (!S.sunrise)
    return (
      0.5 + 0.5 * Math.cos((nm / 1440) * Math.PI * 2 + Math.PI) * 0.7 + 0.15
    );
  return (
    (Math.cos(((nm - (S.sunrise + S.sunset) / 2) / 720) * Math.PI) + 1) / 2
  );
}

// ─── Weather icons & labels ───────────────────────────────────────────────────
const WI = {
  0: "☀️",
  1: "🌤️",
  2: "⛅",
  3: "☁️",
  45: "🌫️",
  48: "🌫️",
  51: "🌦️",
  53: "🌦️",
  55: "🌧️",
  61: "🌧️",
  63: "🌧️",
  65: "🌧️",
  71: "🌨️",
  73: "🌨️",
  75: "❄️",
  80: "🌦️",
  81: "🌧️",
  82: "⛈️",
  95: "⛈️",
  96: "⛈️",
  99: "⛈️",
};
const WL = {
  0: "Clear Sky",
  1: "Mostly Clear",
  2: "Partly Cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Icy Fog",
  51: "Light Drizzle",
  53: "Drizzle",
  55: "Heavy Drizzle",
  61: "Light Rain",
  63: "Rain",
  65: "Heavy Rain",
  71: "Light Snow",
  73: "Snow",
  75: "Heavy Snow",
  80: "Showers",
  81: "Heavy Showers",
  82: "Violent Showers",
  95: "Thunderstorm",
  96: "Storm+Hail",
  99: "Heavy Storm",
};
const wicon = (c) => WI[c] || "🌡️";
const wlabel = (c) => WL[c] || "Unknown";
const wdirLabel = (d) => {
  const dirs = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  return dirs[Math.round(d / 22.5) % 16];
};
const uvRisk = (v) =>
  v < 3
    ? "LOW"
    : v < 6
    ? "MODERATE"
    : v < 8
    ? "HIGH"
    : v < 11
    ? "V.HIGH"
    : "EXTREME";
const uvColor = (v) =>
  v < 3
    ? "#4fc3f7"
    : v < 6
    ? "#ffcc00"
    : v < 8
    ? "#ff9800"
    : v < 11
    ? "#f44336"
    : "#9c27b0";

function updWx() {
  const wx = S.wx;
  if (!wx || !wx.current) return;
  const c = wx.current;
  // Center
  document.getElementById("wx-icon-big").textContent = wicon(
    c.weathercode || 0
  );
  document.getElementById("temp-big").textContent =
    Math.round(c.temperature) + "°";
  document.getElementById("feels-line").textContent = `Feels like ${Math.round(
    c.apparent_temperature
  )}°  ·  ${wlabel(c.weathercode || 0)}`;
  // Mini row
  document.getElementById("ms-wind").textContent = Math.round(c.windspeed);
  document.getElementById("ms-hum").textContent = c.relativehumidity;
  document.getElementById("ms-uv").textContent = (c.uv_index || 0).toFixed(1);
  document.getElementById("ms-press").textContent = Math.round(
    c.surface_pressure
  );
  document.getElementById("ms-cloud").textContent = c.cloudcover || 0;
  // Left
  document.getElementById("l-press").innerHTML = `${Math.round(
    c.surface_pressure
  )}<span class="unit">hPa</span>`;
  document.getElementById("l-hum").textContent = c.relativehumidity + "%";
  document.getElementById("hum-fill").style.width = c.relativehumidity + "%";
  document.getElementById("l-vis").innerHTML = `${(
    (c.visibility || 10000) / 1000
  ).toFixed(1)}<span class="unit">km</span>`;
  const dew = Math.round(c.temperature - (100 - c.relativehumidity) / 5);
  document.getElementById("l-dew").textContent = dew + "°";
  document.getElementById("l-rain").innerHTML = `${
    c.precipitation || 0
  }<span class="unit">mm</span>`;
  document.getElementById("l-rainp").textContent =
    (c.precipitation_probability || 0) + "%";
  document.getElementById("rain-fill").style.width =
    (c.precipitation_probability || 0) + "%";
  document.getElementById("l-cloud").textContent = (c.cloudcover || 0) + "%";
  document.getElementById("cl1").style.opacity =
    ((c.cloudcover || 0) / 100) * 0.75 + 0.06;
  const uv = c.uv_index || 0;
  document.getElementById("l-uv").textContent = uv.toFixed(1);
  document.getElementById("l-uv").style.color = uvColor(uv);
  document.getElementById("l-uvrisk").textContent = uvRisk(uv);
  document.getElementById("l-uvrisk").style.color = uvColor(uv);
  document
    .querySelectorAll(".uv-seg")
    .forEach((s, i) => s.classList.toggle("on", i < Math.floor(uv)));
  // Right
  document.getElementById("r-wind").innerHTML = `${Math.round(
    c.windspeed
  )}<span class="unit">km/h</span>`;
  document.getElementById("r-wdir").textContent = `${
    c.winddirection || 0
  }° ${wdirLabel(c.winddirection || 0)}`;
  document.getElementById("r-gust").innerHTML = `${Math.round(
    c.windgusts_10m || c.windspeed
  )}<span class="unit">km/h</span>`;
  document
    .getElementById("wind-needle")
    .setAttribute("transform", `rotate(${c.winddirection || 0},50,50)`);
  const wsa = 188,
    wsM = 120;
  document
    .getElementById("ws-arc")
    .setAttribute(
      "stroke-dashoffset",
      wsa - (Math.min(c.windspeed, wsM) / wsM) * wsa
    );
  document.getElementById("r-temp").textContent =
    Math.round(c.temperature) + "°";
  document.getElementById("r-feels").textContent =
    Math.round(c.apparent_temperature) + "°";
  const tPct = ((c.temperature + 20) / 60) * 100;
  document.getElementById("temp-fill").style.width =
    Math.max(0, Math.min(100, tPct)) + "%";
  document.getElementById("temp-dot").style.left = `calc(${Math.max(
    0,
    Math.min(100, tPct)
  )}% - 5px)`;
  if (wx.daily && wx.daily.temperature_2m_max) {
    document.getElementById("r-high").textContent =
      Math.round(wx.daily.temperature_2m_max[0]) + "°";
    document.getElementById("r-low").textContent =
      Math.round(wx.daily.temperature_2m_min[0]) + "°";
    const fc = document.getElementById("forecast");
    fc.innerHTML = "";
    const DN2 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (let i = 1; i <= 4; i++) {
      const d2 = new Date();
      d2.setDate(d2.getDate() + i);
      const code = wx.daily.weathercode?.[i] || 0;
      const div = document.createElement("div");
      div.className = "fc-d";
      div.innerHTML = `<div class="fc-name">${
        DN2[d2.getDay()]
      }</div><div class="fc-icon">${wicon(
        code
      )}</div><div class="fc-hi">${Math.round(
        wx.daily.temperature_2m_max[i] || 0
      )}°</div><div class="fc-lo">${Math.round(
        wx.daily.temperature_2m_min[i] || 0
      )}°</div>`;
      fc.appendChild(div);
    }
  }
  document.getElementById("r-cond").textContent = wlabel(c.weathercode || 0);
  document.getElementById("r-day").textContent = c.is_day ? "✦ YES" : "✧ NO";
  document.getElementById("r-day").style.color = c.is_day
    ? "#ffcc00"
    : "#4a7aff";
  const wc = Math.round(
    13.12 +
      0.6215 * c.temperature -
      11.37 * Math.pow(c.windspeed, 0.16) +
      0.3965 * c.temperature * Math.pow(c.windspeed, 0.16)
  );
  document.getElementById("r-chill").textContent = wc + "°";
  const hi = Math.round(
    -8.78469475556 +
      1.61139411 * c.temperature +
      2.33854883889 * c.relativehumidity -
      0.144939455844 * c.temperature * c.relativehumidity -
      0.012694 * c.temperature * c.temperature -
      0.0642835616438 * c.relativehumidity * c.relativehumidity +
      0.00221733 * c.temperature * c.temperature * c.relativehumidity +
      0.00229 * c.temperature * c.relativehumidity * c.relativehumidity
  );
  document.getElementById("r-heat").textContent =
    (c.temperature > 27 && c.relativehumidity > 40
      ? hi
      : Math.round(c.temperature)) + "°";
  // Bottom & mobile
  document.getElementById("b-temp").textContent =
    Math.round(c.temperature) + "°";
  document.getElementById("b-wind").textContent = Math.round(c.windspeed);
  document.getElementById("b-hum").textContent = c.relativehumidity + "%";
  document.getElementById("b-uv").textContent = uv.toFixed(1);
  document.getElementById("mb-wind").textContent = Math.round(c.windspeed);
  document.getElementById("mb-hum").textContent = c.relativehumidity;
  document.getElementById("mb-uv").textContent = uv.toFixed(1);
  document.getElementById("mb-press").textContent = Math.round(
    c.surface_pressure
  );
  document.getElementById("mb-rain").textContent = c.precipitation || 0;
  document.getElementById("mb-cloud").textContent = c.cloudcover || 0;
}

// ─── Phase ────────────────────────────────────────────────────────────────────
const PHASES = [
  [0, 0.06, "DEEP NIGHT"],
  [0.06, 0.18, "ASTRO TWILIGHT"],
  [0.18, 0.32, "NAUTICAL"],
  [0.32, 0.44, "CIVIL TWILIGHT"],
  [0.44, 0.55, "GOLDEN HOUR"],
  [0.55, 0.7, "MORNING"],
  [0.7, 0.85, "DAYTIME"],
  [0.85, 0.96, "SOLAR ZENITH"],
  [0.96, 1, "HIGH NOON"],
];
function getPhase(b, nm) {
  if (S.sunrise && Math.abs(nm - S.sunrise) < 40) return "GOLDEN HOUR · DAWN";
  if (S.sunset && Math.abs(nm - S.sunset) < 40) return "GOLDEN HOUR · DUSK";
  for (const [lo, hi, lbl] of PHASES) if (b >= lo && b < hi) return lbl;
  return "DAYTIME";
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 5500);
}
function checkN(nm) {
  if (!S.sunrise) return;
  const { sunrise, sunset, noon, notif } = S;
  if (Math.abs(nm - sunrise) < 0.5 && !notif.dawn) {
    notif.dawn = true;
    toast(`▲ SUNRISE  ${fmt(sunrise)}`);
  }
  if (noon && Math.abs(nm - noon) < 0.5 && !notif.noon) {
    notif.noon = true;
    toast(`● SOLAR ZENITH  ${fmt(noon)}`);
  }
  if (Math.abs(nm - sunset) < 0.5 && !notif.dusk) {
    notif.dusk = true;
    toast(`▽ SUNSET  ${fmt(sunset)}`);
  }
  if ((nm < 0.5 || nm > 1439.5) && !notif.mid) {
    notif.mid = true;
    toast("◉ MIDNIGHT · DARKEST HOUR");
  }
  if (nm > 700) notif.mid = false;
  if (nm < sunrise - 100) notif.dawn = false;
  if (noon && nm < noon - 100) notif.noon = false;
  if (nm < sunset - 100) notif.dusk = false;
}

// ─── Clock tick ───────────────────────────────────────────────────────────────
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
let lastPh = "";
function tick() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0"),
    m = String(now.getMinutes()).padStart(2, "0"),
    s = String(now.getSeconds()).padStart(2, "0");
  const ts = `${h}:${m}:${s}`;
  document.getElementById("clock").textContent = ts;
  document.getElementById("clock").dataset.t = ts;
  document.getElementById("secs-row").textContent = `/// ${s} ///`;
  document.getElementById("date-center").textContent = `${
    DAYS[now.getDay()]
  } · ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  const nm = toMin(now.getHours(), now.getMinutes()) + now.getSeconds() / 60;
  tgtB = getBri(nm);
  updOrb(nm);
  // Clock glow
  const cg =
    curB > 0.4
      ? "rgba(0,229,255,.65)"
      : curB > 0.15
      ? "rgba(255,107,53,.5)"
      : "rgba(80,100,220,.48)";
  const cg2 = curB > 0.4 ? "rgba(0,229,255,.22)" : "rgba(60,80,200,.18)";
  document.getElementById(
    "clock"
  ).style.textShadow = `0 0 14px ${cg},0 0 45px ${cg2},0 0 90px ${cg2}`;
  document.getElementById("temp-big").style.color =
    curB > 0.5 ? "#ff9340" : curB > 0.2 ? "#ff6b35" : "#00d4ff";
  // Brightness
  const bpct = Math.round(curB * 100);
  document.getElementById("l-bri").textContent = bpct + "%";
  document.getElementById("bri-fill").style.width = bpct + "%";
  // Phase
  const ph = getPhase(curB, nm);
  if (ph !== lastPh) {
    lastPh = ph;
    document.getElementById("phase-lbl").textContent = ph;
  }
  document.getElementById("phase-prog-fill").style.width =
    (nm / 1440) * 100 + "%";
  checkN(nm);
  if (S.wx) updWx();
}

// ─── APIs ─────────────────────────────────────────────────────────────────────
async function fetchSun(lat, lng) {
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,weathercode&timezone=auto&forecast_days=5`
    );
    const d = await r.json();
    const sr = new Date(d.daily.sunrise[0]),
      ss = new Date(d.daily.sunset[0]);
    S.sunrise = toMin(sr.getHours(), sr.getMinutes());
    S.sunset = toMin(ss.getHours(), ss.getMinutes());
    S.noon = Math.round((S.sunrise + S.sunset) / 2);
    const dl = S.sunset - S.sunrise;
    const setIds = (ids, val) =>
      ids.forEach((id) => {
        const e = document.getElementById(id);
        if (e) e.textContent = val;
      });
    setIds(["l-sr", "b-sr", "mb-sr"], fmt(S.sunrise));
    setIds(["l-ss", "b-ss", "mb-ss"], fmt(S.sunset));
    setIds(["l-noon", "b-noon"], fmt(S.noon));
    document.getElementById("l-dlen").textContent = `${Math.floor(dl / 60)}h ${
      dl % 60
    }m`;
    if (!S.wx) S.wx = { daily: d.daily, current: null };
    else S.wx.daily = d.daily;
  } catch (e) {
    console.warn(e);
  }
}

async function fetchWx(lat, lng) {
  try {
    const vars = [
      "temperature_2m",
      "apparent_temperature",
      "weathercode",
      "windspeed_10m",
      "winddirection_10m",
      "windgusts_10m",
      "relativehumidity_2m",
      "surface_pressure",
      "cloudcover",
      "precipitation",
      "precipitation_probability",
      "visibility",
      "uv_index",
      "is_day",
    ].join(",");
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=${vars}&timezone=auto`
    );
    const d = await r.json();
    const c = d.current;
    if (!S.wx) S.wx = { current: null };
    S.wx.current = {
      temperature: c.temperature_2m,
      apparent_temperature: c.apparent_temperature,
      weathercode: c.weathercode,
      windspeed: c.windspeed_10m,
      winddirection: c.winddirection_10m,
      windgusts_10m: c.windgusts_10m,
      relativehumidity: c.relativehumidity_2m,
      surface_pressure: c.surface_pressure,
      cloudcover: c.cloudcover,
      precipitation: c.precipitation,
      precipitation_probability: c.precipitation_probability,
      visibility: c.visibility,
      uv_index: c.uv_index,
      is_day: c.is_day,
    };
  } catch (e) {
    console.warn(e);
  }
}

async function rGeo(lat, lng) {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      { headers: { "Accept-Language": "en" } }
    );
    const d = await r.json();
    const city =
      d.address.city ||
      d.address.town ||
      d.address.village ||
      d.address.county ||
      "";
    const cc = (d.address.country_code || "").toUpperCase();
    document.getElementById("loc-display").textContent = `📡 ${
      city ? city + ", " + cc : lat.toFixed(2) + "°, " + lng.toFixed(2) + "°"
    }`;
    document.getElementById("t-lat").textContent = (+lat).toFixed(4) + "°";
    document.getElementById("t-lon").textContent = (+lng).toFixed(4) + "°";
  } catch (e) {}
}

function initGeo() {
  const fb = () => {
    document.getElementById("loc-display").textContent =
      "📡 LOCATION UNAVAILABLE";
    S.sunrise = toMin(6, 20);
    S.sunset = toMin(19, 40);
    S.noon = toMin(13, 0);
    const setIds = (ids, val) =>
      ids.forEach((id) => {
        const e = document.getElementById(id);
        if (e) e.textContent = val;
      });
    setIds(["l-sr", "b-sr", "mb-sr"], fmt(S.sunrise));
    setIds(["l-ss", "b-ss", "mb-ss"], fmt(S.sunset));
    setIds(["l-noon", "b-noon"], fmt(S.noon));
    document.getElementById("l-dlen").textContent = "13h 20m";
  };
  if (!navigator.geolocation) {
    fb();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude: lat, longitude: lng, altitude: alt } = pos.coords;
      document.getElementById("t-alt").textContent =
        alt != null ? Math.round(alt) + " m" : "-- m";
      await Promise.all([
        rGeo(lat, lng),
        fetchSun(lat, lng),
        fetchWx(lat, lng),
      ]);
      setInterval(() => fetchWx(lat, lng), 5 * 60 * 1000);
    },
    fb,
    { enableHighAccuracy: true }
  );
}

initGeo();
setInterval(tick, 1000);
tick();
