export const fetchLiveIncidents = async (locations = []) => {
  // Placeholder SpotCrime RSS hook disabled — live municipal OpenData feeds are queried via crime_service.mjs
  return Array.isArray(locations) ? [] : [];
};
