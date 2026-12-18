const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Group = require('./models/Group');

const p = (page, view, add, edit, del) => ({ page, view, add, edit, delete: del });

(async () => {
  await connectDB();
  await User.deleteMany({});
  await Group.deleteMany({});

  const managerGroup = await Group.create({
    name: 'Manager Group',
    description: 'Can manage products, customers and orders, but not delete',
    permissions: [
      p('dashboard', true, false, false, false),
      p('products', true, true, true, false),
      p('customers', true, true, true, false),
      p('orders', true, true, true, false),
      p('reports', true, false, false, false),
    ],
  });

  const staffGroup = await Group.create({
    name: 'Staff Group',
    description: 'View products, create orders',
    permissions: [
      p('dashboard', true, false, false, false),
      p('products', true, false, false, false),
      p('orders', true, true, false, false),
    ],
  });

  // create() one by one so the password hashing hook runs
  await User.create({ name: 'Admin User', email: 'admin@demo.com', password: 'Admin@123', role: 'admin' });
  await User.create({ name: 'Manager User', email: 'manager@demo.com', password: 'Manager@123', role: 'manager', group: managerGroup._id });
  await User.create({ name: 'Staff User', email: 'staff@demo.com', password: 'Staff@123', role: 'staff', group: staffGroup._id });

  console.log('Seed complete: 2 groups and 3 users created');
  await mongoose.disconnect();
})();