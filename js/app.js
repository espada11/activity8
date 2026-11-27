import { recordService } from "./data.js";

document.addEventListener("DOMContentLoaded", () => {
    const recordsTableBody = document.getElementById("recordsTableBody") || document.getElementById("table-body");
    const recordForm = document.getElementById("recordForm") || document.getElementById("maintenance-form");
    const searchInput = document.getElementById("searchInput");
    const statusFilter = document.getElementById("statusFilter");

    let records = [];

    // Load and display all records from PostgreSQL via backend
    async function loadRecords() {
        try {
            records = await recordService.list();
            renderRecords(records);
        } catch (err) {
            console.error("Failed to load records:", err);
            showError("Could not connect to the backend server. Please try again later.");
        }
    }

    // Render records into the UI table/list container
    function renderRecords(data) {
        if (!recordsTableBody) return;
        recordsTableBody.innerHTML = "";

        if (!data || data.length === 0) {
            recordsTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center;">No maintenance records found.</td></tr>`;
            return;
        }

        data.forEach((record) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${escapeHtml(record.title)}</td>
                <td>${escapeHtml(record.category)}</td>
                <td>${escapeHtml(record.description || "")}</td>
                <td><span class="badge status-${(record.status || "Pending").toLowerCase()}">${escapeHtml(record.status || "Pending")}</span></td>
                <td>
                    <button class="btn-edit" data-id="${record.id}">Edit</button>
                    <button class="btn-delete" data-id="${record.id}">Delete</button>
                </td>
            `;
            recordsTableBody.appendChild(tr);
        });
    }

    // Handle form submission for creating or updating records
    if (recordForm) {
        recordForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const recordId = recordForm.dataset.editingId; // Clean primary key ID
            
            // Flexible selectors to catch input values regardless of exact element IDs
            const titleVal = document.getElementById("titleInput")?.value || document.getElementById("title")?.value || document.querySelector("[name='title']")?.value || "";
            const categoryVal = document.getElementById("categoryInput")?.value || document.getElementById("category")?.value || document.querySelector("[name='category']")?.value || "";
            const descVal = document.getElementById("descriptionInput")?.value || document.getElementById("description")?.value || document.querySelector("[name='description']")?.value || "";
            const statusVal = document.getElementById("statusInput")?.value || document.getElementById("status")?.value || document.querySelector("[name='status']")?.value || "Pending";

            const recordData = {
                title: titleVal.trim(),
                category: categoryVal.trim(),
                description: descVal.trim(),
                status: statusVal
            };

            try {
                if (recordId) {
                    await recordService.update(recordId, recordData);
                    delete recordForm.dataset.editingId;
                } else {
                    await recordService.create(recordData);
                }

                recordForm.reset();
                await loadRecords(); // Instantly refreshes the table to show the new record
            } catch (err) {
                console.error("Operation failed:", err);
                alert("Error: " + err.message);
            }
        });
    }

    // Handle clicks for Edit and Delete buttons on table rows
    if (recordsTableBody) {
        recordsTableBody.addEventListener("click", async (e) => {
            const target = e.target;
            const id = target.dataset.id;

            if (!id) return;

            if (target.classList.contains("btn-delete")) {
                if (confirm("Are you sure you want to delete this record?")) {
                    try {
                        await recordService.remove(id);
                        await loadRecords();
                    } catch (err) {
                        console.error("Delete failed:", err);
                        alert("Failed to delete record.");
                    }
                }
            } else if (target.classList.contains("btn-edit")) {
                const recordToEdit = records.find(r => String(r.id) === String(id));
                if (recordToEdit) {
                    const titleField = document.getElementById("titleInput") || document.getElementById("title") || document.querySelector("[name='title']");
                    const categoryField = document.getElementById("categoryInput") || document.getElementById("category") || document.querySelector("[name='category']");
                    const descField = document.getElementById("descriptionInput") || document.getElementById("description") || document.querySelector("[name='description']");
                    const statusField = document.getElementById("statusInput") || document.getElementById("status") || document.querySelector("[name='status']");

                    if (titleField) titleField.value = recordToEdit.title;
                    if (categoryField) categoryField.value = recordToEdit.category;
                    if (descField) descField.value = recordToEdit.description || "";
                    if (statusField) statusField.value = recordToEdit.status || "Pending";

                    recordForm.dataset.editingId = recordToEdit.id;
                    recordForm.scrollIntoView({ behavior: "smooth" });
                }
            }
        });
    }

    // Search and filter handling
    function filterRecords() {
        const query = searchInput ? searchInput.value.toLowerCase() : "";
        const selectedStatus = statusFilter ? statusFilter.value : "All";

        const filtered = records.filter(record => {
            const matchesSearch = 
                (record.title && record.title.toLowerCase().includes(query)) ||
                (record.category && record.category.toLowerCase().includes(query)) ||
                (record.description && record.description.toLowerCase().includes(query));
            
            const matchesStatus = selectedStatus === "All" || record.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        renderRecords(filtered);
    }

    if (searchInput) searchInput.addEventListener("input", filterRecords);
    if (statusFilter) statusFilter.addEventListener("change", filterRecords);

    function escapeHtml(str) {
        return String(str || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function showError(msg) {
        if (recordsTableBody) {
            recordsTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: red;">${msg}</td></tr>`;
        }
    }

    // Initial fetch on page load
    loadRecords();
});