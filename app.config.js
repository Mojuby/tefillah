// Extends app.json. Adds Firebase's google-services.json to Android builds,
// which Android needs to receive push notifications (circle nudges).
// The file comes from the EAS file environment variable GOOGLE_SERVICES_JSON
// (set on expo.dev), or from ./google-services.json for local builds.
// Without it the app still builds; only push notifications won't arrive.
const fs = require('fs');

module.exports = ({ config }) => {
  const file =
    process.env.GOOGLE_SERVICES_JSON ||
    (fs.existsSync('./google-services.json') ? './google-services.json' : undefined);
  if (file) {
    config.android = { ...config.android, googleServicesFile: file };
  }
  return config;
};
