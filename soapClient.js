const axios = require('axios');
const xml2js = require('xml2js');
require('dotenv').config();

/**
 * SOAP Client for Jack Henry jXchange API
 * Handles authentication and API calls to create customers and accounts
 */

// Configuration from environment variables
const config = {
  dmzUrl: process.env.DMZ_URL || 'https://jxdmz.jackhenry.com/jxchange/2008/ServiceGateway/ServiceGateway.svc',
  instRtId: process.env.INST_RT_ID || '011001276',
  instEnv: process.env.INST_ENV || 'Ovation',
  consumerName: process.env.CONSUMER_NAME || 'TrialInTrades',
  consumerProd: process.env.CONSUMER_PROD || 'TrialInTrades',
  
  // OAuth 2.0 Configuration
  oauthClientId: process.env.OAUTH_CLIENT_ID,
  oauthClientSecret: process.env.OAUTH_CLIENT_SECRET,
  oauthTokenUrl: process.env.OAUTH_TOKEN_URL || 'https://jxdmz.jackhenry.com/oauth/token',
  
  // Legacy credentials (fallback)
  username: process.env.JX_USER || 'svc-sg-xa6ba4btba1aa@eisdmz.com',
  password: process.env.JX_PASS || 'd?3B#2GsvW-4Y5y~!V1jc6-E+R9hk-A87Ku~t5!CD+f89J?eg-'
};

// Cache for OAuth access token
let accessTokenCache = {
  token: null,
  expiresAt: 0
};

/**
 * Get OAuth 2.0 access token using client credentials flow
 */
async function getAccessToken() {
  // Return cached token if still valid
  if (accessTokenCache.token && Date.now() < accessTokenCache.expiresAt) {
    console.log('Using cached OAuth token');
    return accessTokenCache.token;
  }

  console.log('Requesting new OAuth access token...');
  
  if (!config.oauthClientId || !config.oauthClientSecret) {
    throw new Error('OAuth credentials not configured. Please set OAUTH_CLIENT_ID and OAUTH_CLIENT_SECRET in .env file');
  }

  try {
    const response = await axios.post(config.oauthTokenUrl, 
      'grant_type=client_credentials', 
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${config.oauthClientId}:${config.oauthClientSecret}`).toString('base64')}`
        }
      }
    );

    const { access_token, expires_in } = response.data;
    
    // Cache the token (subtract 30 seconds for safety buffer)
    accessTokenCache.token = access_token;
    accessTokenCache.expiresAt = Date.now() + ((expires_in - 30) * 1000);
    
    console.log('✅ OAuth token acquired successfully');
    return access_token;
  } catch (error) {
    console.error('❌ OAuth token request failed:', error.response?.data || error.message);
    throw new Error(`Failed to obtain OAuth access token: ${error.response?.data?.error_description || error.message}`);
  }
}

/**
 * Generate Authorization Bearer Token Header for OAuth authentication
 */
function generateOAuthSecurityHeader(accessToken) {
  // Try OAuth Bearer token in Authorization header instead of WS-Security
  return `
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
      <wsse:BinarySecurityToken ValueType="urn:ietf:params:oauth:token-type:access_token">${accessToken}</wsse:BinarySecurityToken>
    </wsse:Security>
  `.trim();
}

/**
 * Alternative: Use HTTP Authorization header instead of SOAP security header
 */
function getOAuthHeaders(accessToken) {
  return {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'text/xml; charset=utf-8',
    'SOAPAction': ''
  };
}

/**
 * Generate WS-Security UsernameToken for SOAP authentication (Legacy)
 */
function generateSecurityHeader(username, password) {
  return `
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd">
      <wsse:UsernameToken>
        <wsse:Username>${username}</wsse:Username>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText">${password}</wsse:Password>
      </wsse:UsernameToken>
    </wsse:Security>
  `.trim();
}

/**
 * Build SOAP envelope with OAuth authentication
 */
async function buildOAuthSoapEnvelope(body) {
  const accessToken = await getAccessToken();
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>
    ${generateOAuthSecurityHeader(accessToken)}
  </soapenv:Header>
  <soapenv:Body>
    ${body}
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Build SOAP envelope with legacy authentication (fallback)
 */
function buildSoapEnvelope(body, username, password) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>
    ${generateSecurityHeader(username, password)}
  </soapenv:Header>
  <soapenv:Body>
    ${body}
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Generate CustAdd SOAP body
 */
function buildCustAddRequest(customerData) {
  const { firstName, lastName, taxId, address1, city, state, zipCode } = customerData;
  
  return `<CustAdd xmlns="http://jackhenry.com/jxchange/TPG/2008">
  <MsgRqHdr>
    <jXchangeHdr>
      <InstRtId>${config.instRtId}</InstRtId>
      <InstEnv>${config.instEnv}</InstEnv>
      <ValidConsmName>${config.consumerName}</ValidConsmName>
      <ValidConsmProd>${config.consumerProd}</ValidConsmProd>
    </jXchangeHdr>
  </MsgRqHdr>
  <CustRec>
    <CustType>Person</CustType>
    <TaxId>${taxId}</TaxId>
    <PersonName>
      <FirstName>${firstName}</FirstName>
      <LastName>${lastName}</LastName>
    </PersonName>
    <AddrArray>
      <AddrRec>
        <AddrType>Primary</AddrType>
        <Addr1>${address1}</Addr1>
        <City>${city}</City>
        <StateProv>${state}</StateProv>
        <PostalCode>${zipCode}</PostalCode>
      </AddrRec>
    </AddrArray>
  </CustRec>
</CustAdd>`;
}

/**
 * Generate AcctAdd SOAP body
 */
function buildAcctAddRequest(custId, accountData) {
  const { accountType, branchCode, productCode, accountClassificationCode } = accountData;
  
  return `<AcctAdd xmlns="http://jackhenry.com/jxchange/TPG/2008">
  <MsgRqHdr>
    <jXchangeHdr>
      <InstRtId>${config.instRtId}</InstRtId>
      <InstEnv>${config.instEnv}</InstEnv>
      <ValidConsmName>${config.consumerName}</ValidConsmName>
      <ValidConsmProd>${config.consumerProd}</ValidConsmProd>
    </jXchangeHdr>
  </MsgRqHdr>
  <AccountId>
    <AcctType>${accountType}</AcctType>
  </AccountId>
  <DepAdd>
    <DepInfoRec>
      <BrCode>${branchCode}</BrCode>
      <ProdCode>${productCode}</ProdCode>
      <AcctClsfCode>${accountClassificationCode}</AcctClsfCode>
      <CustId>${custId}</CustId>
    </DepInfoRec>
  </DepAdd>
</AcctAdd>`;
}

/**
 * Send SOAP request to jXchange API with OAuth authentication
 */
async function sendOAuthSoapRequest(soapBody) {
  try {
    const envelope = await buildOAuthSoapEnvelope(soapBody);
    
    console.log('🔐 Sending SOAP request with OAuth authentication...');
    const response = await axios.post(config.dmzUrl, envelope, {
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': ''
      }
    });

    console.log('✅ SOAP request successful');
    return response.data;
  } catch (error) {
    console.error('❌ OAuth SOAP Request Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
    throw error;
  }
}

/**
 * Send SOAP request to jXchange API with legacy authentication (fallback)
 */
async function sendSoapRequest(soapBody) {
  try {
    const envelope = buildSoapEnvelope(soapBody, config.username, config.password);
    
    console.log('🔐 Sending SOAP request with legacy authentication...');
    const response = await axios.post(config.dmzUrl, envelope, {
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': ''
      }
    });

    return response.data;
  } catch (error) {
    console.error('❌ Legacy SOAP Request Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
    throw error;
  }
}

/**
 * Send SOAP request with automatic OAuth/Legacy fallback
 */
async function sendSoapRequestWithFallback(soapBody) {
  // Try OAuth first if credentials are available
  if (config.oauthClientId && config.oauthClientSecret) {
    try {
      console.log('🚀 Attempting OAuth authentication...');
      return await sendOAuthSoapRequest(soapBody);
    } catch (error) {
      console.warn('⚠️ OAuth failed, trying legacy authentication...');
      console.error('OAuth Error:', error.message);
      
      // If OAuth fails, try legacy authentication as fallback
      return await sendSoapRequest(soapBody);
    }
  } else {
    // No OAuth credentials configured, use legacy
    console.log('🔄 Using legacy authentication (no OAuth credentials)');
    return await sendSoapRequest(soapBody);
  }
}

/**
 * Parse SOAP response to extract data
 */
async function parseSoapResponse(soapXml) {
  try {
    const parser = new xml2js.Parser({
      explicitArray: false,
      ignoreAttrs: false,
      explicitRoot: false
    });
    
    const result = await parser.parseStringPromise(soapXml);
    return result;
  } catch (error) {
    console.error('XML Parse Error:', error.message);
    throw error;
  }
}

/**
 * Extract customer ID from response
 */
function extractCustId(responseData) {
  try {
    const body = responseData['soap:Envelope']['soap:Body'];
    const custAddResponse = body.CustAddResponse || body.CustAddRs || body.$;
    const custId = custAddResponse?.CustId?._ || custAddResponse?.CustId || 
                   custAddResponse?.MsgRsHdr?.CustId;
    return custId;
  } catch (error) {
    console.error('Error extracting CustId:', error.message);
    return null;
  }
}

/**
 * Extract account ID from response
 */
function extractAcctId(responseData) {
  try {
    const body = responseData['soap:Envelope']['soap:Body'];
    const acctAddResponse = body.AcctAddResponse || body.AcctAddRs || body.$;
    const acctId = acctAddResponse?.AcctId?._ || acctAddResponse?.AcctId ||
                   acctAddResponse?.MsgRsHdr?.AcctId;
    return acctId;
  } catch (error) {
    console.error('Error extracting AcctId:', error.message);
    return null;
  }
}

/**
 * Create a new customer
 */
async function createCustomer(customerData) {
  try {
    console.log('Creating customer:', customerData);
    const soapBody = buildCustAddRequest(customerData);
    const response = await sendSoapRequestWithFallback(soapBody);
    const parsed = await parseSoapResponse(response);
    const custId = extractCustId(parsed);
    
    console.log('Customer created with ID:', custId);
    return { custId, parsedResponse: parsed };
  } catch (error) {
    console.error('Error creating customer:', error.message);
    throw error;
  }
}

/**
 * Create a new account for a customer
 */
async function createAccount(custId, accountData) {
  try {
    console.log('Creating account for customer:', custId);
    const soapBody = buildAcctAddRequest(custId, accountData);
    const response = await sendSoapRequestWithFallback(soapBody);
    const parsed = await parseSoapResponse(response);
    const acctId = extractAcctId(parsed);
    
    console.log('Account created with ID:', acctId);
    return { acctId, parsedResponse: parsed };
  } catch (error) {
    console.error('Error creating account:', error.message);
    throw error;
  }
}

module.exports = {
  createCustomer,
  createAccount,
  config,
  extractCustId,
  extractAcctId
};

