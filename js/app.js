
import { recordService } from "./data.js";

// Wait until the HTML page is ready
document.addEventListener("DOMContentLoaded", () => {

    // HTML elements
    const recordsTableBody =
        document.getElementById("record-list") ||
        document.getElementById("recordsTableBody") ||
        document.getElementById("table-body") ||
        document.querySelector("tbody");

    const recordForm =
        document.getElementById("record-form") ||
        document.getElementById("recordForm") ||
        document.getElementById("maintenance-form") ||
        document.querySelector("form");

    const searchInput =
        document.getElementById("search-input") ||
        document.getElementById("searchInput");

    const statusFilter =
        document.getElementById("status-filter") ||
        document.getElementById("statusFilter");

    const titleInput =
        document.getElementById("title-input") ||
        document.getElementById("titleInput") ||
        document.getElementById("title") ||
        recordForm?.querySelector('[name="title"]');

    const categoryInput =
        document.getElementById("category-input") ||
        document.getElementById("categoryInput") ||
        document.getElementById("category") ||
        recordForm?.querySelector('[name="category"]');

    const descriptionInput =
        document.getElementById("description-input") ||
        document.getElementById("descriptionInput") ||
        document.getElementById("description") ||
        recordForm?.querySelector('[name="description"]');

    const statusInput =
        document.getElementById("status-input") ||
        document.getElementById("statusInput") ||
        document.getElementById("status") ||
        recordForm?.querySelector('[name="status"]');

    const statusMessage = document.getElementById("status-message");
    const recordCount = document.getElementById("record-count");
    const saveButton = document.getElementById("save-btn");
    const cancelButton = document.getElementById("cancel-edit-btn");
    const formTitle = document.getElementById("form-title");

    let records = [];
    let editingId = null;

    // Display messages
    function showMessage(message, type = "info") {
        if (statusMessage) {
            statusMessage.textContent = message;
            statusMessage.className = `status-banner status-${type}`;
        } else {
            alert(message);
        }
    }

    // Load records from backend
    async function loadRecords() {
        try {
            const result = await recordService.list();

            // Support either a direct array or a wrapped API response
            records = Array.isArray(result)
                ? result
                : result?.records || result?.data || [];

            renderRecords();

        } catch (error) {
            console.error("Loading records failed:", error);

            records = [];
            renderRecords();

            showMessage(
                "Could not connect to the backend. Check your API URL and server.",
                "error"
            );
        }
    }

    // Display records in the table
    function renderRecords() {
        if (!recordsTableBody) {
            console.error("Records table body was not found.");
            return;
        }

        recordsTableBody.replaceChildren();

        const searchTerm = searchInput?.value.trim().toLowerCase() || "";
        const selectedStatus = statusFilter?.value || "all";

        const filteredRecords = records.filter(record => {

            const searchableText = [
                record.id,
                record.title,
                record.category,
                record.description,
                record.status
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesStatus =
                selectedStatus.toLowerCase() === "all" ||
                String(record.status).toLowerCase() === selectedStatus.toLowerCase();

            return matchesSearch && matchesStatus;
        });

        if (recordCount) {
            recordCount.textContent =
                `Showing ${filteredRecords.length} of ${records.length} records`;
        }

        if (filteredRecords.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 6;
            cell.textContent = records.length === 0
                ? "No maintenance records found."
                : "No records match your search.";

            cell.className = "empty-state";

            row.appendChild(cell);
            recordsTableBody.appendChild(row);
            return;
        }

        filteredRecords.forEach(record => {

            const row = document.createElement("tr");

            // ID column
            const idCell = document.createElement("td");
            idCell.textContent = record.id;

            // Title column
            const titleCell = document.createElement("td");
            titleCell.textContent = record.title || "";

            // Category column
            const categoryCell = document.createElement("td");
            categoryCell.textContent = record.category || "";

            // Description column
            const descriptionCell = document.createElement("td");
            descriptionCell.textContent = record.description || "";

            // Status column
            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");

            const currentStatus = record.status || "Pending";

            statusBadge.textContent = currentStatus;
            statusBadge.className =
                "badge status-" +
                currentStatus.toLowerCase().replace(/\s+/g, "-");

            statusCell.appendChild(statusBadge);

            // Actions column
            const actionsCell = document.createElement("td");
            actionsCell.className = "action-buttons";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Edit";
            editButton.className = "btn-edit";
            editButton.dataset.id = record.id;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "btn-delete";
            deleteButton.dataset.id = record.id;

            actionsCell.append(editButton, deleteButton);

            // Add all six columns
            row.append(
                idCell,
                titleCell,
                categoryCell,
                descriptionCell,
                statusCell,
                actionsCell
            );

            recordsTableBody.appendChild(row);
        });
    }

    // Add or update a maintenance record
    if (recordForm) {
        recordForm.addEventListener("submit", async event => {

            event.preventDefault();

            if (!titleInput || !categoryInput || !descriptionInput || !statusInput) {
                showMessage("One or more form fields could not be found.", "error");
                return;
            }

            const recordData = {
                title: titleInput.value.trim(),
                category: categoryInput.value.trim(),
                description: descriptionInput.value.trim(),
                status: statusInput.value.trim()
            };

            // Basic validation
            if (recordData.title.length < 3 || recordData.title.length > 80) {
                showMessage("Title must contain 3 to 80 characters.", "error");
                return;
            }

            if (recordData.category.length < 2 || recordData.category.length > 40) {
                showMessage("Category must contain 2 to 40 characters.", "error");
                return;
            }

            if (recordData.description.length < 5 || recordData.description.length > 300) {
                showMessage("Description must contain 5 to 300 characters.", "error");
                return;
            }

            try {
                if (saveButton) saveButton.disabled = true;

                if (editingId !== null) {

                    await recordService.update(editingId, recordData);

                    showMessage("Record updated successfully!", "success");

                } else {

                    await recordService.create(recordData);

                    showMessage("Record added successfully!", "success");
                }

                resetForm();
                await loadRecords();

            } catch (error) {
                console.error("Saving record failed:", error);
                showMessage("Could not save record: " + error.message, "error");

            } finally {
                if (saveButton) saveButton.disabled = false;
            }
        });
    }

    // Handle Edit and Delete buttons
    if (recordsTableBody) {

        recordsTableBody.addEventListener("click", async event => {

            const target = event.target.closest("button");

            if (!target) return;

            const id = target.dataset.id;

            if (!id) return;

            // EDIT RECORD
            if (target.classList.contains("btn-edit")) {

                const record = records.find(
                    item => String(item.id) === String(id)
                );

                if (!record) {
                    showMessage("Record could not be found.", "error");
                    return;
                }

                editingId = record.id;

                titleInput.value = record.title || "";
                categoryInput.value = record.category || "";
                descriptionInput.value = record.description || "";
                statusInput.value = record.status || "Pending";

                if (formTitle) {
                    formTitle.textContent = `Edit Record #${record.id}`;
                }

                if (saveButton) {
                    saveButton.textContent = "Save Changes";
                }

                if (cancelButton) {
                    cancelButton.hidden = false;
                }

                recordForm.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

            // DELETE RECORD
            else if (target.classList.contains("btn-delete")) {

                const confirmed = confirm(
                    "Are you sure you want to delete this maintenance record?"
                );

                if (!confirmed) return;

                try {
                    await recordService.remove(id);

                    showMessage("Record deleted successfully!", "success");

                    await loadRecords();

                    if (String(editingId) === String(id)) {
                        resetForm();
                    }

                } catch (error) {
                    console.error("Deleting record failed:", error);

                    showMessage(
                        "Could not delete record: " + error.message,
                        "error"
                    );
                }
            }
        });
    }

    // Reset form after saving or cancelling
    function resetForm() {

        if (recordForm) {
            recordForm.reset();
            delete recordForm.dataset.editingId;
        }

        editingId = null;

        if (formTitle) {
            formTitle.textContent = "Add Maintenance Request";
        }

        if (saveButton) {
            saveButton.textContent = "Save Request";
        }

        if (cancelButton) {
            cancelButton.hidden = true;
        }
    }

    // Cancel editing
    if (cancelButton) {
        cancelButton.addEventListener("click", resetForm);
    }

    // Search records
    if (searchInput) {
        searchInput.addEventListener("input", renderRecords);
    }

    // Filter records by status
    if (statusFilter) {
        statusFilter.addEventListener("change", renderRecords);
    }

    // Start application
    loadRecords();

});
