
const STORAGE_KEY = "attendease-data-v1";
const TARGET = 75;

let data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  subjects: [
    { id: 1, name: "Data Structures", code: "CS301" },
    { id: 2, name: "Database Management", code: "CS302" },
    { id: 3, name: "Computer Networks", code: "CS303" },
    { id: 4, name: "Operating Systems", code: "CS304" }
  ],
  records: []
};

const $ = id => document.getElementById(id);

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getStats(subjectId) {
  const records = data.records.filter(r => r.subjectId === subjectId);
  const total = records.length;
  const present = records.filter(r => r.status === "Present").length;
  const absent = total - present;
  const percentage = total ? (present / total) * 100 : 0;

  // Maximum additional consecutive absences while staying at target.
  const canMiss = Math.max(0, Math.floor((present - TARGET / 100 * total) / (TARGET / 100) + 0.000001));

  // Additional consecutive presents needed to reach target.
  const needPresent = percentage >= TARGET
    ? 0
    : Math.ceil((TARGET * total / 100 - present) / (1 - TARGET / 100));

  return {
    total,
    present,
    absent,
    percentage,
    canMiss,
    needPresent
  };
}

function overallStats() {
  const total = data.records.length;
  const present = data.records.filter(r => r.status === "Present").length;
  return {
    total,
    present,
    absent: total - present,
    percentage: total ? present / total * 100 : 0
  };
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderDashboard() {
  const overall = overallStats();

  $("total-subjects").textContent = data.subjects.length;
  $("total-present").textContent = overall.present;
  $("total-absent").textContent = overall.absent;
  $("overall").textContent = overall.percentage.toFixed(1) + "%";

  const container = $("subject-overview");

  if (!data.subjects.length) {
    container.innerHTML = `<div class="empty">No subjects added yet. Add your first subject!</div>`;
  } else {
    container.innerHTML = data.subjects.map(subject => {
      const s = getStats(subject.id);
      const pct = s.percentage.toFixed(1);
      const low = s.percentage < TARGET ? "low" : "";

      let advice = s.total === 0
        ? "No classes recorded yet"
        : s.percentage >= TARGET
          ? `You can miss ${s.canMiss} more class(es)`
          : `Attend ${s.needPresent} consecutive class(es)`;

      return `
        <article class="subject-card">
          <div class="subject-top">
            <div>
              <h3>${escapeHTML(subject.name)}</h3>
              <small>${escapeHTML(subject.code || "No code")}</small>
            </div>
            <span class="percentage">${pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${low}" style="width:${Math.min(s.percentage, 100)}%"></div>
          </div>
          <div class="subject-meta">
            <span>${s.present}/${s.total} attended</span>
            <span>${advice}</span>
          </div>
        </article>
      `;
    }).join("");
  }

  renderSubjectSelect();
}

function renderSubjectSelect() {
  const select = $("attendance-subject");
  const previous = select.value;

  select.innerHTML = data.subjects.length
    ? data.subjects.map(s =>
        `<option value="${s.id}">${escapeHTML(s.name)}</option>`
      ).join("")
    : `<option value="">Add a subject first</option>`;

  if (data.subjects.some(s => String(s.id) === previous)) {
    select.value = previous;
  }

  $("attendance-form").querySelector("button").disabled =
    data.subjects.length === 0;
}

function renderSubjects() {
  const container = $("all-subjects");

  if (!data.subjects.length) {
    container.innerHTML = `<div class="empty">No subjects available.</div>`;
    return;
  }

  container.innerHTML = data.subjects.map(s => {
    const stats = getStats(s.id);

    return `
      <div class="subject-row">
        <div>
          <strong>${escapeHTML(s.name)}</strong>
          <br>
          <small>${escapeHTML(s.code || "No code")} ·
          ${stats.present}/${stats.total} classes attended ·
          ${stats.percentage.toFixed(1)}%</small>
        </div>
        <button class="delete-btn" data-delete="${s.id}">
          Delete
        </button>
      </div>
    `;
  }).join("");
}

function renderHistory() {
  const tbody = $("history-body");

  const records = [...data.records].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  if (!records.length) {
    tbody.innerHTML =
      `<tr><td colspan="4" class="empty">No attendance records yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = records.map(r => {
    const subject = data.subjects.find(s => s.id === r.subjectId);
    const subjectName = subject ? subject.name : "Deleted subject";

    return `
      <tr>
        <td>${escapeHTML(r.date)}</td>
        <td>${escapeHTML(subjectName)}</td>
        <td><span class="badge ${r.status}">${r.status}</span></td>
        <td>
          <button class="delete-btn" data-record="${r.id}">
            Remove
          </button>
        </td>
      </tr>
    `;
  }).join("");
}

function renderAll() {
  renderDashboard();
  renderSubjects();
  renderHistory();
}

function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("hidden", section.id !== page);
  });

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const titles = {
    dashboard: "Dashboard",
    subjects: "My Subjects",
    history: "Attendance History"
  };

  $("page-title").textContent = titles[page];
}

document.querySelectorAll(".nav").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

$("add-shortcut").addEventListener("click", () => {
  showPage("subjects");
  $("subject-name").focus();
});

$("subject-form").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("subject-name").value.trim();
  const code = $("subject-code").value.trim();

  if (!name) return;

  const duplicate = data.subjects.some(s =>
    s.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicate) {
    alert("This subject already exists!");
    return;
  }

  data.subjects.push({
    id: Date.now(),
    name,
    code
  });

  save();
  renderAll();
  event.target.reset();
});

$("all-subjects").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;

  const id = Number(button.dataset.delete);
  const subject = data.subjects.find(s => s.id === id);

  if (!subject) return;

  if (!confirm(`Delete ${subject.name} and its attendance records?`)) {
    return;
  }

  data.subjects = data.subjects.filter(s => s.id !== id);
  data.records = data.records.filter(r => r.subjectId !== id);

  save();
  renderAll();
});

$("attendance-form").addEventListener("submit", event => {
  event.preventDefault();

  const subjectId = Number($("attendance-subject").value);
  const date = $("attendance-date").value;
  const status = document.querySelector('input[name="status"]:checked')?.value;

  if (!subjectId || !date || !status) return;

  const subject = data.subjects.find(s => s.id === subjectId);

  if (!subject) return;

  const duplicate = data.records.some(r =>
    r.subjectId === subjectId && r.date === date
  );

  if (duplicate) {
    $("form-message").textContent =
      "Attendance already exists for this subject and date.";
    $("form-message").style.color = "#e35d6a";
    return;
  }

  data.records.push({
    id: Date.now(),
    subjectId,
    date,
    status
  });

  save();
  renderAll();

  $("form-message").textContent =
    "Attendance saved successfully!";
  $("form-message").style.color = "#16a779";
});

$("history-body").addEventListener("click", event => {
  const button = event.target.closest("[data-record]");
  if (!button) return;

  const id = Number(button.dataset.record);

  if (!confirm("Remove this attendance record?")) return;

  data.records = data.records.filter(r => r.id !== id);

  save();
  renderAll();
});

$("today").textContent = new Date().toLocaleDateString("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric"
});

const localDate = new Date();
const offset = localDate.getTimezoneOffset() * 60000;
$("attendance-date").value =
  new Date(localDate.getTime() - offset).toISOString().slice(0, 10);

renderAll();
