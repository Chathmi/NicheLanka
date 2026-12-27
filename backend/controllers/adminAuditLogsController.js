const AuditLog = require('../models/AuditLog');

async function listAuditLogs(req, res, next) {
  try {
    let filter = {};
    if (req.query.action) {
      filter.action = req.query.action;
    }
    if (req.query.entityType) {
      filter.entityType = req.query.entityType;
    }

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);

    const safeLogs = logs.map(function (log) {
      return {
        id: log._id.toString(),
        actor: log.actor.toString(),
        actorName: log.actorName,
        action: log.action,
        entityType: log.entityType,
        entityId: log.entityId.toString(),
        metadata: log.metadata,
        createdAt: log.createdAt,
      };
    });

    res.status(200);
    res.json({
      success: true,
      data: {
        logs: safeLogs,
      },
    });
  }
  catch (error) {
    next(error);
  }
}

module.exports = { listAuditLogs };