// Return the shared branding values to the browser.
const APP_BRANDING = require('../config/appConfig');

function getBranding(req, res) {
  res.json(APP_BRANDING);
}

module.exports = { getBranding };
