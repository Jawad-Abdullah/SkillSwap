// Give unknown URLs a clear 404 response.
function notFound(req, res) {
  res.status(404).send('Page not found.');
}

module.exports = notFound;
