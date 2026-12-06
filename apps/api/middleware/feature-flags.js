const featureFlags = {
  apiV2: process.env.FEATURE_FLAG_API_V2 === 'true',
  realtimeUpdates: process.env.FEATURE_FLAG_REALTIME_UPDATES === 'true',
  advancedSearch: process.env.FEATURE_FLAG_ADVANCED_SEARCH === 'true',
  graphQL: process.env.FEATURE_FLAG_GRAPHQL === 'true',
  apiDocs: process.env.API_DOCS_ENABLED === 'true'
};

const checkFeatureFlag = (feature) => {
  return featureFlags[feature];
};

module.exports = { featureFlags, checkFeatureFlag };