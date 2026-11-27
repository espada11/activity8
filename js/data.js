
// js/data.js
import { CONFIG } from "./config.js";

const API_URL = `${CONFIG.API_BASE_URL}/api/records`;

// Send requests to the backend
async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);

    const text = await response.text();

    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }

    if (!response.ok) {
        throw new Error(
            data?.message ||
            data?.error ||
            `Request failed: ${response.status}`
        );
    }

    return data;
}

// Prepare record details
function prepareRecord(recordData) {
    return {
        title: recordData.title.trim(),
        category: recordData.category.trim(),
        description: recordData.description.trim(),
        status: recordData.status
    };
}

// Record service
export const recordService = {

    // GET ALL RECORDS
    async list() {
        return await apiRequest(API_URL);
    },

    // GET ONE RECORD
    async get(id) {
        return await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`
        );
    },

    // CREATE RECORD
    async create(recordData) {
        return await apiRequest(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(prepareRecord(recordData))
        });
    },

    // UPDATE RECORD
    async update(id, recordData) {
        return await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(prepareRecord(recordData))
            }
        );
    },

    // DELETE RECORD
    async remove(id) {
        return await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );
    }
};
