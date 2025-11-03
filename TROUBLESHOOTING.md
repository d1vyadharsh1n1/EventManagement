# Troubleshooting Guide

## Registration Failed - Common Issues and Solutions

### 1. **Backend Server Not Running**
**Symptoms:** Registration fails with "Cannot connect to server" or network error

**Solution:**
```bash
# Make sure you're in the backend directory
cd backend
npm install
npm run dev
```

**Check:**
- Backend should show "Server running on port 5000"
- Backend should show "MongoDB connected successfully"

### 2. **MongoDB Not Running or Not Connected**
**Symptoms:** Registration fails with "Database connection error"

**Solution:**
```bash
# For local MongoDB:
# Start MongoDB service (Windows)
net start MongoDB

# Or check if MongoDB is running
# Try connecting manually: mongosh
```

**For MongoDB Atlas:**
- Ensure your connection string in `.env` is correct
- Check if your IP is whitelisted in MongoDB Atlas
- Verify your username and password

**Check `.env` file:**
```
MONGODB_URI=mongodb://localhost:27017/event-management
# OR for Atlas:
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/event-management
```

### 3. **Port Already in Use**
**Symptoms:** Server won't start, "Port 5000 already in use"

**Solution:**
- Change port in `backend/.env`:
  ```
  PORT=5001
  ```
- Then update frontend `AuthContext.js` to use port 5001 instead of 5000

### 4. **User Already Exists**
**Symptoms:** "User with this email already exists"

**Solution:**
- Use a different email address
- Or delete the existing user from the database

### 5. **Missing Dependencies**
**Symptoms:** Module not found errors

**Solution:**
```bash
# Install all dependencies
npm run install-all

# Or manually:
npm install
cd backend && npm install
cd ../frontend && npm install
```

### 6. **CORS Errors**
**Symptoms:** Network error in browser console related to CORS

**Solution:**
- Check that backend CORS is configured correctly
- Ensure frontend is running on http://localhost:3000
- Check backend `server.js` has CORS enabled

### 7. **Invalid Password Length**
**Symptoms:** "Password must be at least 6 characters long"

**Solution:**
- Use a password with at least 6 characters

### 8. **Check Browser Console**
Open browser DevTools (F12) and check:
- Network tab: See the actual HTTP request/response
- Console tab: See any JavaScript errors
- Look for the error message from the server

### 9. **Check Backend Logs**
Look at the terminal where backend is running:
- Should see request logs
- Should see error messages if any
- Should see "MongoDB connected successfully"

### 10. **Environment Variables**
Make sure `backend/.env` file exists with:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/event-management
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
NODE_ENV=development
```

## Quick Diagnostic Steps

1. **Check if backend is running:**
   ```bash
   curl http://localhost:5000/api/auth/me
   # Should return 401 (unauthorized), but confirms server is running
   ```

2. **Check if MongoDB is running:**
   ```bash
   mongosh
   # Should connect if MongoDB is running locally
   ```

3. **Check frontend can reach backend:**
   - Open browser DevTools → Network tab
   - Try registering
   - Check if request reaches http://localhost:5000/api/auth/register
   - See the response status and error message

4. **Check backend logs:**
   - Should see "Server running on port 5000"
   - Should see "MongoDB connected successfully"
   - Should see request logs when you try to register

## Still Having Issues?

1. Check the exact error message in:
   - Browser console (F12)
   - Backend terminal output
   - Network tab in DevTools

2. Share the error message for specific help!

