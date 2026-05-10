/* ===========================
   DATA
=========================== */
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

/* ===========================
   POPUP
=========================== */
function showPopup(message) {
  document.getElementById("popupMessage").textContent = message;
  document.getElementById("customPopup").style.display = "flex";
}

function closePopup() {
  document.getElementById("customPopup").style.display = "none";
}

/* ===========================
   SECTION SWITCH
=========================== */
function showSection(section, element) {
  document.querySelectorAll(".main > div")
    .forEach(s => s.style.display = "none");
  document.getElementById(section + "-section").style.display = "block";
  document.querySelectorAll(".sidebar-nav li")
    .forEach(li => li.classList.remove("active"));
  element.classList.add("active");
  renderAllTasks();
  updateAnalytics();
}

/* ===========================
   TIME UTILITIES
=========================== */
function convertTo24(h, m, p) {
  h = parseInt(h);
  m = parseInt(m);
  if (p === "PM" && h !== 12) h += 12;
  if (p === "AM" && h === 12) h = 0;
  return h + ":" + m.toString().padStart(2, "0");
}

function formatTime(t) {
  let [h, m] = t.split(":");
  h = parseInt(h);
  let p = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return h + ":" + m + " " + p;
}

function getTimeObject(time) {
  let [h, m] = time.split(":");
  let d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

/* ===========================
   COUNTDOWN
=========================== */
function getCountdown(start, end) {
  let now = new Date();
  let s = getTimeObject(start);
  let e = getTimeObject(end);
  if (e <= s) e.setDate(e.getDate() + 1);

  if (now < s) {
    let diff = (s - now) / 1000;
    let h = Math.floor(diff / 3600);
    let m = Math.floor((diff % 3600) / 60);
    let sec = Math.floor(diff % 60);
    return `Starts in ${h}h ${m}m ${sec}s`;
  }
  if (now >= s && now < e) {
    let diff = (e - now) / 1000;
    let h = Math.floor(diff / 3600);
    let m = Math.floor((diff % 3600) / 60);
    let sec = Math.floor(diff % 60);
    return `Ends in ${h}h ${m}m ${sec}s`;
  }
  return "Ended";
}

/* ===========================
   RENDER TASK LIST (Dashboard)
=========================== */
function renderTasks() {
  const list = document.getElementById("taskList");
  const empty = document.getElementById("emptyState");
  const badge = document.getElementById("taskCountBadge");

  list.innerHTML = "";

  if (tasks.length === 0) {
    empty.style.display = "block";
    badge.textContent = "0 tasks";
    updateDashboard();
    return;
  }

  empty.style.display = "none";
  badge.textContent = tasks.length + " task" + (tasks.length !== 1 ? "s" : "");

  tasks.forEach((task, i) => {
    let li = document.createElement("li");

    // Check mark
    let check = document.createElement("div");
    check.className = "task-check" + (task.completed ? " done" : "");
    check.innerHTML = task.completed ? "✓" : "";

    // Body
    let body = document.createElement("div");
    body.className = "task-body";

    let title = document.createElement("div");
    title.className = "task-title" + (task.completed ? " completed-text" : "");
    title.textContent = task.text;

    let meta = document.createElement("div");
    meta.className = "task-meta";
    meta.innerHTML = `<span>🕐 ${formatTime(task.start)}</span><span>→ ${formatTime(task.end)}</span>`;

    body.appendChild(title);
    body.appendChild(meta);

    // Countdown or failed
    if (task.failed) {
      let failLabel = document.createElement("div");
      failLabel.className = "task-failed-label";
      failLabel.textContent = "Missed";
      li.appendChild(check);
      li.appendChild(body);
      li.appendChild(failLabel);
    } else {
      let countdown = document.createElement("div");
      countdown.className = "task-countdown";
      countdown.textContent = getCountdown(task.start, task.end);
      li.appendChild(check);
      li.appendChild(body);
      li.appendChild(countdown);
    }

    // Delete button
    let del = document.createElement("button");
    del.className = "task-delete";
    del.textContent = "Remove";
    del.onclick = function (e) {
      e.stopPropagation();
      tasks.splice(i, 1);
      saveTasks();
    };
    li.appendChild(del);

    // Click to complete
    li.onclick = function () {
      if (task.failed) return;
      tasks[i].completed = true;
      saveTasks();
    };

    list.appendChild(li);
  });

  updateDashboard();
}

/* ===========================
   ADD TASK
=========================== */
function addTask() {
  let text = document.getElementById("taskInput").value.trim();
  let sh = document.getElementById("startHour").value;
  let sm = document.getElementById("startMinute").value;
  let sp = document.getElementById("startPeriod").value;
  let eh = document.getElementById("endHour").value;
  let em = document.getElementById("endMinute").value;
  let ep = document.getElementById("endPeriod").value;

  if (!text || !sh || !sm || !eh || !em) {
    showPopup("Please fill in the task name and both times.");
    return;
  }

  tasks.push({
    text,
    start: convertTo24(sh, sm, sp),
    end: convertTo24(eh, em, ep),
    completed: false,
    failed: false,
    startAlert: false,
    endAlert: false
  });

  document.getElementById("taskInput").value = "";
  document.getElementById("startHour").value = "";
  document.getElementById("startMinute").value = "";
  document.getElementById("endHour").value = "";
  document.getElementById("endMinute").value = "";

  saveTasks();
}

/* ===========================
   SAVE / CLEAR
=========================== */
function saveTasks() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
  renderTasks();
  renderAllTasks();
  updateAnalytics();
}

function clearTasks() {
  tasks = [];
  saveTasks();
}

/* ===========================
   FAILURE CHECK
=========================== */
function checkFailures() {
  let now = new Date();
  tasks.forEach(task => {
    let end = getTimeObject(task.end);
    if (now > end && !task.completed) task.failed = true;
  });
}

function checkReminders() {
  let now = new Date();
  tasks.forEach(task => {
    let start = getTimeObject(task.start);
    let end = getTimeObject(task.end);
    if (end <= start) end.setDate(end.getDate() + 1);

    let startDiff = (start - now) / 60000;
    let endDiff = (end - now) / 60000;

    if (startDiff <= 10 && startDiff > 0 && !task.startAlert) {
      showPopup("⏰ Starting soon: " + task.text);
      task.startAlert = true;
    }
    if (endDiff <= 10 && endDiff > 0 && !task.endAlert) {
      showPopup("⚠️ Ending soon: " + task.text);
      task.endAlert = true;
    }
  });
}

/* ===========================
   DASHBOARD STATS
=========================== */
function updateDashboard() {
  let total = tasks.length;
  let completed = tasks.filter(t => t.completed).length;
  let failed = tasks.filter(t => t.failed).length;
  let score = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("totalTasks").textContent = total;
  document.getElementById("completedTasks").textContent = completed;
  document.getElementById("failedTasks").textContent = failed;
  document.getElementById("productivityScore").textContent = score + "%";
}

/* ===========================
   ANALYTICS
=========================== */
function updateAnalytics() {
  let total = tasks.length;
  let completed = tasks.filter(t => t.completed).length;
  let failed = tasks.filter(t => t.failed).length;
  let score = total ? Math.round((completed / total) * 100) : 0;

  document.getElementById("analyticsTotal").textContent = total;
  document.getElementById("analyticsCompleted").textContent = completed;
  document.getElementById("analyticsFailed").textContent = failed;
  document.getElementById("analyticsScore").textContent = score + "%";

  // Progress ring (circumference = 2π×75 ≈ 471)
  let circle = document.getElementById("progressCircle");
  if (circle) {
    let circumference = 471;
    circle.style.strokeDashoffset = circumference - (score / 100) * circumference;
    document.getElementById("ringText").textContent = score + "%";
  }

  // Bar chart
  let barChart = document.getElementById("barChart");
  if (barChart) {
    let max = Math.max(total, 1);
    barChart.innerHTML = `
      ${barGroup("Total", total, max, "bar-total")}
      ${barGroup("Completed", completed, max, "bar-done")}
      ${barGroup("Missed", failed, max, "bar-missed")}
    `;
  }
}

function barGroup(label, val, max, cls) {
  let pct = Math.round((val / max) * 100);
  return `
    <div class="bar-group">
      <div class="bar-val">${val}</div>
      <div class="bar-wrap">
        <div class="bar-fill ${cls}" style="height:${pct}%"></div>
      </div>
      <div class="bar-label">${label}</div>
    </div>
  `;
}

/* ===========================
   ALL TASKS PAGE
=========================== */
function renderAllTasks() {
  let container = document.getElementById("allTasks");
  let emptyEl = document.getElementById("allTasksEmpty");
  if (!container) return;

  container.innerHTML = "";

  if (tasks.length === 0) {
    if (emptyEl) emptyEl.style.display = "block";
    return;
  }
  if (emptyEl) emptyEl.style.display = "none";

  tasks.forEach(task => {
    let row = document.createElement("div");
    row.className = "all-task-row";

    let dot = document.createElement("div");
    dot.className = "all-task-dot" + (task.completed ? " done" : task.failed ? " failed" : "");

    let name = document.createElement("div");
    name.className = "all-task-name";
    name.textContent = task.text;

    let time = document.createElement("div");
    time.className = "all-task-time";
    time.textContent = `${formatTime(task.start)} → ${formatTime(task.end)}`;

    row.appendChild(dot);
    row.appendChild(name);
    row.appendChild(time);
    container.appendChild(row);
  });
}

/* ===========================
   LIVE DATE BADGE
=========================== */
function updateDateBadge() {
  let el = document.getElementById("liveDateBadge");
  if (!el) return;
  let now = new Date();
  el.textContent = now.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

/* ===========================
   EXPORT AS PDF (jsPDF)
=========================== */
function exportTasks() {
  if (tasks.length === 0) {
    showPopup("No tasks to export. Add some tasks first!");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = 210;
  const pageH = 297;
  const margin = 20;
  const contentW = pageW - margin * 2;
  let y = 0;

  // ── Helper: new page guard ──
  function checkPage(neededSpace) {
    if (y + neededSpace > pageH - 20) {
      doc.addPage();
      y = 20;
    }
  }

  // ── Stats ──
  let total = tasks.length;
  let completed = tasks.filter(t => t.completed).length;
  let failed = tasks.filter(t => t.failed).length;
  let pending = tasks.filter(t => !t.completed && !t.failed).length;
  let score = total ? Math.round((completed / total) * 100) : 0;
  let now = new Date();
  let dateStr = now.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  let timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  // ═══════════════════════════════
  // HEADER BAND
  // ═══════════════════════════════
  doc.setFillColor(15, 17, 23);
  doc.rect(0, 0, pageW, 46, "F");

  // Brand name
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text("TaskFlow", margin, 18);

  // Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(160, 165, 185);
  doc.text("Personal Productivity Monitor", margin, 26);

  // Right side: date
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(160, 165, 185);
  doc.text("Generated on", pageW - margin, 16, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setTextColor(210, 215, 230);
  doc.setFontSize(9);
  doc.text(dateStr, pageW - margin, 23, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(140, 145, 165);
  doc.text(timeStr, pageW - margin, 30, { align: "right" });

  // Accent line under header
  doc.setFillColor(79, 110, 247);
  doc.rect(0, 43, pageW, 3, "F");

  y = 58;

  // ═══════════════════════════════
  // SECTION TITLE: Summary
  // ═══════════════════════════════
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(26, 29, 39);
  doc.text("PRODUCTIVITY SUMMARY", margin, y);

  // Thin underline
  doc.setDrawColor(229, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, y + 2, pageW - margin, y + 2);

  y += 12;

  // ── 4 stat boxes ──
  const boxW = (contentW - 9) / 4;
  const boxH = 22;
  const boxConfigs = [
    { label: "Total Tasks",  value: total,     r: 79,  g: 110, b: 247 },
    { label: "Completed",    value: completed,  r: 34,  g: 197, b: 94  },
    { label: "Missed",       value: failed,     r: 239, g: 68,  b: 68  },
    { label: "Productivity", value: score + "%",r: 249, g: 115, b: 22  },
  ];

  boxConfigs.forEach((box, idx) => {
    let bx = margin + idx * (boxW + 3);

    // Light fill
    doc.setFillColor(248, 249, 252);
    doc.roundedRect(bx, y, boxW, boxH, 3, 3, "F");

    // Top accent bar
    doc.setFillColor(box.r, box.g, box.b);
    doc.roundedRect(bx, y, boxW, 2.5, 1, 1, "F");

    // Value
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(26, 29, 39);
    doc.text(String(box.value), bx + boxW / 2, y + 13, { align: "center" });

    // Label
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(107, 114, 128);
    doc.text(box.label.toUpperCase(), bx + boxW / 2, y + 20, { align: "center" });
  });

  y += boxH + 14;

  // ── Productivity bar ──
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(26, 29, 39);
  doc.text("Overall Completion Rate", margin, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(79, 110, 247);
  doc.text(score + "%", pageW - margin, y, { align: "right" });

  y += 5;
  // Track
  doc.setFillColor(229, 232, 240);
  doc.roundedRect(margin, y, contentW, 5, 2.5, 2.5, "F");
  // Fill
  if (score > 0) {
    doc.setFillColor(79, 110, 247);
    doc.roundedRect(margin, y, contentW * score / 100, 5, 2.5, 2.5, "F");
  }

  y += 14;

  // ═══════════════════════════════
  // SECTION: Task Details
  // ═══════════════════════════════
  checkPage(20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(26, 29, 39);
  doc.text("TASK DETAILS", margin, y);
  doc.setDrawColor(229, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, y + 2, pageW - margin, y + 2);

  y += 10;

  // Table header
  doc.setFillColor(26, 29, 39);
  doc.rect(margin, y, contentW, 8, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);

  const col = {
    num:    margin + 3,
    task:   margin + 12,
    start:  margin + 95,
    end:    margin + 125,
    dur:    margin + 152,
    status: margin + 158,
  };

  doc.text("#", col.num, y + 5.5);
  doc.text("TASK NAME", col.task, y + 5.5);
  doc.text("START", col.start, y + 5.5);
  doc.text("END", col.end, y + 5.5);
  doc.text("STATUS", col.status, y + 5.5);

  y += 8;

  // Table rows
  tasks.forEach((task, i) => {
    checkPage(10);

    // Zebra stripe
    if (i % 2 === 0) {
      doc.setFillColor(248, 249, 252);
      doc.rect(margin, y, contentW, 9, "F");
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(margin, y, contentW, 9, "F");
    }

    // Status badge color
    let statusText, sr, sg, sb;
    if (task.completed) {
      statusText = "Completed"; sr = 34; sg = 197; sb = 94;
    } else if (task.failed) {
      statusText = "Missed"; sr = 239; sg = 68; sb = 68;
    } else {
      statusText = "Pending"; sr = 249; sg = 115; sb = 22;
    }

    // Row number
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(160, 165, 185);
    doc.text(String(i + 1).padStart(2, "0"), col.num, y + 6);

    // Task name (clip if long)
    let taskName = task.text.length > 38 ? task.text.substring(0, 36) + "…" : task.text;
    doc.setFont("helvetica", task.completed ? "normal" : "bold");
    doc.setTextColor(task.failed ? 160 : task.completed ? 100 : 26,
                     task.failed ? 165 : task.completed ? 110 : 29,
                     task.failed ? 185 : task.completed ? 128 : 39);
    doc.setFontSize(8.5);
    doc.text(taskName, col.task, y + 6);

    // Times
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(formatTime(task.start), col.start, y + 6);
    doc.text(formatTime(task.end), col.end, y + 6);

    // Status pill
    let pillW = 24;
    doc.setFillColor(sr, sg, sb, 0.12);
    // Lighten fill for badge background
    doc.setFillColor(
      Math.min(255, sr + 180),
      Math.min(255, sg + 180),
      Math.min(255, sb + 180)
    );
    doc.roundedRect(col.status - 1, y + 1.5, pillW + 2, 6, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(sr, sg, sb);
    doc.text(statusText, col.status + (pillW + 2) / 2 - 1, y + 6, { align: "center" });

    // Bottom border
    doc.setDrawColor(229, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, y + 9, pageW - margin, y + 9);

    y += 9;
  });

  y += 8;

  // ═══════════════════════════════
  // NOTES / INSIGHTS section
  // ═══════════════════════════════
  checkPage(40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(26, 29, 39);
  doc.text("INSIGHTS & NOTES", margin, y);
  doc.setDrawColor(229, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, y + 2, pageW - margin, y + 2);
  y += 10;

  // Generate smart insights
  let insights = [];

  if (score >= 80)        insights.push("🏆  Excellent performance! You completed " + score + "% of your tasks.");
  else if (score >= 50)   insights.push("📈  Good effort! You're at " + score + "% completion. Keep pushing.");
  else if (score > 0)     insights.push("💪  You completed " + score + "% of tasks. Focus on consistency tomorrow.");
  else                    insights.push("🚀  No tasks completed yet. Start small — even one task counts!");

  if (failed > 0)         insights.push("⚠️  " + failed + " task" + (failed > 1 ? "s were" : " was") + " missed. Review your scheduling to set more realistic time windows.");
  if (pending > 0)        insights.push("🕐  " + pending + " task" + (pending > 1 ? "s are" : " is") + " still in progress. Stay focused!");
  if (completed === total && total > 0) insights.push("✅  Perfect score — every task completed. Outstanding discipline!");

  insights.push("📋  This report was generated on " + dateStr + " at " + timeStr + ".");

  doc.setFillColor(248, 249, 252);
  doc.roundedRect(margin, y, contentW, insights.length * 10 + 8, 4, 4, "F");
  doc.setDrawColor(229, 232, 240);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentW, insights.length * 10 + 8, 4, 4, "S");

  y += 8;
  insights.forEach(insight => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 60, 80);
    doc.text(insight, margin + 5, y);
    y += 10;
  });

  y += 6;

  // ═══════════════════════════════
  // FOOTER on every page
  // ═══════════════════════════════
  let totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    // Footer bar
    doc.setFillColor(248, 249, 252);
    doc.rect(0, pageH - 14, pageW, 14, "F");
    doc.setDrawColor(229, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(0, pageH - 14, pageW, pageH - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(160, 165, 185);
    doc.text("TaskFlow — Personal Productivity Monitor · Built by Tarunkumar", margin, pageH - 6);
    doc.text("Page " + p + " of " + totalPages, pageW - margin, pageH - 6, { align: "right" });
  }

  // ── Save ──
  let fileName = "TaskFlow_Report_" + now.toISOString().slice(0, 10) + ".pdf";
  doc.save(fileName);
}

/* ===========================
   TIMER LOOP
=========================== */
setInterval(() => {
  checkFailures();
  checkReminders();
  renderTasks();
}, 5000);

/* ===========================
   INIT
=========================== */
updateDateBadge();
renderTasks();
renderAllTasks();
updateAnalytics();
