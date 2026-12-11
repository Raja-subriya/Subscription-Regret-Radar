const mongoose = require('mongoose');
const Subscription = require('../models/Subscription');
const { calculateRegretRisk } = require('../utils/riskCalculator');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function attachRisk(doc) {
  const plain = doc.toObject ? doc.toObject() : { ...doc };
  return {
    ...plain,
    regretRisk: calculateRegretRisk(plain)
  };
}

// GET /api/subscriptions
async function getSubscriptions(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.planType) {
      filter.planType = req.query.planType;
    }

    const items = await Subscription.find(filter).sort({ createdAt: -1 });
    const enriched = items.map(attachRisk);

    const summary = enriched.reduce(
      (acc, item) => {
        if (item.status === 'active') {
          acc.activeCount += 1;
          acc.activeMonthlySpend += Number(item.monthlyCost) || 0;
          if (item.regretRisk.level === 'High') {
            acc.highRiskCount += 1;
          }
        }
        return acc;
      },
      { activeCount: 0, highRiskCount: 0, activeMonthlySpend: 0 }
    );

    res.status(200).json({
      count: enriched.length,
      summary,
      data: enriched
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/subscriptions/:id
async function getSubscriptionById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subscription ID format' });
    }

    const item = await Subscription.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.status(200).json({ data: attachRisk(item) });
  } catch (err) {
    next(err);
  }
}

// POST /api/subscriptions
async function createSubscription(req, res, next) {
  try {
    const created = await Subscription.create(req.body);
    res.status(201).json({
      message: 'Subscription created successfully',
      data: attachRisk(created)
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/subscriptions/:id
async function updateSubscription(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subscription ID format' });
    }

    const updated = await Subscription.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.status(200).json({
      message: 'Subscription updated successfully',
      data: attachRisk(updated)
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/subscriptions/:id
async function deleteSubscription(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid subscription ID format' });
    }

    const deleted = await Subscription.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.status(200).json({
      message: 'Subscription deleted successfully',
      id: deleted._id
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSubscriptions,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  deleteSubscription
};