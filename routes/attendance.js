const express = require('express');
const { markAttendance, getAttendance, getTodayAttendance } = require('../controllers/attendanceController');

const router = express.Router();

router.post('/', markAttendance);
router.get('/', getAttendance);
router.get('/today', getTodayAttendance);

module.exports = router;