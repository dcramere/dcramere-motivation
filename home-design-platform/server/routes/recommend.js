const express = require('express');
const { recommend, ROOM_PLANS } = require('../lib/recommender');

function buildRecommendRouter(getProducts) {
  const router = express.Router();

  router.get('/room-types', (req, res) => {
    res.json({ roomTypes: Object.keys(ROOM_PLANS) });
  });

  router.post('/', (req, res) => {
    const { budget, roomType, style, mustHaveCategories } = req.body || {};

    if (typeof budget !== 'number' || budget <= 0) {
      return res.status(400).json({ error: 'budget must be a positive number' });
    }
    if (!roomType || typeof roomType !== 'string') {
      return res.status(400).json({ error: 'roomType is required' });
    }

    const result = recommend(getProducts(), {
      budget,
      roomType,
      style: style || null,
      mustHaveCategories: Array.isArray(mustHaveCategories) ? mustHaveCategories : [],
    });

    res.json(result);
  });

  return router;
}

module.exports = { buildRecommendRouter };
