const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// @desc    Add a new admin user
// @route   POST /api/admin-users
// @access  Private (Super Admin only)
exports.addAdminUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please enter all required fields: name, email, password' });
  }

  try {
    let [rows] = await pool.query('SELECT * FROM admin_users WHERE email = ?', [email]);
    if (rows.length > 0) {
      return res.status(400).json({ message: 'Admin user with that email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO admin_users (name, email, password) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    );

    res.status(201).json({
      message: 'Admin user added successfully',
      adminId: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all admin users
// @route   GET /api/admin-users
// @access  Private (Super Admin only)
exports.getAdminUsers = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, created_at, is_active FROM admin_users');
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update an admin user
// @route   PUT /api/admin-users/:id
// @access  Private (Super Admin only)
exports.updateAdminUser = async (req, res) => {
  const { id } = req.params;
  const { name, email, password, is_active } = req.body;

  try {
    let updateFields = [];
    let updateValues = [];

    if (name) { updateFields.push('name = ?'); updateValues.push(name); }
    if (email) { updateFields.push('email = ?'); updateValues.push(email); }
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      updateFields.push('password = ?'); updateValues.push(hashedPassword);
    }
    if (typeof is_active === 'boolean') { updateFields.push('is_active = ?'); updateValues.push(is_active); }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const query = `UPDATE admin_users SET ${updateFields.join(', ')} WHERE id = ?`;
    updateValues.push(id);

    const [result] = await pool.query(query, updateValues);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    res.status(200).json({ message: 'Admin user updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete an admin user
// @route   DELETE /api/admin-users/:id
// @access  Private (Super Admin only)
exports.deleteAdminUser = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query('DELETE FROM admin_users WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    res.status(200).json({ message: 'Admin user deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};