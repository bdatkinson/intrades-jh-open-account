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
  username: process.env.JX_USER || 'svc-sg-xa6ba4btba1aa@eisdmz.com',
  password: process.env.JX_PASS || 'd?3B#2GsvW-4Y5y~!V1jc6-E+R9hk-A87Ku~t5!CD+f89J?eg-'
};

/**
 * Generate WS-Security UsernameToken for SOAP authentication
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
 * Build SOAP envelope with authentication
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
 * Send SOAP request to jXchange API
 */
async function sendSoapRequest(soapBody) {
  try {
    const envelope = buildSoapEnvelope(soapBody, config.username, config.password);
    
    const response = await axios.post(config.dmzUrl, envelope, {
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': ''
      }
    });

    return response.data;
  } catch (error) {
    console.error('SOAP Request Error:', error.message);
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', error.response.data);
    }
    throw error;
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
    const response = await sendSoapRequest(soapBody);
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
    const response = await sendSoapRequest(soapBody);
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

