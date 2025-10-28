# Jack Henry Open Account - Web Application

A simple web application that allows third-party apps to open bank accounts for customers using the Jack Henry jXchange API via Core-Direct.

## 🎯 Features

- **Customer Creation**: Create new customer records using the `CustAdd` API
- **Account Creation**: Open deposit accounts (Checking/Savings) using the `AcctAdd` API
- **Beautiful UI**: Modern, responsive web interface
- **SOAP Integration**: Full SOAP/WS-Security integration with jXchange DMZ sandbox
- **Error Handling**: Comprehensive error handling and logging

## 📋 Prerequisites

- **Node.js** (v14 or higher)
- **npm** (comes with Node.js)
- **Internet connection** (to access Jack Henry DMZ sandbox)

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

This will install the required packages:
- `express` - Web server framework
- `axios` - HTTP client for SOAP requests
- `xml2js` - XML parsing
- `dotenv` - Environment variable management

### 2. Configure Environment Variables

Create a `.env` file in the project root (or edit the existing one) with your credentials:

```env
# Jack Henry jXchange DMZ Sandbox Configuration
DMZ_URL=https://jxdmz.jackhenry.com/jxchange/2008/ServiceGateway/ServiceGateway.svc
INST_RT_ID=011001276
INST_ENV=Ovation
CONSUMER_NAME=TrialInTrades
CONSUMER_PROD=TrialInTrades
JX_USER=svc-sg-xa6ba4btba1aa@eisdmz.com
JX_PASS=d?3B#2GsvW-4Y5y~!V1jc6-E+R9hk-A87Ku~t5!CD+f89J?eg-

# Server Configuration
PORT=3000
```

### 3. Start the Server

```bash
npm start
```

The server will start on `http://localhost:3000`

### 4. Open in Browser

Navigate to `http://localhost:3000` in your web browser.

## 📁 Project Structure

```
jh-open-account/
├── server.js              # Express server with API routes
├── soapClient.js          # SOAP client for jXchange API
├── package.json           # Dependencies and scripts
├── .env                   # Environment variables (credentials)
├── README.md             # This file
└── public/
    └── index.html        # Frontend web form
```

## 🔧 API Endpoints

### POST `/api/open-account`

Creates a new customer and account.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "taxId": "123456789",
  "address1": "123 Main St",
  "city": "Springfield",
  "state": "KY",
  "zipCode": "40000"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Account opened successfully!",
  "customerId": "CUST12345",
  "accountId": "ACC12345"
}
```

### GET `/api/health`

Health check endpoint.

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "environment": "Ovation"
}
```

## 🔌 How It Works

### 1. Customer Creation (CustAdd)

The application first creates a customer record using the `CustAdd` API with:
- Customer type (Person)
- Tax ID (SSN)
- Name (First and Last)
- Address information

### 2. Account Creation (AcctAdd)

After successful customer creation, the application creates a deposit account with:
- Account Type: D (Deposit)
- Branch Code: 001
- Product Code: DDA (Demand Deposit Account - Checking)
- Account Classification: I (Individual)

## 🔐 Security & Compliance

- **WS-Security**: Uses WS-Security UsernameToken authentication
- **HTTPS**: All API calls use HTTPS endpoints
- **No Logging of Sensitive Data**: SSNs and passwords are not logged
- **Input Validation**: Client and server-side validation
- **Sandbox Environment**: Uses Jack Henry's DMZ sandbox for testing

## 🛠️ Configuration Options

### Account Type Options

You can modify the default account settings in `server.js`:

```javascript
const accountData = {
  accountType: 'D',              // D = Deposit, S = Savings, etc.
  branchCode: '001',             // Branch code
  productCode: 'DDA',             // DDA = Checking
  accountClassificationCode: 'I' // I = Individual
};
```

### Environment Configuration

Edit `.env` to change:
- Endpoint URL
- Institution Routing ID
- Consumer Name/Product
- Authentication credentials

## 📝 Testing

### Using the Web Interface

1. Open `http://localhost:3000`
2. Fill in the customer information form
3. Click "Open Account"
4. View the success message with Customer ID and Account ID

### Using cURL

```bash
curl -X POST http://localhost:3000/api/open-account \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "John",
    "lastName": "Doe",
    "taxId": "123456789",
    "address1": "123 Main St",
    "city": "Springfield",
    "state": "KY",
    "zipCode": "40000"
  }'
```

## 🐛 Troubleshooting

### Common Issues

**Issue**: "npm is not recognized"
- **Solution**: Install Node.js from [nodejs.org](https://nodejs.org)

**Issue**: "Cannot connect to DMZ endpoint"
- **Solution**: Check your internet connection and firewall settings

**Issue**: "Authentication failed"
- **Solution**: Verify credentials in `.env` file

**Issue**: "Customer or account creation failed"
- **Solution**: Check server logs for detailed error messages. Common causes:
  - Duplicate Tax ID
  - Invalid data format
  - Sandbox limitations

### Debugging

Enable detailed logging by checking the console output when running the server.

## 📚 Resources

- [Jack Henry Developer Portal](https://jackhenry.dev)
- [jXchange API Documentation](https://jackhenry.dev/enterprise-soap-api)
- [Core-Direct via jXchange](https://jackhenry.dev/enterprise-soap-api/getting-started/development-using-soap)

## ⚠️ Important Notes

- **This is a sandbox environment** - All data is for testing purposes only
- **Do not use in production** without proper security reviews and testing
- **Credentials** in `.env` are for sandbox testing only
- **Always validate** customer data before creating accounts
- **Follow compliance** requirements for production environments

## 📞 Support

For issues related to:
- **This application**: Check the troubleshooting section above
- **Jack Henry API**: Contact your Jack Henry account manager or use the Developer Portal support
- **Sandbox access**: Request through Jack Henry Developer Relations

## 📄 License

This project is for demonstration and testing purposes.

---

**Built with ❤️ for Jack Henry jXchange integration**

