const socket = io();

const contactList = document.getElementById('contact-list');
const companyList = document.getElementById('company-list');

function recordTemplate(type, item) {
  const li = document.createElement('li');
  const detail = type === 'contacts'
    ? `${item.name} • ${item.email}${item.title ? ` • ${item.title}` : ''}`
    : `${item.name} • ${item.domain}${item.size ? ` • ${item.size}` : ''}`;

  li.innerHTML = `
    <strong>${detail}</strong>
    ${item.enrichment ? '<span class="pill">Enriched</span>' : ''}
    <small>ID: ${item.id}</small>
    <button data-id="${item.id}" data-type="${type}">Enrich</button>
    <small>${item.enrichment ? JSON.stringify(item.enrichment) : 'No enrichment yet'}</small>
  `;
  return li;
}

function renderList(type, items) {
  const target = type === 'contacts' ? contactList : companyList;
  target.innerHTML = '';
  items.forEach((item) => {
    target.appendChild(recordTemplate(type, item));
  });
}

async function createRecord(type, payload) {
  const response = await fetch(`/api/${type}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json();
    throw new Error(body.error || 'Failed to create record');
  }
}

async function enrichRecord(type, id) {
  const response = await fetch(`/api/enrich/${type}/${id}`, { method: 'POST' });
  if (!response.ok) {
    const body = await response.json();
    throw new Error(body.error || 'Failed to enrich record');
  }
}

document.getElementById('contact-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  await createRecord('contacts', Object.fromEntries(formData.entries()));
  event.target.reset();
});

document.getElementById('company-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  await createRecord('companies', Object.fromEntries(formData.entries()));
  event.target.reset();
});

document.body.addEventListener('click', async (event) => {
  if (!(event.target instanceof HTMLButtonElement)) {
    return;
  }

  const { id, type } = event.target.dataset;
  if (!id || !type) {
    return;
  }

  try {
    event.target.disabled = true;
    event.target.textContent = 'Enriching...';
    await enrichRecord(type, id);
  } catch (error) {
    alert(error.message);
  } finally {
    event.target.disabled = false;
    event.target.textContent = 'Enrich';
  }
});

socket.on('bootstrap', (data) => {
  renderList('contacts', data.contacts);
  renderList('companies', data.companies);
});

socket.on('contacts:created', async () => {
  const response = await fetch('/api/contacts');
  renderList('contacts', await response.json());
});

socket.on('companies:created', async () => {
  const response = await fetch('/api/companies');
  renderList('companies', await response.json());
});

socket.on('contacts:enriched', async () => {
  const response = await fetch('/api/contacts');
  renderList('contacts', await response.json());
});

socket.on('companies:enriched', async () => {
  const response = await fetch('/api/companies');
  renderList('companies', await response.json());
});
