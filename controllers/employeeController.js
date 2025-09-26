const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// @desc    Submit employee face data
// @route   POST /api/employees/:id/face-data
// @access  Private (Employee only)
exports.submitEmployeeFace = async (req, res) => {
  const { id } = req.params;
  const { faceDescriptor, photoBase64 } = req.body;

  if (!faceDescriptor || !photoBase64) {
    return res.status(400).json({ message: 'Please provide faceDescriptor and photoBase64' });
  }

  try {
    // Store faceDescriptor as JSON string and photoBase64
    const [result] = await pool.query(
      'UPDATE employees SET face_descriptor = ?, photo_base64 = ?, approval_status = ? WHERE id = ?',
      [JSON.stringify(faceDescriptor), photoBase64, 'admin-pending', id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Face data submitted for approval' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get employee profile
// @route   GET /api/employees/profile
// @access  Private (Employee only)
exports.getEmployeeProfile = async (req, res) => {
  try {
    // The employee object is attached to the request by the protect middleware
    const employee = req.employee;

    if (employee) {
      // Exclude sensitive information like password
      const { password, ...employeeData } = employee;
      res.status(200).json(employeeData);
    } else {
      res.status(404).json({ message: 'Employee not found' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add a new employee
// @route   POST /api/employees
// @access  Private (Admin only)
exports.addEmployee = async (req, res) => {
  const { name, email, password, username, phone, department, position, hireDate, face_id } = req.body;

  if (!name || !email || !password || !username) {
    return res.status(400).json({ message: 'Please enter all required fields: name, email, password, username' });
  }

  try {
    let [rows] = await pool.query('SELECT * FROM employees WHERE email = ?', [email]);
    if (rows.length > 0) {
      return res.status(400).json({ message: 'Employee with that email already exists' });
    }

    [rows] = await pool.query('SELECT * FROM employees WHERE username = ?', [username]);
    if (rows.length > 0) {
      return res.status(400).json({ message: 'Employee with that username already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      'INSERT INTO employees (name, email, password, username, phone, department, position, hire_date, face_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, email, hashedPassword, username, phone || null, department || null, position || null, hireDate || null, face_id || null]
    );

    res.status(201).json({
      message: 'Employee added successfully',
      employeeId: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private (Admin only)
exports.getEmployees = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, username, phone, department, position, hire_date, face_id, created_at, is_active, photo_base64, approval_status,face_descriptor FROM employees');
    res.status(200).json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update an employee
// @route   PUT /api/employees/:id
// @access  Private (Admin only)
exports.updateEmployee = async (req, res) => {
  const { id } = req.params; // This `id` is for existing employees
  const { name, email, password, username, phone, department, position, hireDate, face_id, is_active, authUid } = req.body; // authUid for newly registered employees

  try {
    let updateFields = [];
    let updateValues = [];

    if (name) { updateFields.push('name = ?'); updateValues.push(name); }
    if (email) { updateFields.push('email = ?'); updateValues.push(email); }
    if (username) { updateFields.push('username = ?'); updateValues.push(username); }
    if (phone) { updateFields.push('phone = ?'); updateValues.push(phone); }
    if (department) { updateFields.push('department = ?'); updateValues.push(department); }
    if (position) { updateFields.push('position = ?'); updateValues.push(position); }
    if (hireDate) { updateFields.push('hire_date = ?'); updateValues.push(hireDate); }
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      updateFields.push('password = ?'); updateValues.push(hashedPassword);
    }
    if (face_id) { updateFields.push('face_id = ?'); updateValues.push(face_id); }
    if (typeof is_active === 'boolean' || is_active === 0 || is_active === 1) { updateFields.push('is_active = ?'); updateValues.push(is_active); }
    if (authUid) { updateFields.push('auth_uid = ?'); updateValues.push(authUid); }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    let query;
    let whereValue;

    // Determine the identifier to use for the WHERE clause
    // Prioritize 'id' if available and not 'undefined' string, otherwise use 'authUid'
    if (id && id !== 'undefined') {
      query = `UPDATE employees SET ${updateFields.join(', ')} WHERE id = ?`;
      whereValue = id;
    } else if (authUid) {
      query = `UPDATE employees SET ${updateFields.join(', ')} WHERE auth_uid = ?`;
      whereValue = authUid;
    } else {
      return res.status(400).json({ message: 'Employee ID or Auth UID is required for update' });
    }

    updateValues.push(whereValue);

    const [result] = await pool.query(query, updateValues);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Employee updated successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete an employee
// @route   DELETE /api/employees/:id
// @access  Private (Admin only)
exports.deleteEmployee = async (req, res) => {
  const { id } = req.params;

  try {
    // Begin a transaction
    await pool.query('START TRANSACTION');

    // First delete all attendance records for this employee
    const [attendanceResult] = await pool.query('DELETE FROM attendance WHERE employee_id = ?', [id]);
    console.log(`Deleted ${attendanceResult.affectedRows} attendance records for employee ${id}`);

    // Then delete the employee
    const [result] = await pool.query('DELETE FROM employees WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      // Rollback if employee not found
      await pool.query('ROLLBACK');
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Commit the transaction
    await pool.query('COMMIT');
    res.status(200).json({ message: 'Employee and related attendance records deleted successfully' });
  } catch (error) {
    // Rollback on error
    await pool.query('ROLLBACK');
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Approve employee face data
// @route   PUT /api/employees/:id/approve-face
// @access  Private (Admin only)
exports.approveFace = async (req, res) => {
  const { id } = req.params;

  try {
    // Get the photo_base64 from the employee record
    const [employee] = await pool.query(
      'SELECT photo_base64 FROM employees WHERE id = ?',
      [id]
    );

    if (employee.length === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Update approval status and set the photo_base64 as the profile photo
    const [result] = await pool.query(
      'UPDATE employees SET approval_status = ?, photo_base64 = ? WHERE id = ?',
      ['approved', employee[0].photo_base64, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Employee face approved successfully and set as profile photo' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Reject employee face data
// @route   PUT /api/employees/:id/reject-face
// @access  Private (Admin only)
exports.rejectFace = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query(
      'UPDATE employees SET approval_status = ?, face_descriptor = NULL, photo_base64 = NULL WHERE id = ?',
      ['rejected', id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.status(200).json({ message: 'Employee face rejected successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};