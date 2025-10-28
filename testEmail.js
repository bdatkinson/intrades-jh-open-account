const { sendTestEmail, initializeTransporter, verifyEmailConfig } = require('./emailService');
require('dotenv').config();

/**
 * Test email functionality
 */
async function testEmailService() {
  console.log('🧪 Starting email service test...\n');

  try {
    // Initialize email service
    console.log('1. Initializing email service...');
    const initialized = initializeTransporter();
    if (!initialized) {
      throw new Error('Failed to initialize email service');
    }

    // Verify configuration
    console.log('2. Verifying email configuration...');
    const verified = await verifyEmailConfig();
    if (!verified) {
      throw new Error('Email configuration verification failed');
    }

    // Send test email
    console.log('3. Sending test email to benjamin.atkinson@gmail.com...');
    const result = await sendTestEmail('benjamin.atkinson@gmail.com');
    
    console.log('\n✅ Email service test completed successfully!');
    console.log('📧 Test email sent with message ID:', result.messageId);
    console.log('\n📋 Next steps:');
    console.log('1. Check benjamin.atkinson@gmail.com for the test email');
    console.log('2. Update EMAIL_USER and EMAIL_PASS in .env with valid credentials');
    console.log('3. The email service is ready for account opening notifications');

  } catch (error) {
    console.error('\n❌ Email service test failed:', error.message);
    console.error('\n📋 Troubleshooting tips:');
    console.error('1. Update .env file with valid email credentials');
    console.error('2. For Gmail, use an App Password instead of your regular password');
    console.error('3. Enable 2-factor authentication and generate an App Password');
    console.error('4. Ensure EMAIL_HOST, EMAIL_PORT are correctly configured');
  }
}

// Run the test
if (require.main === module) {
  testEmailService();
}

module.exports = { testEmailService };