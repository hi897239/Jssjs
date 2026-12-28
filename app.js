const STORAGE_KEY = "relay-handoff-packets-v1";
const BACKUP_FORMAT = "relay-handoff-backup";
const BACKUP_VERSION = 1;
const MAX_BACKUP_SIZE = 2 * 1024 * 1024;

const state = {
  packets: loadPackets(),
  currentId: null,
  savedFormSnapshot: null,
};

const elements = {
  dashboard: document.querySelector("#dashboardView"),
  editor: document.querySelector("#editorView"),
  grid: document.querySelector("#packetGrid"),
  empty: document.querySelector("#emptyState"),
  emptyTitle: document.querySelector("#emptyTitle"),
  emptyMessage: document.querySelector("#emptyMessage"),
  emptyNewButton: document.querySelector("#emptyNewButton"),
  clearFiltersButton: document.querySelector("#clearFiltersButton"),
  count: document.querySelector("#packetCount"),
  search: document.querySelector("#searchInput"),
  filter: document.querySelector("#statusFilter"),
  form: document.querySelector("#handoffForm"),
  title: document.querySelector("#editorTitle"),
  delete: document.querySelector("#deleteButton"),
  saveState: document.querySelector("#saveState"),
  toast: document.querySelector("#toast"),
  shareDialog: document.querySelector("#shareDialog"),
  shareLink: document.querySelector("#shareLinkInput"),
};

const fieldIds = [
  "project",
  "summary",
  "done",
  "context",
  "blockers",
  "nextStep",
  "owner",
  "due",
  "confidence",
];

function loadPackets() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function savePackets() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.packets));
}

function isValidBackupPacket(packet) {
  return (
    packet !== null &&
    typeof packet === "object" &&
    !Array.isArray(packet) &&
    typeof packet.id === "string" &&
    packet.id.length > 0 &&
    fieldIds.every((id) => typeof packet[id] === "string") &&
    ["on-track", "needs-attention", "blocked"].includes(packet.status) &&
    typeof packet.updatedAt === "string" &&
    packet.project.trim().length > 0 &&
    packet.summary.trim().length > 0 &&
    packet.nextStep.trim().length > 0
  );
}

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function statusLabel(status) {
  return {
    "on-track": "On track",
    "needs-attention": "Needs attention",
    blocked: "Blocked",
  }[status] || "On track";
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatDate(value) {
  if (!value) return "No date";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "No date";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatRelative(value) {
  if (!value) return "Recently";
  const date = new Date(value);
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const ranges = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, secondsInUnit] of ranges) {
    if (Math.abs(seconds) >= secondsInUnit) {
      return formatter.format(Math.round(seconds / secondsInUnit), unit);
    }
  }
  return "just now";
}

function getFormData() {
  const packet = {};
  for (const id of fieldIds) {
    const input = document.querySelector(`#${id}Input`);
    packet[id] = input?.value.trim() || "";
  }

  packet.status =
    elements.form.querySelector('input[name="status"]:checked')?.value ||
    "on-track";
  return packet;
}

function getFormSnapshot() {
  return JSON.stringify(getFormData());
}

function hasUnsavedChanges() {
  return state.savedFormSnapshot !== getFormSnapshot();
}

function getFormPacket() {
  return {
    ...getFormData(),
    id: state.currentId || makeId(),
    updatedAt: new Date().toISOString(),
  };
}

function fillForm(packet) {
  for (const id of fieldIds) {
    const input = document.querySelector(`#${id}Input`);
    if (input) input.value = packet[id] || "";
  }

  const status = packet.status || "on-track";
  const radio = elements.form.querySelector(
    `input[name="status"][value="${status}"]`,
  );
  if (radio) radio.checked = true;

  elements.title.textContent = packet.project || "Untitled handoff";
  elements.delete.hidden = !packet.id;
  state.savedFormSnapshot = getFormSnapshot();
}

function showDashboard() {
  if (
    !elements.editor.hidden &&
    hasUnsavedChanges() &&
    !window.confirm("Discard your unsaved handoff changes?")
  ) {
    return;
  }

  state.currentId = null;
  elements.editor.hidden = true;
  elements.dashboard.hidden = false;
  renderPackets();
  history.replaceState(null, "", location.pathname);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showEditor(packet = null) {
  elements.dashboard.hidden = true;
  elements.editor.hidden = false;
  state.currentId = packet?.id || null;

  fillForm(
    packet || {
      project: "",
      summary: "",
      status: "on-track",
      confidence: "medium",
    },
  );

  elements.saveState.textContent = packet ? "Saved locally" : "Unsaved draft";
  elements.delete.hidden = !packet;
  window.scrollTo({ top: 0, behavior: "smooth" });
  setTimeout(() => document.querySelector("#projectInput").focus(), 50);
}

function renderPackets() {
  const query = elements.search.value.trim().toLowerCase();
  const filter = elements.filter.value;
  const packets = state.packets
    .filter((packet) => filter === "all" || packet.status === filter)
    .filter((packet) => {
      if (!query) return true;
      return [packet.project, packet.summary, packet.owner, packet.nextStep]
        .join(" ")
        .toLowerCase()
        .includes(query);
    })
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  elements.count.textContent = state.packets.length;
  elements.grid.innerHTML = packets
    .map(
      (packet) => `
        <article class="packet-card" data-id="${escapeHtml(packet.id)}" tabindex="0">
          <div class="card-top">
            <span class="status-pill ${escapeHtml(packet.status)}">${statusLabel(packet.status)}</span>
            <span class="card-date">${packet.due ? `Resume ${formatDate(packet.due)}` : formatRelative(packet.updatedAt)}</span>
          </div>
          <h2>${escapeHtml(packet.project || "Untitled handoff")}</h2>
          <p>${escapeHtml(packet.summary || packet.nextStep || "No summary yet.")}</p>
          <div class="card-bottom">
            <span class="card-owner">${escapeHtml(packet.owner || "Unassigned")}</span>
            <span class="card-arrow" aria-hidden="true">↗</span>
          </div>
        </article>
      `,
    )
    .join("");

  const isEmpty = packets.length === 0;
  elements.empty.hidden = !isEmpty;
  elements.grid.hidden = isEmpty;
  const hasSavedPackets = state.packets.length > 0;
  elements.emptyTitle.textContent = hasSavedPackets
    ? "No handoffs match"
    : "No handoffs yet";
  elements.emptyMessage.textContent = hasSavedPackets
    ? "Try a different search or status filter."
    : "Create one when you stop work so the next person starts informed.";
  elements.emptyNewButton.hidden = hasSavedPackets;
  elements.clearFiltersButton.hidden = !hasSavedPackets;
}

function openPacket(id) {
  const packet = state.packets.find((item) => item.id === id);
  if (packet) showEditor(packet);
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(
    () => elements.toast.classList.remove("visible"),
    2200,
  );
}

function encodePacket(packet) {
  const bytes = new TextEncoder().encode(JSON.stringify(packet));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function decodePacket(encoded) {
  const base64 = encoded.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (character) =>
    character.charCodeAt(0),
  );
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement("textarea");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }
  showToast("Copied to clipboard");
}

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!elements.form.reportValidity()) return;

  const packet = getFormPacket();
  const existingIndex = state.packets.findIndex((item) => item.id === packet.id);
  if (existingIndex >= 0) {
    state.packets[existingIndex] = packet;
  } else {
    state.packets.unshift(packet);
  }
  state.currentId = packet.id;
  savePackets();
  state.savedFormSnapshot = getFormSnapshot();
  elements.saveState.textContent = "Saved locally";
  elements.delete.hidden = false;
  showToast("Handoff saved");
  renderPackets();
});

elements.form.addEventListener("input", () => {
  elements.saveState.textContent = hasUnsavedChanges()
    ? "Unsaved changes"
    : state.currentId
      ? "Saved locally"
      : "Unsaved draft";
  const project = document.querySelector("#projectInput").value.trim();
  elements.title.textContent = project || "Untitled handoff";
});

window.addEventListener("beforeunload", (event) => {
  if (!elements.editor.hidden && hasUnsavedChanges()) {
    event.preventDefault();
    event.returnValue = "";
  }
});

elements.grid.addEventListener("click", (event) => {
  const card = event.target.closest(".packet-card");
  if (card) openPacket(card.dataset.id);
});

elements.grid.addEventListener("keydown", (event) => {
  const card = event.target.closest(".packet-card");
  if (card && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    openPacket(card.dataset.id);
  }
});

elements.search.addEventListener("input", renderPackets);
elements.filter.addEventListener("change", renderPackets);
elements.clearFiltersButton.addEventListener("click", () => {
  elements.search.value = "";
  elements.filter.value = "all";
  renderPackets();
  elements.search.focus();
});
document.querySelector("#newButton").addEventListener("click", () => showEditor());
document.querySelector("#emptyNewButton").addEventListener("click", () =>
  showEditor(),
);
document.querySelector("#brandButton").addEventListener("click", showDashboard);
document.querySelector("#backButton").addEventListener("click", showDashboard);

document.querySelector("#exportBackupButton").addEventListener("click", () => {
  if (state.packets.length === 0) {
    showToast("There are no handoffs to export");
    return;
  }

  const backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    packets: state.packets,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `relay-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.querySelector("#importBackupButton").addEventListener("click", () => {
  document.querySelector("#backupFileInput").click();
});

document.querySelector("#backupFileInput").addEventListener("change", async (event) => {
  const [file] = event.target.files || [];
  if (!file) return;

  try {
    if (file.size > MAX_BACKUP_SIZE) {
      throw new Error("Backup files must be smaller than 2 MB");
    }

    const backup = JSON.parse(await file.text());
    if (
      backup?.format !== BACKUP_FORMAT ||
      backup.version !== BACKUP_VERSION ||
      !Array.isArray(backup.packets) ||
      backup.packets.length === 0 ||
      !backup.packets.every(isValidBackupPacket)
    ) {
      throw new Error("This file is not a valid Relay backup");
    }

    const seenIds = new Set(state.packets.map((packet) => packet.id));
    const importedPackets = backup.packets
      .filter((packet) => {
        if (seenIds.has(packet.id)) return false;
        seenIds.add(packet.id);
        return true;
      })
      .map((packet) => ({
        id: packet.id,
        ...Object.fromEntries(fieldIds.map((id) => [id, packet[id]])),
        status: packet.status,
        updatedAt: packet.updatedAt,
      }));

    if (importedPackets.length === 0) {
      showToast("Those handoffs are already in Relay");
      return;
    }

    const mergedPackets = [...importedPackets, ...state.packets];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedPackets));
    state.packets = mergedPackets;
    renderPackets();

    const duplicateCount = backup.packets.length - importedPackets.length;
    showToast(
      duplicateCount
        ? `Imported ${importedPackets.length}; skipped ${duplicateCount} duplicate(s)`
        : `Imported ${importedPackets.length} handoff(s)`,
    );
  } catch (error) {
    showToast(
      error instanceof Error ? error.message : "Could not read backup file",
    );
  } finally {
    event.target.value = "";
  }
});

elements.delete.addEventListener("click", () => {
  if (!state.currentId) return;
  if (!window.confirm("Delete this handoff packet?")) return;
  state.packets = state.packets.filter((packet) => packet.id !== state.currentId);
  savePackets();
  state.savedFormSnapshot = getFormSnapshot();
  showToast("Handoff deleted");
  showDashboard();
});

document.querySelector("#shareButton").addEventListener("click", () => {
  let packet = getFormPacket();
  const existing = state.packets.find((item) => item.id === packet.id);
  if (!packet.project || !packet.summary || !packet.nextStep) {
    packet = existing || packet;
  }
  if (!packet.project || !packet.summary || !packet.nextStep) {
    showToast("Complete the required fields first");
    return;
  }
  packet.sharedAt = new Date().toISOString();
  const url = new URL(location.href);
  url.hash = `handoff=${encodePacket(packet)}`;
  elements.shareLink.value = url.toString();
  elements.shareDialog.showModal();
});

document.querySelector("#copyButton").addEventListener("click", () => {
  copyText(elements.shareLink.value);
});

document.querySelector("#printButton").addEventListener("click", () => {
  elements.shareDialog.close();
  window.print();
});

function importSharedPacket() {
  const match = location.hash.match(/^#handoff=(.+)$/);
  if (!match) return false;

  try {
    const packet = decodePacket(match[1]);
    packet.id = packet.id || makeId();
    state.currentId = null;
    fillForm(packet);
    elements.dashboard.hidden = true;
    elements.editor.hidden = false;
    elements.saveState.textContent = "Imported handoff";
    elements.delete.hidden = true;
    showToast("Shared handoff imported");
    return true;
  } catch {
    showToast("This handoff link is invalid");
    return false;
  }
}

if (!importSharedPacket()) {
  renderPackets();
}
