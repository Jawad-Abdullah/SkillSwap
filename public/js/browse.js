// Load, search, create, and manage skill listings in the browser.
async function skillsApi(url, options) {
  const response = await fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options && options.headers)
    }
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || 'The request could not be completed.');
  }

  return result;
}

const skillResults = document.querySelector('[data-skills]');
const emptyState = document.querySelector('[data-empty]');
const filtersForm = document.querySelector('[data-filters]');
const skillForm = document.querySelector('[data-skill-form]');
const createPanel = document.querySelector('[data-create-panel]');
const loginNote = document.querySelector('[data-login-note]');
const feedback = document.querySelector('[data-feedback]');
const formMessage = document.querySelector('[data-form-message]');
const editingSkillId = { value: null };
const userSignedIn = { value: false };
const categoryVisuals = {
  Design: { icon: '✦', className: 'category-design' },
  Programming: { icon: '⌘', className: 'category-programming' },
  Languages: { icon: '文', className: 'category-languages' },
  Maths: { icon: '∑', className: 'category-maths' },
  Music: { icon: '♫', className: 'category-music' },
  Fitness: { icon: '↗', className: 'category-fitness' }
};

function showFeedback(message, state) {
  feedback.textContent = message;
  feedback.classList.toggle('is-error', state === 'error');
  feedback.classList.toggle('is-success', state === 'success');
  feedback.classList.toggle('is-loading', state === 'loading');
}

function showFormMessage(message, isError) {
  formMessage.textContent = message;
  formMessage.classList.toggle('is-error', isError);
  formMessage.classList.toggle('is-success', Boolean(message) && !isError);
}

function addText(parent, tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function createSkillCard(skill) {
  const card = document.createElement('article');
  card.className = 'card skill-card';

  const meta = document.createElement('div');
  meta.className = 'skill-meta';
  const visual = categoryVisuals[skill.category] || { icon: '◇', className: '' };
  const categoryIcon = addText(meta, 'span', `skill-icon skill-icon-small ${visual.className}`, visual.icon);
  categoryIcon.setAttribute('aria-hidden', 'true');
  addText(meta, 'span', `skill-category ${visual.className}`, skill.category);
  addText(meta, 'span', `skill-type skill-type-${skill.type}`, skill.type === 'offer' ? 'Offering' : 'Looking for');
  card.append(meta);

  addText(card, 'h2', 'skill-title', skill.title);
  addText(card, 'p', 'skill-description', skill.description);
  addText(card, 'p', 'skill-owner', `Shared by ${skill.owner_name}`);

  if (skill.is_owner) {
    const actions = document.createElement('div');
    actions.className = 'skill-actions';

    const editButton = addText(actions, 'button', 'button button-secondary', 'Edit');
    editButton.type = 'button';
    editButton.dataset.editSkill = skill.id;

    const deleteButton = addText(actions, 'button', 'button button-danger', 'Delete');
    deleteButton.type = 'button';
    deleteButton.dataset.deleteSkill = skill.id;

    card.append(actions);
  } else if (userSignedIn.value) {
    const requestButton = addText(card, 'button', 'button request-start', 'Request this skill');
    requestButton.type = 'button';
    requestButton.dataset.requestStart = skill.id;

    const requestForm = document.createElement('form');
    requestForm.className = 'swap-request-form';
    requestForm.hidden = true;
    requestForm.dataset.swapRequest = skill.id;

    const messageLabel = document.createElement('label');
    messageLabel.htmlFor = `request-message-${skill.id}`;
    messageLabel.textContent = 'Message to the skill owner';

    const message = document.createElement('textarea');
    message.id = `request-message-${skill.id}`;
    message.name = 'message';
    message.rows = 3;
    message.maxLength = 500;
    message.required = true;
    message.placeholder = 'Briefly introduce yourself and what you hope to learn.';

    const submit = addText(requestForm, 'button', 'button', 'Send request');
    submit.type = 'submit';
    requestForm.prepend(messageLabel, message);
    card.append(requestForm);
  } else {
    const loginLink = addText(card, 'a', 'button request-start', 'Log in to request');
    loginLink.href = '/login.html';
  }

  return card;
}

async function loadSkills() {
  const filters = Array.from(new FormData(filtersForm).entries())
    .filter(([, value]) => String(value).trim() !== '');
  const parameters = new URLSearchParams(filters);
  const query = parameters.toString();
  skillResults.replaceChildren();
  emptyState.hidden = true;
  showFeedback('Loading skills...', 'loading');

  try {
    const result = await skillsApi(`/api/skills${query ? `?${query}` : ''}`);
    result.skills.forEach((skill) => {
      skillResults.append(createSkillCard(skill));
    });
    emptyState.hidden = result.skills.length > 0;
    showFeedback(`${result.skills.length} skill${result.skills.length === 1 ? '' : 's'} found.`, 'success');
  } catch (error) {
    showFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
}

function resetSkillForm() {
  editingSkillId.value = null;
  skillForm.reset();
  document.querySelector('[data-form-heading]').textContent = 'Add a Skill';
  document.querySelector('[data-save-button]').textContent = 'Add skill';
  document.querySelector('[data-cancel-edit]').hidden = true;
  showFormMessage('', false);
}

async function startEditing(skillId) {
  try {
    const result = await skillsApi(`/api/skills/${encodeURIComponent(skillId)}`);
    const skill = result.skill;
    editingSkillId.value = skill.id;
    skillForm.elements.title.value = skill.title;
    skillForm.elements.description.value = skill.description;
    skillForm.elements.category.value = skill.category;
    skillForm.elements.type.value = skill.type;
    document.querySelector('[data-form-heading]').textContent = 'Edit Your Skill';
    document.querySelector('[data-save-button]').textContent = 'Save changes';
    document.querySelector('[data-cancel-edit]').hidden = false;
    showFormMessage('', false);
    createPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    showFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
}

async function deleteSkill(skillId) {
  if (!window.confirm('Delete this skill listing?')) {
    return;
  }

  try {
    const result = await skillsApi(`/api/skills/${encodeURIComponent(skillId)}`, {
      method: 'DELETE'
    });
    showFeedback(result.message, 'success');
    window.showToast(result.message, 'success');
    await loadSkills();
  } catch (error) {
    showFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
}

filtersForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadSkills();
});

skillForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showFormMessage('', false);

  const payload = Object.fromEntries(new FormData(skillForm).entries());
  const isEditing = editingSkillId.value !== null;

  try {
    const result = await skillsApi(
      isEditing ? `/api/skills/${encodeURIComponent(editingSkillId.value)}` : '/api/skills',
      {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      }
    );

    resetSkillForm();
    showFeedback(result.message, 'success');
    window.showToast(result.message, 'success');
    await loadSkills();
  } catch (error) {
    showFormMessage(error.message, true);
    window.showToast(error.message, 'error');
  }
});

document.querySelector('[data-cancel-edit]').addEventListener('click', resetSkillForm);

skillResults.addEventListener('click', (event) => {
  const editButton = event.target.closest('[data-edit-skill]');
  const deleteButton = event.target.closest('[data-delete-skill]');
  const requestButton = event.target.closest('[data-request-start]');

  if (editButton) {
    startEditing(editButton.dataset.editSkill);
  } else if (deleteButton) {
    deleteSkill(deleteButton.dataset.deleteSkill);
  } else if (requestButton) {
    const requestForm = Array.from(skillResults.querySelectorAll('[data-swap-request]'))
      .find((form) => form.dataset.swapRequest === requestButton.dataset.requestStart);
    if (requestForm) {
      requestForm.hidden = !requestForm.hidden;
    }
  }
});

skillResults.addEventListener('submit', async (event) => {
  const requestForm = event.target.closest('[data-swap-request]');
  if (!requestForm) {
    return;
  }

  event.preventDefault();
  const message = new FormData(requestForm).get('message');

  try {
    const result = await skillsApi('/api/requests', {
      method: 'POST',
      body: JSON.stringify({
        skill_id: Number(requestForm.dataset.swapRequest),
        message
      })
    });
    requestForm.hidden = true;
    requestForm.reset();
    showFeedback(result.message, 'success');
    window.showToast(result.message, 'success');
  } catch (error) {
    showFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
});

async function initializeBrowse() {
  const parameters = new URLSearchParams(window.location.search);
  ['keyword', 'category', 'type'].forEach((key) => {
    if (parameters.has(key) && filtersForm.elements[key]) {
      filtersForm.elements[key].value = parameters.get(key);
    }
  });

  try {
    await skillsApi('/api/profile');
    userSignedIn.value = true;
    createPanel.hidden = false;
  } catch (error) {
    if (error.message === 'Please log in to continue.') {
      loginNote.hidden = false;
    } else {
      showFeedback(error.message, 'error');
      window.showToast(error.message, 'error');
    }
  }

  await loadSkills();
}

initializeBrowse();
