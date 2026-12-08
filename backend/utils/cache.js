const NodeCache = require('node-cache');

// Shared in-memory cache with 60-second TTL for doctor listings
const cache = new NodeCache({ stdTTL: 60 });

const CACHE_KEYS = {
  DOCTORS_ALL: 'doctors:all',
};

module.exports = { cache, CACHE_KEYS };
