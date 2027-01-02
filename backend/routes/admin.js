const express = require('express');
const AuditLog = require('../models/AuditLog');
const { requireAuth, requireRole } = require('../middleware/auth');
const { listUsers, updateUserRole } = require('../controllers/adminUsersController');
const { updateUserStatus } = require('../controllers/userStatusController');
const { listContributions, updateContribution, reviewRevision } = require('../controllers/adminContributionsController');
const { listInquiries, updateInquiry } = require('../controllers/adminInquiriesController');
const { listAuditLogs } = require('../controllers/adminAuditLogsController');
const router = express.Router();

router.get('/users', requireAuth, requireRole('admin'), listUsers);
router.patch('/users/:id/role', requireAuth, requireRole('admin'), updateUserRole);
router.patch('/users/:id/status', requireAuth, requireRole('admin'), updateUserStatus);
router.get('/contributions', requireAuth, requireRole('admin'), listContributions);
router.patch('/contributions/:id', requireAuth, requireRole('admin'), updateContribution);
router.patch('/contributions/:id/revision', requireAuth, requireRole('admin'), reviewRevision);
router.get('/inquiries', requireAuth, requireRole('admin'), listInquiries);
router.patch('/inquiries/:id', requireAuth, requireRole('admin'), updateInquiry);
router.get('/audit-logs', requireAuth, requireRole('admin'), listAuditLogs);

module.exports = router;

