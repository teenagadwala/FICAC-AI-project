/* ============================================================
   NutriScanAI — dashboard.js
   Modular ES6, async/await, Supabase + Chart.js + Plotly.
   Sections:
     1. Config & Supabase client
     2. Auth guard
     3. Data layer (fetch + localStorage cache)
     4. Derived stats / health score / junk analysis
     5. AI recommendations & notifications
     6. Rendering (stat cards, gauge, insight lists)
     7. Charts (Chart.js + Plotly)
     8. PDF / report export
     9. Theme toggle + bootstrap
============================================================ */

/* ---------------------------------------------------------
   1. CONFIG
--------------------------------------------------------- */
const SUPABASE_URL = "https://YOUR_PROJECT.supabase.co";   // <-- replace
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";        // <-- replace

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CACHE_KEY = "nutriscanai_food_scans_cache_v1";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const JUNK_FOODS = ["pizza", "hamburger", "burger", "french fries", "fries", "hot dog", "ice cream", "soda", "donut", "fried chicken"];

const RECOMMENDED_DAILY_CALORIES = 2200;
const RECOMMENDED_DAILY_FAT = 70;      // grams
const RECOMMENDED_DAILY_PROTEIN = 60;  // grams

/* ---------------------------------------------------------
   2. AUTH GUARD
--------------------------------------------------------- */
let currentUser = null;

async function requireAuth() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    window.location.href = "login.html";
    return null;
  }
  return data.user;
}

function renderUserChip(user) {
  const email = user.email || "user";
  document.getElementById("userEmailLabel").textContent = email.split("@")[0];
  document.getElementById("userAvatar").textContent = email.slice(0, 2).toUpperCase();
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.href = "login.html";
});

/* ---------------------------------------------------------
   3. DATA LAYER — fetch + localStorage cache
--------------------------------------------------------- */
function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) return null;
    return parsed.rows;
  } catch {
    return null;
  }
}

function writeCache(rows) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ cachedAt: Date.now(), rows }));
  } catch {
    /* localStorage may be unavailable in some sandboxed contexts — fail silently */
  }
}

async function fetchFoodScans(userId, { forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = readCache();
    if (cached) return cached;
  }
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const { data, error } = await supabase
    .from("food_scans")
    .select("id,user_id,food_name,calories,protein,carbs,fat,category,image_url,created_at")
    .eq("user_id", userId)
    .gte("created_at", sixMonthsAgo.toISOString())
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Failed to fetch food_scans:", error.message);
    return [];
  }
  writeCache(data);
  return data;
}

/* ---------------------------------------------------------
   4. DERIVED STATS
--------------------------------------------------------- */
const isJunk = (row) => {
  const name = (row.category === "junk") ? "junk" : (row.food_name || "").toLowerCase();
  if (row.category === "junk") return true;
  return JUNK_FOODS.some((j) => name.includes(j));
};

const daysAgo = (n) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

function withinLastNDays(rows, n) {
  const cutoff = daysAgo(n - 1);
  return rows.filter((r) => new Date(r.created_at) >= cutoff);
}

function sum(rows, key) {
  return rows.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);
}

function groupByDay(rows, n) {
  const buckets = {};
  for (let i = n - 1; i >= 0; i--) {
    const d = daysAgo(i);
    buckets[d.toISOString().slice(0, 10)] = [];
  }
  rows.forEach((r) => {
    const key = r.created_at.slice(0, 10);
    if (buckets[key]) buckets[key].push(r);
  });
  return buckets;
}

function groupByMonth(rows, months) {
  const buckets = {};
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets[key] = [];
  }
  rows.forEach((r) => {
    const d = new Date(r.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (buckets[key]) buckets[key].push(r);
  });
  return buckets;
}

function computeCoreStats(rows) {
  const weekRows = withinLastNDays(rows, 7);
  const monthRows = withinLastNDays(rows, 30);

  const totalScans = rows.length;
  const totalWeeklyCalories = sum(weekRows, "calories");
  const totalMonthlyCalories = sum(monthRows, "calories");
  const avgCaloriesPerMeal = totalScans ? Math.round(sum(rows, "calories") / totalScans) : 0;

  const junkCountAll = rows.filter(isJunk).length;
  const junkPercentage = totalScans ? Math.round((junkCountAll / totalScans) * 100) : 0;

  const foodFrequency = {};
  rows.forEach((r) => { foodFrequency[r.food_name] = (foodFrequency[r.food_name] || 0) + 1; });
  const sortedFoods = Object.entries(foodFrequency).sort((a, b) => b[1] - a[1]);
  const mostConsumedFood = sortedFoods[0]?.[0] || "—";
  const leastConsumedFood = sortedFoods[sortedFoods.length - 1]?.[0] || "—";

  const totalProtein = Math.round(sum(rows, "protein"));
  const totalFat = Math.round(sum(rows, "fat"));
  const totalCarbs = Math.round(sum(rows, "carbs"));

  return {
    totalScans, totalWeeklyCalories, totalMonthlyCalories, avgCaloriesPerMeal,
    junkCountAll, junkPercentage, mostConsumedFood, leastConsumedFood,
    totalProtein, totalFat, totalCarbs, weekRows, monthRows,
  };
}

function computeHealthScore(rows) {
  const monthRows = withinLastNDays(rows, 30);
  if (monthRows.length === 0) return { score: 100, factors: [] };

  let score = 100;
  const factors = [];
  const avgDailyCalories = sum(monthRows, "calories") / 30;
  const avgDailyFat = sum(monthRows, "fat") / 30;
  const avgProteinPerMeal = sum(monthRows, "protein") / monthRows.length;
  const junkPct = (monthRows.filter(isJunk).length / monthRows.length) * 100;

  if (avgDailyCalories > RECOMMENDED_DAILY_CALORIES) { score -= 20; factors.push("Calories exceed the recommended daily limit"); }
  if (avgDailyFat > RECOMMENDED_DAILY_FAT) { score -= 20; factors.push("Fat intake is excessive"); }
  if (junkPct > 40) { score -= 30; factors.push("Junk food exceeds 40% of meals"); }
  if (avgProteinPerMeal < 15) { score -= 10; factors.push("Protein intake is insufficient"); }
  if (avgDailyCalories <= RECOMMENDED_DAILY_CALORIES && avgDailyFat <= RECOMMENDED_DAILY_FAT && junkPct <= 40) {
    score += 10; factors.push("Meals are well balanced");
  }

  score = Math.max(0, Math.min(100, score));
  return { score, factors, junkPct: Math.round(junkPct) };
}

function scoreBand(score) {
  if (score >= 90) return { label: "Excellent", cls: "excellent" };
  if (score >= 75) return { label: "Good", cls: "good" };
  if (score >= 50) return { label: "Average", cls: "average" };
  return { label: "Poor", cls: "poor" };
}

/* ---------------------------------------------------------
   5. AI RECOMMENDATIONS, INSIGHTS & NOTIFICATIONS
--------------------------------------------------------- */
function buildAIInsights(rows, stats, health) {
  const insights = [];
  const monthRows = withinLastNDays(rows, 30);
  const junkMonthCount = monthRows.filter(isJunk).length;

  if (junkMonthCount > 0) {
    insights.push(`You consumed junk food <b>${junkMonthCount}</b> time${junkMonthCount === 1 ? "" : "s"} this month.`);
  }
  if (health.junkPct > 25) {
    insights.push(`Reduce fried and processed foods by roughly <b>25%</b> to improve your score.`);
  }
  insights.push(`Increase fruits and vegetables to boost fibre and micronutrient intake.`);

  const avgDailyFat = sum(monthRows, "fat") / 30;
  if (avgDailyFat > RECOMMENDED_DAILY_FAT) insights.push(`<b>High fat intake detected</b> this month — average ${Math.round(avgDailyFat)}g/day.`);

  const avgDailyCalories = sum(monthRows, "calories") / 30;
  if (avgDailyCalories > RECOMMENDED_DAILY_CALORIES) insights.push(`<b>Excessive calorie consumption</b> detected this month.`);

  const avgProtein = monthRows.length ? sum(monthRows, "protein") / monthRows.length : 0;
  if (avgProtein < 15) insights.push(`Protein intake is <b>below recommended levels</b> — aim for more lean protein per meal.`);
  if (health.score >= 85) insights.push(`<b>Great job</b> maintaining balanced nutrition!`);

  if (stats.mostConsumedFood !== "—") {
    const count = rows.filter((r) => r.food_name === stats.mostConsumedFood).length;
    insights.push(`You consumed <b>${stats.mostConsumedFood}</b> ${count} time${count === 1 ? "" : "s"} recently.`);
  }
  insights.push(`Consider drinking more water alongside your meals.`);

  return insights.slice(0, 8);
}

function buildNotifications(health, stats) {
  const notifs = [];
  if (health.score >= 90) {
    notifs.push({ type: "success", text: "🎉 Congratulations on achieving healthy nutrition goals!" });
  }
  const monthRows = stats.monthRows;
  const avgDailyCalories = sum(monthRows, "calories") / 30;
  const avgDailyFat = sum(monthRows, "fat") / 30;

  if (avgDailyCalories > RECOMMENDED_DAILY_CALORIES) {
    notifs.push({ type: "warn", text: "⚠️ Warning: your calorie intake this month is above the recommended level." });
  }
  if (avgDailyFat > RECOMMENDED_DAILY_FAT) {
    notifs.push({ type: "warn", text: "⚠️ Warning: excessive fat intake detected this month." });
  }
  notifs.push({ type: "info", text: "🍎 Reminder: aim for balanced meals with protein, carbs, and healthy fats." });
  return notifs;
}

function buildAssistantMessages(rows, health) {
  const thisWeek = sum(withinLastNDays(rows, 7), "calories");
  const lastWeekRows = rows.filter((r) => {
    const d = new Date(r.created_at);
    return d >= daysAgo(13) && d < daysAgo(6);
  });
  const lastWeek = sum(lastWeekRows, "calories") || 1;
  const pctChange = Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const msgs = [];
  msgs.push(`Your calorie intake ${pctChange >= 0 ? "increased" : "decreased"} by ${Math.abs(pctChange)}% this week.`);
  msgs.push(`Your current health score is ${health.score}/100 (${scoreBand(health.score).label.toLowerCase()}).`);
  return msgs;
}

/* ---------------------------------------------------------
   6. RENDERING — stat cards, gauge, lists
--------------------------------------------------------- */
function statCardHTML({ icon, label, value, delta }) {
  return `
    <div class="card stat-card">
      <span class="stat-icon">${icon}</span>
      <div class="stat-label">${label}</div>
      <div class="stat-value">${value}</div>
      ${delta ? `<div class="stat-delta ${delta.dir}">${delta.text}</div>` : ""}
    </div>`;
}

function renderStatGrid(stats) {
  const grid = document.getElementById("statGrid");
  grid.innerHTML = [
    statCardHTML({ icon: "📊", label: "Total Scans", value: stats.totalScans }),
    statCardHTML({ icon: "🔥", label: "Weekly Calories", value: stats.totalWeeklyCalories.toLocaleString() }),
    statCardHTML({ icon: "📅", label: "Monthly Calories", value: stats.totalMonthlyCalories.toLocaleString() }),
    statCardHTML({ icon: "🍽️", label: "Avg Calories / Meal", value: stats.avgCaloriesPerMeal }),
    statCardHTML({ icon: "🍕", label: "Junk Food %", value: `${stats.junkPercentage}%` }),
    statCardHTML({ icon: "⭐", label: "Most Consumed Food", value: stats.mostConsumedFood }),
    statCardHTML({ icon: "🥩", label: "Total Protein", value: `${stats.totalProtein} g` }),
    statCardHTML({ icon: "🥑", label: "Total Fat", value: `${stats.totalFat} g` }),
    statCardHTML({ icon: "🍞", label: "Total Carbs", value: `${stats.totalCarbs} g` }),
  ].join("");
}

function renderWeeklySummary(stats) {
  const weekRows = stats.weekRows;
  const grid = document.getElementById("weeklySummaryGrid");
  const dailyAvg = weekRows.length ? Math.round(sum(weekRows, "calories") / 7) : 0;
  grid.innerHTML = [
    statCardHTML({ icon: "🔥", label: "Calories (7d)", value: sum(weekRows, "calories").toLocaleString() }),
    statCardHTML({ icon: "🥩", label: "Protein (7d)", value: `${Math.round(sum(weekRows, "protein"))} g` }),
    statCardHTML({ icon: "🥑", label: "Fat (7d)", value: `${Math.round(sum(weekRows, "fat"))} g` }),
    statCardHTML({ icon: "🍞", label: "Carbs (7d)", value: `${Math.round(sum(weekRows, "carbs"))} g` }),
    statCardHTML({ icon: "📸", label: "Meals Scanned", value: weekRows.length }),
    statCardHTML({ icon: "📈", label: "Daily Avg Calories", value: dailyAvg }),
  ].join("");
}

function renderJunkStats(rows, stats) {
  const weekJunk = withinLastNDays(rows, 7).filter(isJunk).length;
  const monthJunk = withinLastNDays(rows, 30).filter(isJunk).length;
  const grid = document.getElementById("junkStatGrid");
  grid.innerHTML = [
    statCardHTML({ icon: "🍔", label: "Junk Scans (Total)", value: stats.junkCountAll }),
    statCardHTML({ icon: "📉", label: "Junk % of Meals", value: `${stats.junkPercentage}%` }),
    statCardHTML({ icon: "🗓️", label: "Junk (This Week)", value: weekJunk }),
    statCardHTML({ icon: "📆", label: "Junk (This Month)", value: monthJunk }),
  ].join("");
}

function renderNutritionInsights(rows, stats) {
  const byDay = groupByDay(rows, 30);
  let best = null, worst = null;
  Object.entries(byDay).forEach(([day, dayRows]) => {
    if (!dayRows.length) return;
    const junkPct = (dayRows.filter(isJunk).length / dayRows.length) * 100;
    const cals = sum(dayRows, "calories");
    const scoreProxy = 100 - junkPct - Math.max(0, (cals - RECOMMENDED_DAILY_CALORIES) / 20);
    if (!best || scoreProxy > best.scoreProxy) best = { day, scoreProxy };
    if (!worst || scoreProxy < worst.scoreProxy) worst = { day, scoreProxy };
  });
  const activeDays = Object.values(byDay).filter((d) => d.length > 0).length;
  const monthRows = withinLastNDays(rows, 30);

  const grid = document.getElementById("nutritionInsightsGrid");
  grid.innerHTML = [
    statCardHTML({ icon: "⭐", label: "Most Consumed", value: stats.mostConsumedFood }),
    statCardHTML({ icon: "🍃", label: "Least Consumed", value: stats.leastConsumedFood }),
    statCardHTML({ icon: "🍽️", label: "Avg Cal / Meal", value: stats.avgCaloriesPerMeal }),
    statCardHTML({ icon: "📸", label: "Scans This Month", value: monthRows.length }),
    statCardHTML({ icon: "🏆", label: "Best Nutrition Day", value: best ? best.day : "—" }),
    statCardHTML({ icon: "⚠️", label: "Worst Nutrition Day", value: worst ? worst.day : "—" }),
    statCardHTML({ icon: "📅", label: "Active Days", value: activeDays }),
  ].join("");

  document.getElementById("activeDaysPill").textContent = `${activeDays} active days this month`;
}

function renderPredictions(rows, health, stats) {
  const monthRows = withinLastNDays(rows, 30);
  const avgDailyCalories = monthRows.length ? sum(monthRows, "calories") / 30 : 0;
  const predictedMonthlyCalories = Math.round(avgDailyCalories * 30 * 1.02); // mild trend extrapolation

  const prevJunkPct = health.junkPct ?? stats.junkPercentage;
  const predictedJunkPct = Math.max(0, Math.round(prevJunkPct * 0.9)); // assume slight improvement if engaged
  const predictedScore = Math.max(0, Math.min(100, Math.round(health.score + (10 - prevJunkPct / 10))));

  const trend = predictedScore >= health.score ? "Improving" : "Declining";

  const grid = document.getElementById("predictionGrid");
  grid.innerHTML = [
    statCardHTML({ icon: "🔮", label: "Est. Calories Next Month", value: predictedMonthlyCalories.toLocaleString() }),
    statCardHTML({ icon: "💯", label: "Expected Health Score", value: `${predictedScore}/100` }),
    statCardHTML({ icon: "🍕", label: "Expected Junk %", value: `${predictedJunkPct}%` }),
    statCardHTML({ icon: "📈", label: "Nutrition Trend", value: trend }),
  ].join("");
}

function renderHealthScore(health) {
  const band = scoreBand(health.score);
  document.getElementById("gaugeScore").textContent = health.score;
  const badge = document.getElementById("scoreBadge");
  badge.textContent = band.label;
  badge.className = `score-badge ${band.cls}`;
  document.getElementById("scoreDesc").textContent = health.factors.length
    ? health.factors.join(" · ")
    : "Not enough recent data to compute detailed factors — keep scanning meals for sharper insights.";

  const circumference = 2 * Math.PI * 78;
  const offset = circumference - (health.score / 100) * circumference;
  const fg = document.getElementById("gaugeFg");
  fg.setAttribute("stroke-dasharray", circumference.toFixed(1));
  requestAnimationFrame(() => { fg.style.strokeDashoffset = offset.toFixed(1); });
}

function renderAIInsights(list) {
  const el = document.getElementById("aiInsightsList");
  el.innerHTML = list.map((text, i) => `<li style="animation-delay:${i * 60}ms;">💡 <span>${text}</span></li>`).join("");
}

function renderNotifications(notifs) {
  const el = document.getElementById("notifStack");
  el.innerHTML = notifs.map((n) => `<div class="notif ${n.type}">${n.text}</div>`).join("");
}

function renderSkeletons() {
  const grid = document.getElementById("statGrid");
  grid.innerHTML = Array.from({ length: 9 }).map(() => `
    <div class="card stat-card">
      <div class="skeleton skel-line"></div>
      <div class="skeleton skel-value"></div>
    </div>`).join("");
}

/* ---------------------------------------------------------
   7. CHARTS
--------------------------------------------------------- */
let chartInstances = {};
function destroyChart(id) {
  if (chartInstances[id]) { chartInstances[id].destroy(); delete chartInstances[id]; }
}

function chartTheme() {
  const dark = document.body.getAttribute("data-theme") === "dark";
  return {
    grid: dark ? "rgba(255,255,255,0.06)" : "rgba(6,46,33,0.06)",
    text: dark ? "#a9c9bd" : "#4d6a60",
    green: "#34d399", greenSoft: "rgba(52,211,153,0.25)",
    orange: "#fb923c", orangeSoft: "rgba(251,146,60,0.25)",
  };
}

function renderWeeklyCharts(rows) {
  const theme = chartTheme();
  const byDay = groupByDay(rows, 7);
  const labels = Object.keys(byDay).map((d) => d.slice(5));
  const calories = Object.values(byDay).map((dayRows) => sum(dayRows, "calories"));

  destroyChart("weeklyLine");
  chartInstances.weeklyLine = new Chart(document.getElementById("weeklyLineChart"), {
    type: "line",
    data: { labels, datasets: [{ label: "Calories", data: calories, borderColor: theme.green, backgroundColor: theme.greenSoft, tension: .35, pointRadius: 4 }] },
    options: { plugins: { legend: { display: false } }, scales: { x: { grid: { color: theme.grid }, ticks: { color: theme.text } }, y: { grid: { color: theme.grid }, ticks: { color: theme.text } } } },
  });

  destroyChart("weeklyArea");
  chartInstances.weeklyArea = new Chart(document.getElementById("weeklyAreaChart"), {
    type: "line",
    data: { labels, datasets: [{ label: "Calories", data: calories, fill: true, borderColor: theme.orange, backgroundColor: theme.orangeSoft, tension: .4, pointRadius: 0 }] },
    options: { plugins: { legend: { display: false } }, scales: { x: { grid: { color: theme.grid }, ticks: { color: theme.text } }, y: { grid: { color: theme.grid }, ticks: { color: theme.text } } } },
  });
}

function renderMonthlyCharts(rows) {
  const theme = chartTheme();
  const byMonth = groupByMonth(rows, 6);
  const labels = Object.keys(byMonth);
  const calories = Object.values(byMonth).map((r) => sum(r, "calories"));
  const protein = Object.values(byMonth).map((r) => sum(r, "protein"));
  const fat = Object.values(byMonth).map((r) => sum(r, "fat"));
  const carbs = Object.values(byMonth).map((r) => sum(r, "carbs"));

  destroyChart("monthlyCalorie");
  chartInstances.monthlyCalorie = new Chart(document.getElementById("monthlyCalorieChart"), {
    type: "bar",
    data: { labels, datasets: [{ label: "Calories", data: calories, backgroundColor: theme.green, borderRadius: 6 }] },
    options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: theme.text } }, y: { grid: { color: theme.grid }, ticks: { color: theme.text } } } },
  });

  destroyChart("monthlyMacro");
  chartInstances.monthlyMacro = new Chart(document.getElementById("monthlyMacroChart"), {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Protein (g)", data: protein, borderColor: theme.green, tension: .3 },
        { label: "Fat (g)", data: fat, borderColor: theme.orange, tension: .3 },
        { label: "Carbs (g)", data: carbs, borderColor: "#7ce8c1", tension: .3 },
      ],
    },
    options: { plugins: { legend: { labels: { color: theme.text } } }, scales: { x: { grid: { color: theme.grid }, ticks: { color: theme.text } }, y: { grid: { color: theme.grid }, ticks: { color: theme.text } } } },
  });

  Plotly.newPlot("plotlyMonthlyTrend", [
    { x: labels, y: calories, type: "scatter", mode: "lines+markers", name: "Calories", line: { color: theme.green } },
    { x: labels, y: fat, type: "scatter", mode: "lines+markers", name: "Fat (g)", line: { color: theme.orange } },
  ], plotlyLayout(theme, "Month"), { displayModeBar: false, responsive: true });
}

function renderJunkPie(rows) {
  const theme = chartTheme();
  const junk = rows.filter(isJunk).length;
  const balanced = rows.length - junk;
  destroyChart("junkPie");
  chartInstances.junkPie = new Chart(document.getElementById("junkPieChart"), {
    type: "doughnut",
    data: { labels: ["Junk Food", "Balanced / Healthy"], datasets: [{ data: [junk, balanced], backgroundColor: [theme.orange, theme.green], borderWidth: 0 }] },
    options: { plugins: { legend: { position: "bottom", labels: { color: theme.text } } }, cutout: "65%" },
  });
}

function renderRadar(rows, stats) {
  const theme = chartTheme();
  const monthRows = withinLastNDays(rows, 30);
  const days = 30;
  const norm = (v, target) => Math.max(0, Math.min(100, Math.round((v / target) * 100)));
  const avgDailyCal = sum(monthRows, "calories") / days;
  const avgDailyProtein = sum(monthRows, "protein") / days;
  const avgDailyFat = sum(monthRows, "fat") / days;
  const avgDailyCarbs = sum(monthRows, "carbs") / days;
  const junkScore = 100 - stats.junkPercentage;

  destroyChart("radar");
  chartInstances.radar = new Chart(document.getElementById("radarChart"), {
    type: "radar",
    data: {
      labels: ["Calories", "Protein", "Carbs", "Fat", "Low Junk"],
      datasets: [{
        label: "Your balance",
        data: [norm(avgDailyCal, RECOMMENDED_DAILY_CALORIES), norm(avgDailyProtein, RECOMMENDED_DAILY_PROTEIN), norm(avgDailyCarbs, 250), norm(avgDailyFat, RECOMMENDED_DAILY_FAT), junkScore],
        backgroundColor: "rgba(52,211,153,0.25)", borderColor: "#34d399", pointBackgroundColor: "#fb923c",
      }],
    },
    options: { scales: { r: { angleLines: { color: theme.grid }, grid: { color: theme.grid }, pointLabels: { color: theme.text }, ticks: { display: false } } }, plugins: { legend: { display: false } } },
  });
}

function plotlyLayout(theme, xTitle) {
  return {
    paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: theme.text, family: "Inter" },
    margin: { t: 10, r: 10, b: 40, l: 40 },
    xaxis: { title: xTitle, gridcolor: theme.grid },
    yaxis: { gridcolor: theme.grid },
    legend: { orientation: "h" },
  };
}

function renderSunbursts(rows) {
  const theme = chartTheme();
  // Top foods sunburst: category -> food
  const catMap = {};
  rows.forEach((r) => {
    const cat = isJunk(r) ? "Junk" : "Healthy/Balanced";
    catMap[cat] = catMap[cat] || {};
    catMap[cat][r.food_name] = (catMap[cat][r.food_name] || 0) + 1;
  });
  const labels = ["All Foods"], parents = [""], values = [rows.length];
  Object.entries(catMap).forEach(([cat, foods]) => {
    labels.push(cat); parents.push("All Foods"); values.push(Object.values(foods).reduce((a, b) => a + b, 0));
    Object.entries(foods).forEach(([food, count]) => { labels.push(`${food} (${cat})`); parents.push(cat); values.push(count); });
  });
  Plotly.newPlot("plotlyTopFoodsSunburst", [{ type: "sunburst", labels, parents, values, branchvalues: "total",
    marker: { colors: labels.map((_, i) => i % 2 ? theme.green : theme.orange) } }],
    { paper_bgcolor: "rgba(0,0,0,0)", font: { color: theme.text }, margin: { t: 10, l: 0, r: 0, b: 0 } },
    { displayModeBar: false, responsive: true });

  // Calorie contribution sunburst: category -> food -> calories
  const calMap = {};
  rows.forEach((r) => {
    const cat = isJunk(r) ? "Junk" : "Healthy/Balanced";
    calMap[cat] = calMap[cat] || {};
    calMap[cat][r.food_name] = (calMap[cat][r.food_name] || 0) + (Number(r.calories) || 0);
  });
  const l2 = ["Total Calories"], p2 = [""], v2 = [sum(rows, "calories")];
  Object.entries(calMap).forEach(([cat, foods]) => {
    const catTotal = Object.values(foods).reduce((a, b) => a + b, 0);
    l2.push(cat); p2.push("Total Calories"); v2.push(catTotal);
    Object.entries(foods).forEach(([food, cals]) => { l2.push(`${food} · ${cat}`); p2.push(cat); v2.push(cals); });
  });
  Plotly.newPlot("plotlyCalorieSunburst", [{ type: "sunburst", labels: l2, parents: p2, values: v2, branchvalues: "total",
    marker: { colors: l2.map((_, i) => i % 2 ? theme.orange : theme.green) } }],
    { paper_bgcolor: "rgba(0,0,0,0)", font: { color: theme.text }, margin: { t: 10, l: 0, r: 0, b: 0 } },
    { displayModeBar: false, responsive: true });
}

function renderHeatmap(rows) {
  const theme = chartTheme();
  const byDay = groupByDay(rows, 180);
  const dates = Object.keys(byDay);
  const weeks = [];
  const weekday = [];
  let week = 0, lastDow = null;
  const z = [], x = [], y = [];
  const dowLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  dates.forEach((dateStr) => {
    const d = new Date(dateStr);
    const dow = d.getDay();
    if (lastDow !== null && dow < lastDow) week++;
    lastDow = dow;
    x.push(week); y.push(dowLabels[dow]); z.push(byDay[dateStr].length);
  });
  Plotly.newPlot("plotlyHeatmap", [{
    type: "histogram2d", x, y, z, histfunc: "sum",
    colorscale: [[0, "rgba(52,211,153,0.08)"], [0.5, "#34d399"], [1, "#fb923c"]],
  }], { ...plotlyLayout(theme, "Week"), yaxis: { gridcolor: theme.grid, categoryorder: "array", categoryarray: dowLabels } },
    { displayModeBar: false, responsive: true });
}

function renderAllCharts(rows, stats) {
  renderWeeklyCharts(rows);
  renderMonthlyCharts(rows);
  renderJunkPie(rows);
  renderRadar(rows, stats);
  renderSunbursts(rows);
  renderHeatmap(rows);
}

/* ---------------------------------------------------------
   8. EXPORT / REPORTS
--------------------------------------------------------- */
function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

document.getElementById("downloadWeeklyBtn").addEventListener("click", () => {
  downloadCSV("nutriscanai_weekly_report.csv", withinLastNDays(window.__allRows || [], 7));
});
document.getElementById("downloadMonthlyBtn").addEventListener("click", () => {
  downloadCSV("nutriscanai_monthly_report.csv", withinLastNDays(window.__allRows || [], 30));
});
document.getElementById("exportPdfBtn").addEventListener("click", async () => {
  const { jsPDF } = window.jspdf;
  const target = document.getElementById("dashboardContent");
  const canvas = await html2canvas(target, { backgroundColor: null, scale: 1.5 });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF("p", "pt", "a4");
  const pageWidth = pdf.internal.pageSize.getWidth();
  const imgHeight = (canvas.height * pageWidth) / canvas.width;
  let heightLeft = imgHeight, position = 0;
  pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight);
  heightLeft -= pdf.internal.pageSize.getHeight();
  while (heightLeft > 0) {
    position -= pdf.internal.pageSize.getHeight();
    pdf.addPage();
    pdf.addImage(imgData, "PNG", 0, position, pageWidth, imgHeight);
    heightLeft -= pdf.internal.pageSize.getHeight();
  }
  pdf.save("nutriscanai_report.pdf");
});

/* ---------------------------------------------------------
   9. THEME TOGGLE + BOOTSTRAP
--------------------------------------------------------- */
document.getElementById("themeToggle").addEventListener("click", () => {
  const body = document.body;
  const next = body.getAttribute("data-theme") === "dark" ? "light" : "dark";
  body.setAttribute("data-theme", next);
  document.getElementById("themeToggle").textContent = next === "dark" ? "☀️" : "🌙";
  if (window.__allRows) {
    const stats = computeCoreStats(window.__allRows);
    renderAllCharts(window.__allRows, stats);
  }
});

document.getElementById("refreshBtn").addEventListener("click", () => bootstrap(true));

async function bootstrap(forceRefresh = false) {
  renderSkeletons();
  currentUser = await requireAuth();
  if (!currentUser) return;
  renderUserChip(currentUser);

  const rows = await fetchFoodScans(currentUser.id, { forceRefresh });
  window.__allRows = rows;

  document.getElementById("lastSyncLabel").textContent = `Synced ${new Date().toLocaleTimeString()}`;
  document.getElementById("totalScansPill").textContent = `${rows.length} total scans`;

  if (!rows.length) {
    document.getElementById("emptyStateSection").classList.remove("hidden");
    document.getElementById("dashboardContent").classList.add("hidden");
    return;
  }
  document.getElementById("emptyStateSection").classList.add("hidden");
  document.getElementById("dashboardContent").classList.remove("hidden");

  const stats = computeCoreStats(rows);
  const health = computeHealthScore(rows);

  renderStatGrid(stats);
  renderWeeklySummary(stats);
  renderJunkStats(rows, stats);
  renderNutritionInsights(rows, stats);
  renderPredictions(rows, health, stats);
  renderHealthScore(health);
  renderAIInsights(buildAIInsights(rows, stats, health));
  renderNotifications(buildNotifications(health, stats));
  renderAllCharts(rows, stats);
}

bootstrap();