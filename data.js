import { API_BASE_URL } from "./config.js";

export const STATUSES = ["Pending", "In progress", "Completed"];

// Checks the four editable fields. Returns { value } or { error }.
export function validateRecord(input) {
  const value = {
    title: String(input.title ?? "").trim(),
    category: String(input.category ?? "").trim(),
    description: String(input.description ?? "").trim(),
    status: String(input.status ?? "").trim()
  };
  if (value.title.length < 3 || value.title.length > 80) {
    return { error: "Title must have 3 to 80 characters." };
  }
  if (value.category.length < 2 || value.category.length > 40) {
    return { error: "Category must have 2 to 40 characters." };
  }
  if (value.description.length < 5 || value.description.length > 300) {
    return { error: "Description must have 5 to 300 characters." };
  }
  if (!STATUSES.includes(value.status)) {
    return { error: "Choose a valid status: Pending, In progress or Completed." };
  }
  return { value };
}

async function handleResponse(res) {
  if (!res.ok) throw new Error("Backend error: " + res.status);
  return res.json();
}

export const recordService = {
  async list() {
    const res = await fetch(`${API_BASE_URL}/records`);
    return handleResponse(res);
  },
  async get(id) {
    const res = await fetch(`${API_BASE_URL}/records/${id}`);
    return handleResponse(res);
  },
  async create(record) {
    const { value, error } = validateRecord(record);
    if (error) throw new Error(error);
    const res = await fetch(`${API_BASE_URL}/records`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
    return handleResponse(res);
  },
  async update(id, record) {
    const { value, error } = validateRecord(record);
    if (error) throw new Error(error);
    const res = await fetch(`${API_BASE_URL}/records/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(value),
    });
    return handleResponse(res);
  },
  async remove(id) {
    const res = await fetch(`${API_BASE_URL}/records/${id}`, { method: "DELETE" });
    return handleResponse(res);
  },
};