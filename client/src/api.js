const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { error: text } : null;
  }

  if (!response.ok) {
    const message = payload?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export const api = {
  dashboard: () => request('/dashboard'),
  patients: () => request('/patients'),
  patient: (id) => request(`/patients/${encodeURIComponent(id)}`),
  addObservation: (id, observation) =>
    request(`/patients/${encodeURIComponent(id)}/observations`, {
      method: 'POST',
      body: JSON.stringify(observation)
    }),
  acknowledge: (alertId, acknowledgement) =>
    request(`/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
      method: 'PATCH',
      body: JSON.stringify(acknowledgement)
    }),
  simulate: () =>
    request('/simulate', {
      method: 'POST'
    }),
  createPatient: (patient) =>
    request('/patients', {
      method: 'POST',
      body: JSON.stringify(patient)
    }),
  resetDemo: () =>
    request('/reset', {
      method: 'POST'
    }),
  predict: (payload) =>
    request('/predict', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};

