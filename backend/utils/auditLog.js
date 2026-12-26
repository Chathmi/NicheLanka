const AuditLog = require('../models/AuditLog');

async function writeAuditLog(req, action, entityType, entityId, metadata) { 
  await AuditLog.create(
    {
      actor: req.user.id,
      actorName: req.user.name,
      action: action,
      entityType: entityType,
      entityId: entityId,
     metadata: metadata, 
    }
  );
}

module.exports = { writeAuditLog };