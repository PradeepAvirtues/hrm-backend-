const jwt = require('jsonwebtoken');
const pool = require('../config/db'); // Assuming your db connection is here

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get employee from the token
      const [rows] = await pool.query('SELECT id, name, email, username, phone, department, position, hire_date, face_id, approval_status, photo_base64, face_descriptor FROM employees WHERE id = ?', [decoded.id]);

      if (rows.length === 0) {
        return res.status(401).json({ message: 'Not authorized, employee not found' });
      }

      req.employee = rows[0];
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

const adminProtect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get admin from the token
      const [rows] = await pool.query('SELECT id, name, email FROM admin_users WHERE id = ?', [decoded.id]);

      if (rows.length === 0) {
        return res.status(401).json({ message: 'Not authorized, admin not found' });
      }

      req.admin = rows[0];
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

module.exports = { protect, adminProtect };