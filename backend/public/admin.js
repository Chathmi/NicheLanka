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
  await loadUsers();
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

const USER_ROLES = ['tourist', 'contributor', 'admin'];

function createTextCell(text) {
  const cell = document.createElement('td');
  cell.textContent = text;
  return cell;
}

function createRoleSelect(userId, currentRole) {
  const select = document.createElement('select');
  select.id = 'role-select-' + userId;
  select.className = 'field-input compact-input';
  select.setAttribute('aria-label', 'Role for user ' + userId);

  let i;
  for (i = 0; i < USER_ROLES.length; i++) {
    const option = document.createElement('option');
    option.value = USER_ROLES[i];
    option.textContent = USER_ROLES[i];
    if (USER_ROLES[i] === currentRole) {
      option.selected = true;
    }
    select.appendChild(option);
  }
  return select;
}

function createSaveRoleButton(userId) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'small-button save-role-button';
  button.textContent = 'Save role';
  button.dataset.userId = userId;
  button.addEventListener('click', onSaveRoleClick);
  return button;
}

function renderUsers(users) {
  const body = document.getElementById('users-table-body');
  const count = document.getElementById('users-count');
  body.textContent = '';
  count.textContent = users.length + ' users';

  if (users.length === 0) {
    const row = document.createElement('tr');
    const cell = createTextCell('No users match the filters.');
    cell.colSpan = 5;
    cell.className = 'empty-state';
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }

  let i;
  for (i = 0; i < users.length; i++) {
    const user = users[i];
    const row = document.createElement('tr');
    row.appendChild(createTextCell(user.name));
    row.appendChild(createTextCell(user.email));

    const roleCell = document.createElement('td');
    roleCell.className = 'role-select-cell';
    roleCell.appendChild(createRoleSelect(user.id, user.role));
    row.appendChild(roleCell);

    row.appendChild(createTextCell(user.status));

    const actionCell = document.createElement('td');
    actionCell.appendChild(createSaveRoleButton(user.id));
    row.appendChild(actionCell);

    body.appendChild(row);
  }
}

function buildUsersQuery() {
  const parts = [];
  const q = document.getElementById('users-q').value.trim();
  const role = document.getElementById('users-role').value;
  const status = document.getElementById('users-status').value;

  if (q.length > 0) {
    parts.push('q=' + encodeURIComponent(q));
  }
  if (role.length > 0) {
    parts.push('role=' + encodeURIComponent(role));
  }
  if (status.length > 0) {
    parts.push('status=' + encodeURIComponent(status));
  }
  if (parts.length === 0) {
    return '';
  }
  return '?' + parts.join('&');
}

async function loadUsers() {
  try {
    const data = await apiRequest('/api/admin/users' + buildUsersQuery());
    renderUsers(data.users);
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

async function saveUserRole(userId, role) {
  try {
    const data = await apiRequest('/api/admin/users/' + encodeURIComponent(userId) + '/role', {
      method: 'PATCH',
      body: { role: role }
    });
    showStatus('Role updated to ' + data.user.role + ' for ' + data.user.name + '.', 'success');
    await loadUsers();
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

function onSaveRoleClick() {
  const userId = this.dataset.userId;
  const select = document.getElementById('role-select-' + userId);
  saveUserRole(userId, select.value);
}

function onUsersFilterSubmit(event) {
  event.preventDefault();
  loadUsers();
}

function setupUsersSection() {
  document.getElementById('users-filter-form').addEventListener('submit', onUsersFilterSubmit);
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
setupUsersSection();
startApp();
