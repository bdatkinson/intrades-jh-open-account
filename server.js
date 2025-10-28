const express = require('express');
const path = require('path');
const { createCustomer, createAccount } = require('./soapClient');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Routes

// Home page - Show account opening form
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Open Account endpoint
app.post('/api/open-account', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      taxId,
      address1,
      city,
      state,
      zipCode,
      accountType,
      branchCode,
      productCode
    } = req.body;

    // Validation
    if (!firstName || !lastName || !taxId || !address1 || !city || !state || !zipCode) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields. Please fill in all customer information.'
      });
    }

    // Create customer
    console.log('Step 1: Creating customer...');
    const customerResult = await createCustomer({
      firstName,
      lastName,
      taxId,
      address1,
      city,
      state,
      zipCode
    });

    if (!customerResult.custId) {
      return res.status(400).json({
        success: false,
        error: 'Failed to create customer. Please check the logs for details.'
      });
    }

    // Create account with default values if not provided
    const accountData = {
      accountType: accountType || 'D', // D = Deposit
      branchCode: branchCode || '001',
      productCode: productCode || 'DDA', // DDA = Demand Deposit Account (Checking)
      accountClassificationCode: 'I' // I = Individual
    };

    console.log('Step 2: Creating account...');
    const accountResult = await createAccount(customerResult.custId, accountData);

    if (!accountResult.acctId) {
      return res.status(200).json({
        success: true,
        message: 'Customer created but account creation failed',
        customerId: customerResult.custId,
        accountId: null,
        warning: 'Account was not created. Please check the logs.'
      });
    }

    // Success response
    res.json({
      success: true,
      message: 'Account opened successfully!',
      customerId: customerResult.custId,
      accountId: accountResult.acctId,
      accountType: accountData.accountType,
      branchCode: accountData.branchCode,
      productCode: accountData.productCode
    });

  } catch (error) {
    console.error('Error opening account:', error);
    res.status(500).json({
      success: false,
      error: 'An error occurred while opening the account.',
      details: error.message
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.INST_ENV || 'Not configured'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Jack Henry Open Account App`);
  console.log(`📍 Server running on http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.INST_ENV || 'Not configured'}`);
  console.log(`\n✅ Ready to open accounts!\n`);
});

// Handle errors
process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

