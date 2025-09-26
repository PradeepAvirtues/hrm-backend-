const express = require('express');
const { addAdminUser, getAdminUsers, updateAdminUser, deleteAdminUser } = require('../controllers/adminController');

const router = express.Router();

router.post('/', addAdminUser);
router.get('/', getAdminUsers);
router.put('/:id', updateAdminUser);
router.delete('/:id', deleteAdminUser);

module.exports = router;