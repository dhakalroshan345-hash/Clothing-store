import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

export function getErrorMessage(error) {
  const apiError = error.response?.data?.error;
  const fieldErrors = apiError?.details?.fieldErrors;
  const fields = fieldErrors
    ? Object.entries(fieldErrors).flatMap(([field, messages]) =>
      messages.map((message) => `${field}: ${message}`))
    : [];
  return [apiError?.message || error.message || 'Something went wrong.', ...fields].join(' ');
}

export default api;

