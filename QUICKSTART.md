# Quick Start Guide

## 🚀 Getting Started in 3 Steps

### Step 1: Install Dependencies

Open a terminal in the project directory and run:

```bash
npm install
```

This installs all required packages.

### Step 2: Start the Server

```bash
npm start
```

You should see:
```
🚀 Jack Henry Open Account App
📍 Server running on http://localhost:3000
🌍 Environment: Ovation

✅ Ready to open accounts!
```

### Step 3: Open in Browser

Navigate to: **http://localhost:3000**

## 🎯 Using the Application

### Opening an Account

1. Fill in the customer information form:
   - First Name
   - Last Name  
   - Tax ID (SSN - 9 digits)
   - Street Address
   - City, State (2 letters), ZIP Code

2. Click **"Open Account"**

3. Wait for the response - you'll receive:
   - Customer ID (if customer creation succeeds)
   - Account ID (if account creation succeeds)

### Sample Test Data

Here's some example data you can use to test:

```
First Name: John
Last Name: Doe
Tax ID: 123456789
Address: 123 Main St
City: Springfield
State: KY
ZIP: 40000
```

## 📝 Notes

- **Sandbox Environment**: This connects to Jack Henry's DMZ sandbox for testing
- **Credentials**: Already configured in `.env` file
- **Account Type**: Creates a Checking account (DDA) by default
- **Errors**: Check the terminal console for detailed error messages

## 🛠️ Troubleshooting

**Can't install dependencies?**
- Make sure Node.js is installed: https://nodejs.org
- Try running as administrator

**Server won't start?**
- Check if port 3000 is already in use
- Change PORT in `.env` file to another number (e.g., 3001)

**API errors?**
- Verify your internet connection
- Check that credentials in `.env` are correct
- Look at console output for detailed error messages

## 🎉 Ready to Go!

Once the server is running, you can start opening test accounts!
