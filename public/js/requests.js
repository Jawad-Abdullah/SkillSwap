// Load request lists and let participants take valid next steps.
async function requestsApi(url, options) {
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

const requestList = document.querySelector('[data-request-list]');
const requestEmpty = document.querySelector('[data-request-empty]');
const requestFeedback = document.querySelector('[data-request-feedback]');
const requestTabs = Array.from(document.querySelectorAll('[data-direction]'));
let activeDirection = 'sent';

function showRequestFeedback(message, state) {
  requestFeedback.textContent = message;
  requestFeedback.classList.toggle('is-error', state === 'error');
  requestFeedback.classList.toggle('is-success', state === 'success');
  requestFeedback.classList.toggle('is-loading', state === 'loading');
}

function appendText(parent, tagName, className, value) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = value;
  parent.append(element);
  return element;
}

function addStars(parent, rating, className) {
  const display = document.createElement('span');
  display.className = className;
  const roundedRating = Math.round(Number(rating));

  for (let star = 1; star <= 5; star += 1) {
    const icon = document.createElement('span');
    icon.textContent = star <= roundedRating ? '★' : '☆';
    icon.setAttribute('aria-hidden', 'true');
    display.append(icon);
  }

  display.setAttribute('aria-label', `${Number(rating).toFixed(1)} out of 5 stars`);
  parent.append(display);
  return display;
}

function createReviewForm(request) {
  const form = document.createElement('form');
  form.className = 'review-form';
  form.dataset.reviewForm = request.id;

  const ratingGroup = document.createElement('fieldset');
  ratingGroup.className = 'rating-group';
  appendText(ratingGroup, 'legend', '', 'Your rating');

  const choices = document.createElement('div');
  choices.className = 'rating-choices';
  for (let rating = 1; rating <= 5; rating += 1) {
    const label = document.createElement('label');
    label.className = 'rating-choice';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = `rating-${request.id}`;
    input.value = String(rating);
    input.required = true;
    input.setAttribute('aria-label', `${rating} star${rating === 1 ? '' : 's'}`);
    const star = document.createElement('span');
    star.textContent = '★';
    star.setAttribute('aria-hidden', 'true');
    label.append(input, star);
    choices.append(label);
  }
  ratingGroup.append(choices);
  form.append(ratingGroup);

  const commentLabel = document.createElement('label');
  commentLabel.htmlFor = `review-comment-${request.id}`;
  commentLabel.textContent = 'Comment';
  const comment = document.createElement('textarea');
  comment.id = commentLabel.htmlFor;
  comment.name = 'comment';
  comment.maxLength = 1000;
  comment.rows = 3;
  comment.required = true;
  comment.placeholder = 'Share a few words about the swap.';
  form.append(commentLabel, comment);

  const submit = appendText(form, 'button', 'button', 'Leave review');
  submit.type = 'submit';
  return form;
}

function addStatusAction(card, request, status, label) {
  const button = appendText(card, 'button', `button request-action request-action-${status}`, label);
  button.type = 'button';
  button.dataset.requestId = request.id;
  button.dataset.nextStatus = status;
}

function createRequestCard(request, direction) {
  const card = document.createElement('article');
  card.className = 'card request-card';
  appendText(card, 'h2', 'request-skill-title', request.skill_title);

  const otherPerson = direction === 'sent' ? request.receiver_name : request.sender_name;
  const relation = direction === 'sent' ? 'To' : 'From';
  appendText(card, 'p', 'request-person', `${relation} ${otherPerson}`);
  appendText(card, 'p', 'request-skill-category', `${request.skill_category} · ${request.skill_type === 'offer' ? 'Offering' : 'Looking for'}`);
  appendText(card, 'p', 'request-message', request.message);

  const status = appendText(
    card,
    'span',
    `status-badge status-${request.status}`,
    request.status.charAt(0).toUpperCase() + request.status.slice(1)
  );
  status.setAttribute('aria-label', `Status: ${request.status}`);

  if (request.status === 'pending' && direction === 'received') {
    const actions = document.createElement('div');
    actions.className = 'request-actions';
    addStatusAction(actions, request, 'accepted', 'Accept');
    addStatusAction(actions, request, 'rejected', 'Reject');
    card.append(actions);
  } else if (request.status === 'accepted') {
    const actions = document.createElement('div');
    actions.className = 'request-actions';
    addStatusAction(actions, request, 'completed', 'Mark completed');
    card.append(actions);
  }

  if (request.status === 'completed') {
    const review = document.createElement('section');
    review.className = 'request-review';

    if (request.my_review_id) {
      appendText(review, 'h3', '', 'Your review');
      const ratingLine = document.createElement('p');
      ratingLine.className = 'review-rating-line';
      addStars(ratingLine, request.my_rating, 'rating-stars');
      appendText(ratingLine, 'span', 'review-rating-value', `${Number(request.my_rating).toFixed(1)} / 5`);
      review.append(ratingLine);
      appendText(review, 'p', 'review-comment', request.my_comment);
    } else {
      appendText(review, 'h3', '', 'Review this swap');
      review.append(createReviewForm(request));
    }

    card.append(review);
  }

  return card;
}

async function loadRequests(direction) {
  activeDirection = direction;
  requestList.replaceChildren();
  requestEmpty.hidden = true;
  showRequestFeedback('Loading requests...', 'loading');

  try {
    const result = await requestsApi(`/api/requests?direction=${encodeURIComponent(direction)}`);
    result.requests.forEach((request) => {
      requestList.append(createRequestCard(request, direction));
    });

    requestEmpty.textContent = direction === 'sent'
      ? 'You have not sent any skill swap requests yet.'
      : 'You have not received any skill swap requests yet.';
    requestEmpty.hidden = result.requests.length > 0;
    showRequestFeedback(`${result.requests.length} ${direction} request${result.requests.length === 1 ? '' : 's'}.`, 'success');
  } catch (error) {
    if (error.message === 'Please log in to continue.') {
      window.location.assign('/login.html');
      return;
    }

    showRequestFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
}

requestTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    requestTabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-selected', String(selected));
    });
    loadRequests(tab.dataset.direction);
  });
});

requestList.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-request-id][data-next-status]');
  if (!button) {
    return;
  }

  button.disabled = true;
  try {
    const result = await requestsApi(`/api/requests/${encodeURIComponent(button.dataset.requestId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: button.dataset.nextStatus })
    });
    showRequestFeedback(result.message, 'success');
    window.showToast(result.message, 'success');
    await loadRequests(activeDirection);
  } catch (error) {
    button.disabled = false;
    showRequestFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
});

requestList.addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-review-form]');
  if (!form) {
    return;
  }

  event.preventDefault();
  const selectedRating = form.querySelector('input[type="radio"]:checked');
  if (!selectedRating) {
    showRequestFeedback('Choose a star rating before submitting.', 'error');
    return;
  }

  try {
    const result = await requestsApi(`/api/requests/${encodeURIComponent(form.dataset.reviewForm)}/reviews`, {
      method: 'POST',
      body: JSON.stringify({
        rating: Number(selectedRating.value),
        comment: form.elements.comment.value
      })
    });
    showRequestFeedback(result.message, 'success');
    window.showToast(result.message, 'success');
    await loadRequests(activeDirection);
  } catch (error) {
    showRequestFeedback(error.message, 'error');
    window.showToast(error.message, 'error');
  }
});

loadRequests(activeDirection);
