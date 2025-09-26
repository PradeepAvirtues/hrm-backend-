const express = require('express');
const { addEmployee, getEmployees, updateEmployee, deleteEmployee, getEmployeeProfile, submitEmployeeFace, approveFace, rejectFace } = require('../controllers/employeeController');
const { protect, adminProtect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', addEmployee);
router.get('/', getEmployees);
router.put('/:id', updateEmployee);
router.delete('/:id', deleteEmployee);
router.post('/:id/face-data', protect, submitEmployeeFace);
router.put('/:id/approve-face', adminProtect, approveFace);
router.put('/:id/reject-face', adminProtect, rejectFace);
router.get('/profile', protect, getEmployeeProfile);

module.exports = router;