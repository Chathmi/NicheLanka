const TOKEN_KEY = 'nl_admin_token';
const TEXT_SCALE_KEY = 'nl_admin_text_scale';
const TEXT_SCALES = ['1', '1.125', '1.25'];
const TEXT_SCALE_LABELS = ['100%', '112.5%', '125%'];

function getTextScaleIndex() {
  const saved = localStorage.getItem(TEXT_SCALE_KEY);
  let i;
  for (i = 0; i < TEXT_SCALES.length; i++) {
    if (saved === TEXT_SCALES[i]) {
      return i;
    }
  }
  return 0;
}

function applyTextScale(index) {
  const scale = TEXT_SCALES[index];
  const label = TEXT_SCALE_LABELS[index];
  const decreaseButton = document.getElementById('text-decrease-button');
  const increaseButton = document.getElementById('text-increase-button');

  document.documentElement.dataset.textScale = scale;
  decreaseButton.disabled = index === 0;
  increaseButton.disabled = index === TEXT_SCALES.length - 1;
  decreaseButton.setAttribute('aria-label', 'Decrease text size. Current size ' + label + '.');
  increaseButton.setAttribute('aria-label', 'Increase text size. Current size ' + label + '.');
  localStorage.setItem(TEXT_SCALE_KEY, scale);
}

function onTextDecreaseClick() {
  let index = getTextScaleIndex();
  if (index > 0) {
    index = index - 1;
    applyTextScale(index);
  }
}

function onTextIncreaseClick() {
  let index = getTextScaleIndex();
  if (index < TEXT_SCALES.length - 1) {
    index = index + 1;
    applyTextScale(index);
  }
}

function setupTextSizeButtons() {
  document.getElementById('text-decrease-button').addEventListener('click', onTextDecreaseClick);
  document.getElementById('text-increase-button').addEventListener('click', onTextIncreaseClick);
  applyTextScale(getTextScaleIndex());
}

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
  await loadContributions();
  await loadInquiries();
  await loadAuditLogs();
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

function createStatusCell(status) {
  const cell = createTextCell(status);
  cell.className = 'status-text status-' + status;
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
  select.value = currentRole;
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

    row.appendChild(createStatusCell(user.status));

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

const CONTRIBUTION_STATUSES = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];
const INQUIRY_STATUSES = ['new', 'read', 'replied', 'closed'];

function createOptionSelect(selectId, options, selectedValue) {
  const select = document.createElement('select');
  select.id = selectId;
  select.className = 'field-input compact-input';

  let i;
  for (i = 0; i < options.length; i++) {
    const option = document.createElement('option');
    option.value = options[i];
    option.textContent = options[i];
    if (options[i] === selectedValue) {
      option.selected = true;
    }
    select.appendChild(option);
  }
  select.value = selectedValue;
  return select;
}

function createTextInput(inputId, placeholder, value) {
  const input = document.createElement('input');
  input.id = inputId;
  input.type = 'text';
  input.className = 'field-input compact-input';
  input.placeholder = placeholder;
  input.value = value;
  return input;
}

function createActionButton(label, itemId, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'small-button';
  button.textContent = label;
  button.dataset.id = itemId;
  button.addEventListener('click', handler);
  return button;
}

function createActionCell(controls) {
  const cell = document.createElement('td');
  const row = document.createElement('div');
  row.className = 'action-inline';
  let i;
  for (i = 0; i < controls.length; i++) {
    row.appendChild(controls[i]);
  }
  cell.appendChild(row);
  return cell;
}

function getPayloadValue(payload, keys) {
  let i;
  for (i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (payload) {
      const value = payload[key];
      if (value !== undefined && value !== null) {
        return String(value);
      }
    }
  }
  return '—';
}

function renderContributions(contributions) {
  const body = document.getElementById('contributions-table-body');
  const count = document.getElementById('contributions-count');
  body.textContent = '';
  count.textContent = contributions.length + ' contributions';

  if (contributions.length === 0) {
    const row = document.createElement('tr');
    const cell = createTextCell('No contributions match the filters.');
    cell.colSpan = 6;
    cell.className = 'empty-state';
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }

  let i;
  for (i = 0; i < contributions.length; i++) {
    const item = contributions[i];
    const row = document.createElement('tr');
    row.appendChild(createTextCell(getPayloadValue(item.payload, ['title', 'name', 'subject'])));
    row.appendChild(createTextCell(getPayloadValue(item.payload, ['category', 'type'])));
    row.appendChild(createTextCell(getPayloadValue(item.payload, ['province', 'town', 'location'])));
    row.appendChild(createTextCell(item.user));
    row.appendChild(createStatusCell(item.status));

    let noteText = '';
    if (item.moderatorNote) {
      noteText = item.moderatorNote;
    }
    row.appendChild(createActionCell([
      createOptionSelect('contribution-status-' + item.id, CONTRIBUTION_STATUSES, item.status),
      createTextInput('contribution-note-' + item.id, 'Moderator note (optional)', noteText),
      createActionButton('Save', item.id, onSaveContributionClick)
    ]));
    body.appendChild(row);
  }
}

function buildContributionsQuery() {
  const parts = [];
  const status = document.getElementById('contributions-status').value;
  const type = document.getElementById('contributions-type').value;
  if (status.length > 0) {
    parts.push('status=' + encodeURIComponent(status));
  }
  if (type.length > 0) {
    parts.push('type=' + encodeURIComponent(type));
  }
  if (parts.length === 0) {
    return '';
  }
  return '?' + parts.join('&');
}

async function loadContributions() {
  try {
    const data = await apiRequest('/api/admin/contributions' + buildContributionsQuery());
    renderContributions(data.contributions);
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

async function saveContribution(id, status, note) {
  const body = { status: status };
  if (note.length > 0) {
    body.moderatorNote = note;
  }
  try {
    const data = await apiRequest('/api/admin/contributions/' + encodeURIComponent(id), {
      method: 'PATCH',
      body: body
    });
    showStatus('Contribution status saved: ' + data.contribution.status + '.', 'success');
    await loadContributions();
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

function onSaveContributionClick() {
  const id = this.dataset.id;
  const status = document.getElementById('contribution-status-' + id).value;
  const note = document.getElementById('contribution-note-' + id).value;
  saveContribution(id, status, note);
}

function onContributionsFilterSubmit(event) {
  event.preventDefault();
  loadContributions();
}

function setupContributionsSection() {
  document.getElementById('contributions-filter-form').addEventListener('submit', onContributionsFilterSubmit);
}

function renderInquiries(inquiries) {
  const body = document.getElementById('inquiries-table-body');
  const count = document.getElementById('inquiries-count');
  body.textContent = '';
  count.textContent = inquiries.length + ' inquiries';

  if (inquiries.length === 0) {
    const row = document.createElement('tr');
    const cell = createTextCell('No inquiries match the filters.');
    cell.colSpan = 6;
    cell.className = 'empty-state';
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }

  let i;
  for (i = 0; i < inquiries.length; i++) {
    const item = inquiries[i];
    const row = document.createElement('tr');
    row.appendChild(createTextCell(item.name));
    row.appendChild(createTextCell(item.email));
    row.appendChild(createTextCell(item.subject));

    const messageCell = createTextCell(item.message);
    messageCell.className = 'message-cell';
    row.appendChild(messageCell);
    row.appendChild(createStatusCell(item.status));

    let replyText = '';
    if (item.adminReply) {
      replyText = item.adminReply;
    }
    const saveButton = createActionButton('Save', item.id, onSaveInquiryClick);
    saveButton.dataset.originalStatus = item.status;
    row.appendChild(createActionCell([
      createOptionSelect('inquiry-status-' + item.id, INQUIRY_STATUSES, item.status),
      createTextInput('inquiry-reply-' + item.id, 'Admin reply (optional)', replyText),
      saveButton
    ]));
    body.appendChild(row);
  }
}

function buildInquiriesQuery() {
  const status = document.getElementById('inquiries-status').value;
  if (status.length === 0) {
    return '';
  }
  return '?status=' + encodeURIComponent(status);
}

async function loadInquiries() {
  try {
    const data = await apiRequest('/api/admin/inquiries' + buildInquiriesQuery());
    renderInquiries(data.inquiries);
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

async function saveInquiry(id, status, reply, originalStatus) {
  const body = {};
  let hasChanges = false;

  if (status !== originalStatus) {
    body.status = status;
    hasChanges = true;
  }
  if (reply.length > 0) {
    body.adminReply = reply;
    hasChanges = true;
  }
  if (!hasChanges) {
    showStatus('No changes to save.', 'error');
    return;
  }

  try {
    const data = await apiRequest('/api/admin/inquiries/' + encodeURIComponent(id), {
      method: 'PATCH',
      body: body
    });
    showStatus('Inquiry updated to ' + data.inquiry.status + '.', 'success');
    await loadInquiries();
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

function onSaveInquiryClick() {
  const id = this.dataset.id;
  const status = document.getElementById('inquiry-status-' + id).value;
  const reply = document.getElementById('inquiry-reply-' + id).value;
  saveInquiry(id, status, reply, this.dataset.originalStatus);
}

function onInquiriesFilterSubmit(event) {
  event.preventDefault();
  loadInquiries();
}

function setupInquiriesSection() {
  document.getElementById('inquiries-filter-form').addEventListener('submit', onInquiriesFilterSubmit);
}

function formatTimestamp(value) {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  return date.toLocaleString();
}

function renderAuditLogs(logs) {
  const body = document.getElementById('audit-logs-table-body');
  const count = document.getElementById('audit-logs-count');
  body.textContent = '';
  count.textContent = logs.length + ' logs · read-only';

  if (logs.length === 0) {
    const row = document.createElement('tr');
    const cell = createTextCell('No audit logs match the filters.');
    cell.colSpan = 6;
    cell.className = 'empty-state';
    row.appendChild(cell);
    body.appendChild(row);
    return;
  }

  let i;
  for (i = 0; i < logs.length; i++) {
    const log = logs[i];
    const row = document.createElement('tr');
    row.appendChild(createTextCell(formatTimestamp(log.createdAt)));
    row.appendChild(createTextCell(log.actorName));

    const actionCell = createTextCell(log.action);
    actionCell.className = 'action-cell';
    row.appendChild(actionCell);

    row.appendChild(createTextCell(log.entityType));

    const idCell = createTextCell(log.entityId);
    idCell.className = 'mono-cell';
    row.appendChild(idCell);

    let metadataText = '{}';
    if (log.metadata) {
      metadataText = JSON.stringify(log.metadata);
    }
    const metadataCell = createTextCell(metadataText);
    metadataCell.className = 'message-cell';
    row.appendChild(metadataCell);

    body.appendChild(row);
  }
}

function buildAuditLogsQuery() {
  const parts = [];
  const action = document.getElementById('audit-logs-action').value.trim();
  const entityType = document.getElementById('audit-logs-entity-type').value;

  if (action.length > 0) {
    parts.push('action=' + encodeURIComponent(action));
  }
  if (entityType.length > 0) {
    parts.push('entityType=' + encodeURIComponent(entityType));
  }
  if (parts.length === 0) {
    return '';
  }
  return '?' + parts.join('&');
}

async function loadAuditLogs() {
  try {
    const data = await apiRequest('/api/admin/audit-logs' + buildAuditLogsQuery());
    renderAuditLogs(data.logs);
  }
  catch (error) {
    showStatus(error.message, 'error');
  }
}

function onAuditLogsFilterSubmit(event) {
  event.preventDefault();
  loadAuditLogs();
}

function setupAuditLogsSection() {
  document.getElementById('audit-logs-filter-form').addEventListener('submit', onAuditLogsFilterSubmit);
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

setupTextSizeButtons();
setupLoginForm();
setupSignOutButton();
setupSectionNavigation();
setupUsersSection();
setupContributionsSection();
setupInquiriesSection();
setupAuditLogsSection();
startApp();
