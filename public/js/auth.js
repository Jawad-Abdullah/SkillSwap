// Submit account and profile forms to the server and display its messages.
async function callApi(url, options) {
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

function showMessage(form, message, isError) {
  const target = form.querySelector('[data-message]');
  target.textContent = message;
  target.classList.toggle('is-error', isError);
  target.classList.toggle('is-success', !isError);
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function displayStars(element, rating) {
  const roundedRating = rating === null ? 0 : Math.round(Number(rating));
  element.replaceChildren();

  for (let star = 1; star <= 5; star += 1) {
    const icon = document.createElement('span');
    icon.textContent = star <= roundedRating ? '★' : '☆';
    icon.setAttribute('aria-hidden', 'true');
    element.append(icon);
  }

  element.setAttribute(
    'aria-label',
    rating === null ? 'No ratings yet' : `${Number(rating).toFixed(1)} out of 5 stars`
  );
}

async function handleAccountForm(form, mode) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage(form, '', false);

    try {
      const result = await callApi(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(formValues(form))
      });

      if (mode === 'register') {
        window.location.assign('/profile.html');
        return;
      }

      window.location.assign('/profile.html');
    } catch (error) {
      showMessage(form, error.message, true);
      window.showToast(error.message, 'error');
    }
  });
}

async function loadProfile(form) {
  try {
    const result = await callApi('/api/profile');
    form.elements.name.value = result.user.name;
    form.elements.email.value = result.user.email;
    form.elements.bio.value = result.user.bio || '';
    displayStars(form.querySelector('[data-profile-stars]'), result.user.average_rating);
    form.querySelector('[data-profile-average]').textContent = result.user.average_rating === null
      ? 'No ratings yet'
      : `${Number(result.user.average_rating).toFixed(1)} / 5`;
    form.querySelector('[data-completed-swaps]').textContent = result.user.completed_swaps;
  } catch (error) {
    if (error.message === 'Please log in to continue.') {
      window.location.assign('/login.html');
      return;
    }

    showMessage(form, error.message, true);
  }
}

async function handleProfileForm(form) {
  await loadProfile(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage(form, '', false);

    try {
      const result = await callApi('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: form.elements.name.value,
          bio: form.elements.bio.value
        })
      });
      form.elements.name.value = result.user.name;
      showMessage(form, result.message, false);
      window.showToast(result.message, 'success');
    } catch (error) {
      showMessage(form, error.message, true);
      window.showToast(error.message, 'error');
    }
  });
}

document.querySelectorAll('[data-form="register"]').forEach((form) => {
  handleAccountForm(form, 'register');
});

document.querySelectorAll('[data-form="login"]').forEach((form) => {
  handleAccountForm(form, 'login');
});

document.querySelectorAll('[data-form="profile"]').forEach((form) => {
  handleProfileForm(form);
});

document.querySelectorAll('[data-logout]').forEach((button) => {
  button.addEventListener('click', async () => {
    try {
      await callApi('/api/auth/logout', { method: 'POST' });
      window.location.assign('/login.html');
    } catch (error) {
      window.showToast(error.message, 'error');
    }
  });
});
