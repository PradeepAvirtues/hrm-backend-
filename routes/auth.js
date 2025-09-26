const express = require('express');
const { registerEmployee, employeeLogin, adminLogin, registerAdmin } = require('../controllers/authController');

const router = express.Router();

router.post('/register-employee', registerEmployee);
router.post('/employee-login', employeeLogin);
router.post('/admin-login', adminLogin);
router.post('/register-admin', registerAdmin);

module.exports = router;