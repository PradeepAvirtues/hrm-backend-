const pool = require('../config/db');
const { formatInTimeZone } = require('date-fns-tz');
// @desc    Mark employee attendance (check-in/check-out)
// @route   POST /api/attendance
// @access  Private (Employee only)
exports.markAttendance = async (req, res) => {
  const { employee_id, status, latitude, longitude } = req.body;

  if (!employee_id || !status) {
    return res.status(400).json({ message: 'Please provide employee ID and status' });
  }

 const date = formatInTimeZone(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');

  try {
    const [result] = await pool.query(
      'INSERT INTO attendance (employee_id, status, latitude, longitude, date) VALUES (?, ?, ?, ?, ?)',
      [employee_id, status, latitude || null, longitude || null, date]
    );

    res.status(201).json({
      message: 'Attendance marked successfully',
      attendanceId: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get attendance records for an employee or all employees
// @route   GET /api/attendance
// @access  Private (Admin/Employee)
exports.getAttendance = async (req, res) => {
  const { employee_id, date } = req.query;

  let query = 'SELECT a.id, a.employee_id, e.name as employee_name, a.status, a.latitude, a.longitude, a.timestamp, a.date FROM attendance a JOIN employees e ON a.employee_id = e.id';
  const queryParams = [];
  const conditions = [];

  if (employee_id) {
    conditions.push('a.employee_id = ?');
    queryParams.push(employee_id);
  }

  if (date) {
    conditions.push('a.date = ?');
    queryParams.push(date);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY a.timestamp DESC';

  try {
    const [rows] = await pool.query(query, queryParams);
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get today's attendance records
// @route   GET /api/attendance/today
// @access  Private (Admin/Employee)
exports.getTodayAttendance = async (req, res) => {
   const today = formatInTimeZone(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
  req.query.date = today; // Set date for getAttendance
  return exports.getAttendance(req, res);
};