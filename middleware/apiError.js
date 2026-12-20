// Return unexpected API errors as a clear JSON response.
function apiError(error, req, res, next) {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  console.error(error);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

module.exports = apiError;
