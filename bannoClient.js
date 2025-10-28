const axios = require('axios');
require('dotenv').config();

/**
 * Banno API Client for Jack Henry Banking Services
 * Handles OAuth authentication and REST API calls for account management
 */

// Configuration from environment variables
const config = {
  apiBaseUrl: process.env.BANNO_API_BASE_URL || 'https://api.banno.com/a/consumer/api/v0',
  oauthTokenUrl: process.env.BANNO_OAUTH_TOKEN_URL || 'https://api.banno.com/oauth/token',
  clientId: process.env.BANNO_CLIENT_ID,
  clientSecret: process.env.BANNO_CLIENT_SECRET
};

// Cache for OAuth access token
let accessTokenCache = {
  token: null,
  expiresAt: 0
};

/**
 * Get OAuth 2.0 access token using client credentials flow
 */
async function getBannoAccessToken() {
  // Return cached token if still valid
  if (accessTokenCache.token && Date.now() < accessTokenCache.expiresAt) {
    console.log('Using cached Banno OAuth token');
    return accessTokenCache.token;
  }

  console.log('🔐 Requesting new Banno OAuth access token...');
  
  if (!config.clientId || !config.clientSecret) {
    throw new Error('Banno OAuth credentials not configured. Please set BANNO_CLIENT_ID and BANNO_CLIENT_SECRET in .env file');
  }

  // Try multiple potential OAuth token endpoints
  const tokenEndpoints = [
    config.oauthTokenUrl,
    `${config.apiBaseUrl}/oauth/token`,
    `${config.apiBaseUrl}/token`,
    'https://api.banno.com/oauth2/token',
    'https://api.banno.com/auth/token'
  ];

  for (const tokenUrl of tokenEndpoints) {
    try {
      console.log(`Trying OAuth endpoint: ${tokenUrl}`);
      
      const response = await axios.post(tokenUrl, 
        'grant_type=client_credentials', 
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`
          },
          timeout: 10000
        }
      );

      const { access_token, expires_in } = response.data;
      
      // Cache the token (subtract 30 seconds for safety buffer)
      accessTokenCache.token = access_token;
      accessTokenCache.expiresAt = Date.now() + ((expires_in - 30) * 1000);
      
      console.log('✅ Banno OAuth token acquired successfully');
      return access_token;
    } catch (error) {
      console.warn(`❌ OAuth endpoint ${tokenUrl} failed:`, error.response?.status || error.message);
      continue;
    }
  }

  throw new Error('Failed to obtain Banno OAuth access token from any endpoint');
}

/**
 * Make authenticated API request to Banno
 */
async function makeBannoApiRequest(endpoint, method = 'GET', data = null) {
  const accessToken = await getBannoAccessToken();
  
  const url = endpoint.startsWith('http') ? endpoint : `${config.apiBaseUrl}${endpoint}`;
  
  try {
    console.log(`🌐 Making Banno API request: ${method} ${url}`);
    
    const response = await axios({
      method,
      url,
      data,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: 30000
    });

    console.log('✅ Banno API request successful');
    return response.data;
  } catch (error) {
    console.error('❌ Banno API request failed:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', JSON.stringify(error.response.data, null, 2));
    }
    throw error;
  }
}

/**
 * Create a new customer using Banno API
 */
async function createBannoCustomer(customerData) {
  try {
    console.log('Creating customer via Banno API:', customerData);
    
    // Transform our data format to Banno API format
    const bannoCustomerData = {
      personalInformation: {
        firstName: customerData.firstName,
        lastName: customerData.lastName,
        taxId: customerData.taxId
      },
      addresses: [{
        addressType: 'PRIMARY',
        street1: customerData.address1,
        city: customerData.city,
        state: customerData.state,
        postalCode: customerData.zipCode
      }]
    };

    const response = await makeBannoApiRequest('/customers', 'POST', bannoCustomerData);
    
    console.log('Customer created with Banno API:', response.customerId || response.id);
    return { 
      custId: response.customerId || response.id, 
      bannoResponse: response 
    };
  } catch (error) {
    console.error('Error creating customer via Banno API:', error.message);
    throw error;
  }
}

/**
 * Create a new account using Banno API
 */
async function createBannoAccount(custId, accountData) {
  try {
    console.log('Creating account via Banno API for customer:', custId);
    
    // Transform our data format to Banno API format
    const bannoAccountData = {
      customerId: custId,
      accountType: accountData.accountType === 'D' ? 'CHECKING' : accountData.accountType,
      branchCode: accountData.branchCode,
      productCode: accountData.productCode
    };

    const response = await makeBannoApiRequest('/accounts', 'POST', bannoAccountData);
    
    console.log('Account created with Banno API:', response.accountId || response.id);
    return { 
      acctId: response.accountId || response.id, 
      bannoResponse: response 
    };
  } catch (error) {
    console.error('Error creating account via Banno API:', error.message);
    throw error;
  }
}

/**
 * Test Banno API connectivity
 */
async function testBannoConnection() {
  try {
    console.log('🧪 Testing Banno API connectivity...');
    
    // Try to get an access token first
    const token = await getBannoAccessToken();
    console.log('✅ OAuth token acquired successfully');
    
    // Try a simple API call (like getting API info or health)
    const endpoints = ['/', '/health', '/status', '/info', '/version'];
    
    for (const endpoint of endpoints) {
      try {
        const response = await makeBannoApiRequest(endpoint, 'GET');
        console.log(`✅ Banno API ${endpoint} responded successfully`);
        return { success: true, endpoint, response };
      } catch (error) {
        console.warn(`⚠️ Endpoint ${endpoint} failed:`, error.response?.status || error.message);
        continue;
      }
    }
    
    throw new Error('No Banno API endpoints responded successfully');
  } catch (error) {
    console.error('❌ Banno API connectivity test failed:', error.message);
    throw error;
  }
}

module.exports = {
  createBannoCustomer,
  createBannoAccount,
  testBannoConnection,
  makeBannoApiRequest,
  getBannoAccessToken,
  config
};