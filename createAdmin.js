const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

const createAdmin = async () => {
  const adminData = {
     username: 'admin',
     name: 'Admin User',
     password: 'admin123', // Change this to a strong password in production
    email: 'admin@example.com'
  };

  try {
    const response = await axios.post(`http://localhost:${process.env.PORT || 5000}/api/admin`, adminData);
    console.log('Admin user created successfully:', response.data);
  } catch (error) {
    console.error('Error creating admin user:', error.response ? error.response.data : error.message);
  }
};

createAdmin();