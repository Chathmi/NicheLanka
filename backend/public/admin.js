const TOKEN_KEY = 'nl_admin_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function showStatus(message, statusType) {
  const banner = document.getElementById('status-banner');
  banner.textContent = message;
  banner.classList.remove('status-error');
  banner.classList.remove('status-success');
  banner.classList.add('status-' + statusType);
  banner.classList.remove('hidden');
}

function hideStatus() {
  const banner = document.getElementById('status-banner');
  banner.classList.add('hidden');
}

function formatError(payload, status) {
  let message = 'Request failed (' + status + ').';
  if (payload) {
    if (payload.error) {
      message = payload.error.code + ': ' + payload.error.message;
    }
  }
  return message;
}

async function apiRequest(path, options) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  let method = 'GET';
  let body = null;
  if (options) {
    if (options.method) {
      method = options.method;
    }
    if (options.body) {
      body = JSON.stringify(options.body);
    }
  }

  const requestOptions = { method: method, headers: headers };
  if (body) {
    requestOptions.body = body;
  }

  const response = await fetch(path, requestOptions);
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(formatError(payload, response.status));
  }
  return payload.data;
}

function showLoginPanel() {
  document.getElementById('login-panel').classList.remove('hidden');
  document.getElementById('admin-content').classList.add('hidden');
  document.getElementById('session-info').classList.add('hidden');
  document.getElementById('sign-out-button').classList.add('hidden');
}

function showAdminContent(user) {
  document.getElementById('login-panel').classList.add('hidden');
  document.getElementById('admin-content').classList.remove('hidden');
  document.getElementById('session-name').textContent = user.name + ' (' + user.role + ')';
  document.getElementById('session-info').textContent = 'Signed in as ' + user.name;
  document.getElementById('session-info').classList.remove('hidden');
  document.getElementById('sign-out-button').classList.remove('hidden');
}

async function loadCurrentUser() {
  const data = await apiRequest('/api/auth/me');
  const user = data.user;
  if (user.role !== 'admin') {
    throw new Error('FORBIDDEN: This account does not have admin access.');
  }
  showAdminContent(user);
}

async function onLoginSubmit(event) {
  event.preventDefault();
  hideStatus();

  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email: email, password: password }
    });
    saveToken(data.token);
    await loadCurrentUser();
    showStatus('Signed in as an admin.', 'success');
  }
  catch (error) {
    clearToken();
    showStatus(error.message, 'error');
  }
}

function onSignOutClick() {
  clearToken();
  document.getElementById('login-form').reset();
  showLoginPanel();
  hideStatus();
}

function setupLoginForm() {
  document.getElementById('login-form').addEventListener('submit', onLoginSubmit);
}

function setupSignOutButton() {
  document.getElementById('sign-out-button').addEventListener('click', onSignOutClick);
}

function showSection(sectionName) {
  const navButtons = document.querySelectorAll('.nav-button');
  let i;

  for (i = 0; i < navButtons.length; i++) {
    const button = navButtons[i];
    if (button.dataset.section === sectionName) {
      button.classList.add('active');
    } else {
      button.classList.remove('active');
    }
  }

  const sections = document.querySelectorAll('.admin-section');
  for (i = 0; i < sections.length; i++) {
    const section = sections[i];
    if (section.id === 'section-' + sectionName) {
      section.classList.remove('hidden');
    } else {
      section.classList.add('hidden');
    }
  }
}

function onNavButtonClick() {
  showSection(this.dataset.section);
}

function setupSectionNavigation() {
  const navButtons = document.querySelectorAll('.nav-button');
  let i;

  for (i = 0; i < navButtons.length; i++) {
    navButtons[i].addEventListener('click', onNavButtonClick);
  }
}

async function startApp() {
  const token = getToken();
  if (!token) {
    showLoginPanel();
    return;
  }
  try {
    await loadCurrentUser();
  }
  catch (error) {
    clearToken();
    showLoginPanel();
    showStatus(error.message, 'error');
  }
}

setupLoginForm();
setupSignOutButton();
setupSectionNavigation();
startApp();
