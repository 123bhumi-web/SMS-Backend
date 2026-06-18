import { connectDB } from '../config/db.js';

const validateFields = (data) => {
  const errors = {};
  const { user_email, plan_name, start_date, end_date, monthly_cost, status } = data;

  if (!user_email) {
    errors.user_email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user_email)) {
    errors.user_email = 'Invalid email format';
  }

  if (!plan_name || plan_name.trim() === '') {
    errors.plan_name = 'Plan name is required';
  }

  if (!start_date) {
    errors.start_date = 'Start date is required';
  } else if (isNaN(Date.parse(start_date))) {
    errors.start_date = 'Start date must be a valid date';
  }

  if (!end_date) {
    errors.end_date = 'End date is required';
  } else if (isNaN(Date.parse(end_date))) {
    errors.end_date = 'End date must be a valid date';
  }

  if (start_date && end_date && new Date(end_date) < new Date(start_date)) {
    errors.end_date = 'End date must be on or after start date';
  }

  if (monthly_cost === undefined || monthly_cost === null || monthly_cost === '') {
    errors.monthly_cost = 'Monthly cost is required';
  } else {
    const cost = Number(monthly_cost);
    if (isNaN(cost)) {
      errors.monthly_cost = 'Monthly cost must be a number';
    } else if (cost < 0) {
      errors.monthly_cost = 'Monthly cost cannot be negative';
    }
  }

  const validStatuses = ['Active', 'Expired', 'Cancelled'];
  if (!status) {
    errors.status = 'Status is required';
  } else if (!validStatuses.includes(status)) {
    errors.status = `Status must be one of: ${validStatuses.join(', ')}`;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// GET all
export const getSubscriptions = async (req, res) => {
  try {
    const db = await connectDB();
    const [rows] = await db.query('SELECT * FROM subscriptions ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to retrieve subscriptions' });
  }
};

// GET single
export const getSubscriptionById = async (req, res) => {
  const { id } = req.params;
  try {
    const db = await connectDB();
    const [rows] = await db.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to retrieve subscription' });
  }
};

// POST create
export const createSubscription = async (req, res) => {
  const validation = validateFields(req.body);
  if (!validation.isValid) {
    return res.status(400).json({ errors: validation.errors });
  }

  const { user_email, plan_name, start_date, end_date, monthly_cost, status } = req.body;

  try {
    const db = await connectDB();
    const [result] = await db.query(
      `INSERT INTO subscriptions (user_email, plan_name, start_date, end_date, monthly_cost, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [user_email, plan_name, start_date, end_date, Number(monthly_cost), status]
    );
    const [rows] = await db.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create subscription' });
  }
};

// PUT update
export const updateSubscription = async (req, res) => {
  const { id } = req.params;
  const validation = validateFields(req.body);
  if (!validation.isValid) {
    return res.status(400).json({ errors: validation.errors });
  }

  const { user_email, plan_name, start_date, end_date, monthly_cost, status } = req.body;

  try {
    const db = await connectDB();
    const [rows] = await db.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    await db.query(
      `UPDATE subscriptions
       SET user_email = ?, plan_name = ?, start_date = ?, end_date = ?, monthly_cost = ?, status = ?
       WHERE subscription_id = ?`,
      [user_email, plan_name, start_date, end_date, Number(monthly_cost), status, id]
    );

    const [updatedRows] = await db.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [id]);
    res.json(updatedRows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update subscription' });
  }
};

// DELETE
export const deleteSubscription = async (req, res) => {
  const { id } = req.params;
  try {
    const db = await connectDB();
    const [rows] = await db.query('SELECT * FROM subscriptions WHERE subscription_id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    await db.query('DELETE FROM subscriptions WHERE subscription_id = ?', [id]);
    res.json({ message: 'Subscription deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete subscription' });
  }
};