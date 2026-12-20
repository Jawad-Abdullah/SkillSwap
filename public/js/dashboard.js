// Load the SQL-backed community stats and render them as simple cards.
async function loadDashboard() {
  const feedback = document.querySelector('[data-dashboard-feedback]');
  feedback.textContent = 'Loading community stats...';
  feedback.classList.add('is-loading');

  try {
    const response = await fetch('/api/dashboard');
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Could not load the dashboard.');
    }

    document.querySelector('[data-total-users]').textContent = result.totals.total_users;
    document.querySelector('[data-total-skills]').textContent = result.totals.total_skills;
    document.querySelector('[data-total-completed]').textContent = result.totals.total_completed_swaps;
    renderTopRatedUsers(result.topRatedUsers);
    renderTrendingCategories(result.trendingCategories);
    feedback.textContent = '';
    feedback.classList.remove('is-loading');
  } catch (error) {
    feedback.textContent = error.message;
    feedback.classList.add('is-error');
    feedback.classList.remove('is-loading');
    window.showToast(error.message, 'error');
  }
}

function renderStars(parent, rating) {
  const stars = document.createElement('span');
  stars.className = 'rating-stars';

  for (let star = 1; star <= 5; star += 1) {
    const icon = document.createElement('span');
    icon.textContent = star <= Math.round(Number(rating)) ? '★' : '☆';
    icon.setAttribute('aria-hidden', 'true');
    stars.append(icon);
  }

  stars.setAttribute('aria-label', `${Number(rating).toFixed(1)} out of 5 stars`);
  parent.append(stars);
}

function renderTopRatedUsers(users) {
  const list = document.querySelector('[data-top-users]');
  list.replaceChildren();
  document.querySelector('[data-no-top-users]').hidden = users.length > 0;

  users.forEach((user) => {
    const item = document.createElement('li');
    item.className = 'dashboard-list-item';
    const details = document.createElement('div');
    details.className = 'dashboard-user-details';

    const name = document.createElement('strong');
    name.textContent = user.name;
    details.append(name);
    renderStars(details, user.average_rating);

    const score = document.createElement('span');
    score.className = 'dashboard-score';
    score.textContent = `${Number(user.average_rating).toFixed(1)} / 5 · ${user.review_count} review${user.review_count === 1 ? '' : 's'}`;
    item.append(details, score);
    list.append(item);
  });
}

function renderTrendingCategories(categories) {
  const list = document.querySelector('[data-trending-categories]');
  list.replaceChildren();
  document.querySelector('[data-no-categories]').hidden = categories.length > 0;

  categories.forEach((category) => {
    const item = document.createElement('li');
    item.className = 'dashboard-list-item';
    const name = document.createElement('strong');
    name.textContent = category.category;
    const count = document.createElement('span');
    count.className = 'dashboard-score';
    count.textContent = `${category.skill_count} skill${category.skill_count === 1 ? '' : 's'}`;
    item.append(name, count);
    list.append(item);
  });
}

loadDashboard();
