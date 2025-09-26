const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Helper function to generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });
};

// @desc    Register a new employee (for admin to create employee accounts)
// @route   POST /api/auth/register-employee
// @access  Private (Admin only)
exports.registerEmployee = async (req, res) => {
  const { name, email, password, username } = req.body; // Destructure username from req.body

  try {
    console.log(`Register Employee: Received request for email: ${email}`);

    // Check if employee already exists
    let [rows] = await pool.query('SELECT * FROM employees WHERE email = ?', [email]);
    console.log('Register Employee: Select query result for email ', email, ':', rows);
    if (rows.length > 0) {
      console.log('Register Employee: Employee with email ', email, ' already exists before insert attempt.');
      return res.status(400).json({ message: 'Employee with that email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO employees (name, email, password, username) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, username]
    );
    console.log('Register Employee: Insert query result for email ', email, ':', result);

    res.status(201).json({
      message: 'Employee registered successfully',
      employeeId: result.insertId,
    });
    console.log('Register Employee: Successfully registered employee with email:', email);
  } catch (error) {
    console.error('Register Employee: Error for email ', email, ':', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Auth employee & get token
// @route   POST /api/auth/employee-login
// @access  Public
exports.employeeLogin = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM employees WHERE email = ?', [email]);
    const employee = rows[0];

    if (employee && (await bcrypt.compare(password, employee.password))) {
      res.json({
        id: employee.id,
        name: employee.name,
        email: employee.email,
        token: generateToken(employee.id),
      });
    } else {
      res.status(400).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Auth admin & get token
// @route   POST /api/auth/admin-login
// @access  Public
exports.adminLogin = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM admin_users WHERE email = ?', [email]);
    const admin = rows[0];

    if (admin && (await bcrypt.compare(password, admin.password))) {
      res.json({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        token: generateToken(admin.id),
      });
    } else {
      res.status(400).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Register a new admin user
// @route   POST /api/auth/register-admin
// @access  Private (for initial setup or existing admin to create new admin)
exports.registerAdmin = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    let [rows] = await pool.query('SELECT * FROM admin_users WHERE email = ?', [email]);
    if (rows.length > 0) {
      return res.status(400).json({ message: 'Admin with that email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO admin_users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    );

    res.status(201).json({
      message: 'Admin registered successfully',
      adminId: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};