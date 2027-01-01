const path = require('path');
const projectRoot = path.dirname(require.resolve('./app.json'));

require('@expo/env').load(projectRoot, { silent: true });

module.exports = ({ config }) => {
  const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

  return {
    ...config,
    android: {
      ...config.android,
      ...(googleMapsApiKey
        ? {
            config: {
              ...config.android?.config,
              googleMaps: { apiKey: googleMapsApiKey },
            },
          }
        : {}),
    },
    plugins: [...(config.plugins ?? []), './plugins/with-worklets-stable-api'],
  };
};
