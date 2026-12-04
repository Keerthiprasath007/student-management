"use strict";

const students = [
  { id: "STU-2401", name: "Olivia Bennett", course: "Grade 10 · Science", amount: 4800, paid: 4800, dueDate: "2027-01-15", colors: ["#e8f2eb", "#458265"] },
  { id: "STU-2402", name: "Ethan Parker", course: "Grade 9 · Commerce", amount: 4200, paid: 2800, dueDate: "2027-01-20", colors: ["#e9edf8", "#6176a9"] },
  { id: "STU-2403", name: "Sophia Chen", course: "Grade 12 · Science", amount: 5200, paid: 5200, dueDate: "2027-02-01", colors: ["#f5eafa", "#9a62a8"] },
  { id: "STU-2404", name: "Noah Williams", course: "Grade 11 · Arts", amount: 3900, paid: 1500, dueDate: "2026-10-10", colors: ["#e8f3f4", "#438594"] },
  { id: "STU-2405", name: "Ava Rodriguez", course: "Grade 10 · Commerce", amount: 4600, paid: 4600, dueDate: "2027-01-15", colors: ["#f9eee7", "#bd7951"] },
  { id: "STU-2406", name: "Liam Thompson", course: "Grade 8 · Science", amount: 3600, paid: 1800, dueDate: "2027-01-20", colors: ["#f4ecdf", "#a37b45"] },
  { id: "STU-2407", name: "Isabella Patel", course: "Grade 12 · Commerce", amount: 5100, paid: 5100, dueDate: "2027-02-01", colors: ["#f8e9ed", "#b56178"] },
  { id: "STU-2408", name: "Mason Lee", course: "Grade 9 · Arts", amount: 4100, paid: 0, dueDate: "2026-10-10", colors: ["#ebedf7", "#6f7ca5"] },
  { id: "STU-2409", name: "Mia Johnson", course: "Grade 11 · Science", amount: 4950, paid: 4950, dueDate: "2027-02-01", colors: ["#e9f1e7", "#6d9363"] },
  { id: "STU-2410", name: "Lucas Martin", course: "Grade 10 · Arts", amount: 4400, paid: 2200, dueDate: "2027-01-20", colors: ["#f5ecdf", "#a8814b"] }
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});
const tableBody = document.querySelector("#student-table-body");
const searchInput = document.querySelector("#student-search");
const emptyState = document.querySelector("#empty-state");
const paymentDialog = document.querySelector("#payment-dialog");
const paymentForm = document.querySelector("#payment-form");
const paymentAmount = document.querySelector("#payment-amount");
const paymentError = document.querySelector("#payment-error");
let activeFilter = "all";
let selectedStudentId = null;
let toastTimeout;

function getStatus(student) {
  if (student.paid >= student.amount) return "paid";
  if (new Date(`${student.dueDate}T23:59:59`) < new Date()) return "overdue";
  return "partial";
}

function getBalance(student) {
  return Math.max(0, student.amount - student.paid);
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
    .format(new Date(`${dateString}T12:00:00`));
}

function updateSummary() {
  const totalFees = students.reduce((sum, student) => sum + student.amount, 0);
  const totalPaid = students.reduce((sum, student) => sum + student.paid, 0);
  const outstanding = students.reduce((sum, student) => sum + getBalance(student), 0);
  const paidInFull = students.filter((student) => getStatus(student) === "paid").length;
  const overdue = students.filter((student) => getBalance(student) > 0 && new Date(`${student.dueDate}T23:59:59`) < new Date()).length;
  const percent = totalFees ? Math.round((totalPaid / totalFees) * 100) : 0;

  document.querySelector("#collected-total").textContent = currency.format(totalPaid);
  document.querySelector("#outstanding-total").textContent = currency.format(outstanding);
  document.querySelector("#student-count").textContent = String(students.length);
  document.querySelector("#overdue-count").textContent = String(overdue);
  document.querySelector("#paid-count").textContent = `${paidInFull} paid in full`;
  document.querySelector("#paid-progress").style.width = `${students.length ? (paidInFull / students.length) * 100 : 0}%`;
  document.querySelector("#progress-percent").textContent = `${students.length ? Math.round((paidInFull / students.length) * 100) : 0}%`;
  document.querySelector("#collection-percent").textContent = `${percent}%`;
  document.querySelector("#collection-amount").textContent = `${currency.format(totalPaid)} of ${currency.format(totalFees)}`;
  document.querySelector("#collection-bar").style.width = `${percent}%`;
  document.querySelector("#all-tab-count").textContent = String(students.length);
}

function visibleStudents() {
  const query = searchInput.value.trim().toLowerCase();
  return students.filter((student) => {
    const matchesStatus = activeFilter === "all" || getStatus(student) === activeFilter;
    const searchable = `${student.name} ${student.id} ${student.course}`.toLowerCase();
    return matchesStatus && searchable.includes(query);
  });
}

function renderStudents() {
  const filtered = visibleStudents();
  tableBody.replaceChildren();

  filtered.forEach((student) => {
    const status = getStatus(student);
    const balance = getBalance(student);
    const row = document.createElement("tr");
    const checkboxCell = document.createElement("td");
    const checkbox = document.createElement("input");
    checkbox.className = "row-checkbox";
    checkbox.type = "checkbox";
    checkbox.setAttribute("aria-label", `Select ${student.name}`);
    checkboxCell.append(checkbox);

    const nameCell = document.createElement("td");
    const studentCell = document.createElement("div");
    studentCell.className = "student-cell";
    const avatar = document.createElement("span");
    avatar.className = "student-avatar";
    avatar.style.backgroundColor = student.colors[0];
    avatar.style.color = student.colors[1];
    avatar.textContent = student.name.split(" ").map((part) => part[0]).join("");
    const identity = document.createElement("span");
    const name = document.createElement("span");
    name.className = "student-name";
    name.textContent = student.name;
    const detail = document.createElement("span");
    detail.className = "student-detail";
    detail.textContent = `${student.id} · ${student.course}`;
    identity.append(name, detail);
    studentCell.append(avatar, identity);
    nameCell.append(studentCell);

    const amountCell = makeCell(currency.format(student.amount), "amount-cell");
    const paidCell = makeCell(currency.format(student.paid), "paid-cell");
    const balanceCell = makeCell(currency.format(balance), `balance-cell${balance ? " has-balance" : ""}`);
    const dateCell = makeCell(formatDate(student.dueDate), `date-cell${status === "overdue" ? " late" : ""}`);
    const statusCell = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `status-badge status-${status}`;
    badge.textContent = status[0].toUpperCase() + status.slice(1);
    statusCell.append(badge);
    const actionCell = document.createElement("td");
    const action = document.createElement("button");
    action.className = "row-action";
    action.type = "button";
    action.setAttribute("aria-label", balance ? `Record payment for ${student.name}` : `Payment options for ${student.name}`);
    action.textContent = "···";
    action.addEventListener("click", () => openPaymentDialog(student));
    actionCell.append(action);

    row.append(checkboxCell, nameCell, amountCell, paidCell, balanceCell, dateCell, statusCell, actionCell);
    tableBody.append(row);
  });

  emptyState.hidden = filtered.length !== 0;
  document.querySelector(".table-wrap table").hidden = filtered.length === 0;
  document.querySelector("#table-count").textContent = String(filtered.length);
  document.querySelector("#table-summary").textContent = `Showing ${filtered.length} of ${students.length} students`;
}

function makeCell(text, className) {
  const cell = document.createElement("td");
  cell.className = className;
  cell.textContent = text;
  return cell;
}

function openPaymentDialog(student) {
  if (getBalance(student) <= 0) {
    showToast(`${student.name} has paid their fees in full.`);
    return;
  }
  selectedStudentId = student.id;
  document.querySelector("#dialog-student").textContent = `${student.name} · ${student.id}`;
  document.querySelector("#dialog-balance").textContent = currency.format(getBalance(student));
  paymentAmount.max = String(getBalance(student));
  paymentAmount.value = "";
  paymentError.textContent = "";
  paymentDialog.showModal();
  paymentAmount.focus();
}

function closePaymentDialog() {
  paymentDialog.close();
  selectedStudentId = null;
  paymentError.textContent = "";
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2800);
}

function exportCsv() {
  const headers = ["Student", "Student ID", "Class", "Fee amount", "Amount paid", "Balance", "Due date", "Status"];
  const rows = visibleStudents().map((student) => [
    student.name,
    student.id,
    student.course,
    student.amount.toFixed(2),
    student.paid.toFixed(2),
    getBalance(student).toFixed(2),
    student.dueDate,
    getStatus(student)
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "student-fees-report.csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Your fee report has been exported.");
}

document.querySelectorAll(".filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    activeFilter = tab.dataset.filter;
    document.querySelectorAll(".filter-tab").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-selected", String(selected));
    });
    renderStudents();
  });
});

searchInput.addEventListener("input", renderStudents);
document.querySelector("#clear-filters").addEventListener("click", () => {
  searchInput.value = "";
  activeFilter = "all";
  const allTab = document.querySelector('[data-filter="all"]');
  document.querySelectorAll(".filter-tab").forEach((tab) => {
    const selected = tab === allTab;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  renderStudents();
});
document.querySelector("#export-button").addEventListener("click", exportCsv);
document.querySelector("#table-export-button").addEventListener("click", exportCsv);
document.querySelector("#reminder-button").addEventListener("click", () => {
  const count = students.filter((student) => getBalance(student) > 0).length;
  showToast(count ? `Reminder list ready for ${count} students with balances.` : "All student fees are up to date.");
});
document.querySelector("#close-dialog").addEventListener("click", closePaymentDialog);
document.querySelector("#cancel-payment").addEventListener("click", closePaymentDialog);
paymentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const student = students.find((item) => item.id === selectedStudentId);
  const amount = Number(paymentAmount.value);
  if (!student) {
    paymentError.textContent = "Select a student before recording a payment.";
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    paymentError.textContent = "Enter a payment amount greater than zero.";
    return;
  }
  if (amount > getBalance(student)) {
    paymentError.textContent = `Payment cannot exceed the remaining balance of ${currency.format(getBalance(student))}.`;
    return;
  }
  student.paid = Math.round((student.paid + amount) * 100) / 100;
  closePaymentDialog();
  updateSummary();
  renderStudents();
  showToast(`Payment of ${currency.format(amount)} recorded for ${student.name}.`);
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
  }
});

updateSummary();
renderStudents();
