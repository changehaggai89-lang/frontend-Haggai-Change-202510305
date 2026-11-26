import { recordService, validateRecord } from "./data.js";

const els = {
  form: document.getElementById("record-form"),
  id: document.getElementById("record-id"),
  title: document.getElementById("title"),
  category: document.getElementById("category"),
  description: document.getElementById("description"),
  status: document.getElementById("status"),
  save: document.getElementById("save-button"),
  cancel: document.getElementById("cancel-button"),
  formHeading: document.getElementById("form-heading"),
  message: document.getElementById("message"),
  search: document.getElementById("search"),
  filter: document.getElementById("status-filter"),
  count: document.getElementById("count"),
  list: document.getElementById("record-list"),
  details: document.getElementById("details"),
  detailsBody: document.getElementById("details-body"),
  closeDetails: document.getElementById("close-details"),
  statTotal: document.getElementById("stat-total"),
  statPending: document.getElementById("stat-pending"),
  statProgress: document.getElementById("stat-progress"),
  statCompleted: document.getElementById("stat-completed")
};

let records = [];
let editingId = null;

function showMessage(text, type = "success") {
  els.message.textContent = text;
  els.message.className = `message ${type}`;
  els.message.hidden = false;
}

function hideMessage() {
  els.message.textContent = "";
  els.message.hidden = true;
}

function resetForm() {
  els.form.reset();
  els.id.value = "";
  editingId = null;
  els.formHeading.textContent = "Add a request";
  els.save.textContent = "Add record";
  els.cancel.hidden = true;
}

function readForm() {
  return {
    title: els.title.value,
    category: els.category.value,
    description: els.description.value,
    status: els.status.value
  };
}

function visibleRecords() {
  const term = els.search.value.trim().toLowerCase();
  const status = els.filter.value;
  return records.filter(record =>
    record.title.toLowerCase().includes(term) &&
    (!status || record.status === status)
  );
}

function statusClass(status) {
  return "badge-" + status.toLowerCase().replace(/\s+/g, "-");
}

function updateStats() {
  const count = status => records.filter(record => record.status === status).length;
  els.statTotal.textContent = records.length;
  els.statPending.textContent = count("Pending");
  els.statProgress.textContent = count("In progress");
  els.statCompleted.textContent = count("Completed");
}

function appendEmpty(text) {
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = text;
  els.list.append(li);
}

function buildItem(record) {
  const li = document.createElement("li");
  li.className = "record";

  const info = document.createElement("div");
  info.className = "record-info";

  const title = document.createElement("strong");
  title.textContent = record.title;

  const badge = document.createElement("span");
  badge.className = `badge ${statusClass(record.status)}`;
  badge.textContent = record.status;

  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = `#${record.id} · ${record.category}`;

  info.append(title, badge, meta);

  const actions = document.createElement("div");
  actions.className = "record-actions";
  for (const [action, label] of [["view", "View"], ["edit", "Edit"], ["delete", "Delete"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn small" + (action === "delete" ? " danger" : "");
    button.dataset.action = action;
    button.dataset.id = record.id;
    button.textContent = label;
    button.setAttribute("aria-label", `${label} ${record.title}`);
    actions.append(button);
  }

  li.append(info, actions);
  return li;
}

function render() {
  const shown = visibleRecords();
  els.list.replaceChildren();
  els.count.textContent = `Showing ${shown.length} of ${records.length} records.`;
  updateStats();

  if (records.length === 0) {
    appendEmpty("No records yet. Add a request above.");
    return;
  }
  if (shown.length === 0) {
    appendEmpty("No records match your search or filter.");
    return;
  }
  for (const record of shown) {
    els.list.append(buildItem(record));
  }
}

async function refresh() {
  try {
    records = await recordService.list();
    render();
  } catch (error) {
    showMessage(`Could not load records: ${error.message}`, "error");
  }
}

async function showDetails(id) {
  try {
    const record = await recordService.get(id);
    els.detailsBody.replaceChildren();
    const rows = [
      ["ID", record.id],
      ["Title", record.title],
      ["Category", record.category],
      ["Status", record.status],
      ["Description", record.description]
    ];
    for (const [label, value] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = String(value);
      els.detailsBody.append(dt, dd);
    }
    els.details.hidden = false;
    els.closeDetails.focus();
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function startEdit(id) {
  try {
    const record = await recordService.get(id);
    editingId = record.id;
    els.id.value = record.id;
    els.title.value = record.title;
    els.category.value = record.category;
    els.description.value = record.description;
    els.status.value = record.status;
    els.formHeading.textContent = `Edit request #${record.id}`;
    els.save.textContent = "Save changes";
    els.cancel.hidden = false;
    hideMessage();
    document.getElementById("manage").scrollIntoView({ behavior: "smooth", block: "start" });
    els.title.focus();
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function removeRecord(id, button) {
  const record = records.find(item => item.id === id);
  const name = record ? record.title : `record ${id}`;
  if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) {
    showMessage("Deletion cancelled. The record was kept.");
    return;
  }
  button.disabled = true;
  try {
    await recordService.remove(id);
    if (editingId === id) resetForm();
    els.details.hidden = true;
    showMessage("Record deleted.");
    await refresh();
  } catch (error) {
    showMessage(error.message, "error");
    button.disabled = false;
  }
}

els.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { value, error } = validateRecord(readForm());
  if (error) {
    showMessage(error, "error");
    return;
  }

  els.save.disabled = true;
  els.save.textContent = "Saving...";
  try {
    if (editingId === null) {
      await recordService.create(value);
      resetForm();
      showMessage("Record added.");
    } else {
      await recordService.update(editingId, value);
      resetForm();
      showMessage("Record updated.");
    }
    await refresh();
  } catch (problem) {
    showMessage(problem.message || "Something went wrong. Your input has been kept; try again.", "error");
  } finally {
    els.save.disabled = false;
    els.save.textContent = editingId === null ? "Add record" : "Save changes";
  }
});

els.cancel.addEventListener("click", () => {
  resetForm();
  showMessage("Edit cancelled. The record was not changed.");
});

els.list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  if (button.dataset.action === "view") showDetails(id);
  if (button.dataset.action === "edit") startEdit(id);
  if (button.dataset.action === "delete") removeRecord(id, button);
});

els.closeDetails.addEventListener("click", () => {
  els.details.hidden = true;
});

els.search.addEventListener("input", render);
els.filter.addEventListener("change", render);

resetForm();
refresh();
