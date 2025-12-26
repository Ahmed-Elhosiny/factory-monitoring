# Vercel Deployment Checklist ✅

## Pre-Deployment Steps

### 1. **Environment Variables Setup** ⚠️ CRITICAL

Before deploying, ensure you have set up environment variables in Vercel:

- [ ] `MONGODB_URI` - MongoDB Atlas connection string
- [ ] `JWT_SECRET` - Strong random secret for JWT tokens (e.g., `openssl rand -base64 32`)
- [ ] `NODE_ENV` - Set to `production`
- [ ] `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD` - Email service credentials
- [ ] `JWT_EXPIRES_IN` - Token expiration time (e.g., `24h`)

**Steps in Vercel Dashboard:**

1. Go to your project settings
2. Navigate to "Environment Variables"
3. Add each variable and assign to Production environment
4. Redeploy after adding variables

### 2. **Security Fixes Applied** ✅

- [x] Updated `vercel.json` to use serverless function structure
- [x] Added error handling for database connection failures
- [x] Created `.env.example` template file
- [x] Verified `.env` is in `.gitignore` (never commit real credentials)
- [x] Added `dev` script to `package.json` for local development

### 3. **Database Configuration** ✅

- [x] Using MongoDB Atlas connection string (production-ready)
- [x] Connection pooling configured for serverless (`maxPoolSize: 10`)
- [x] Connection reuse implemented (`readyState` check)
- [x] Error handling for connection failures

### 4. **API Structure** ✅

- [x] `/api/index.js` correctly exports Express app
- [x] Health check endpoint at `/health` (useful for monitoring)
- [x] All routes properly configured
- [x] CORS enabled for cross-origin requests

## Deployment Steps

### Option 1: Using Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy (first time interactive)
vercel

# Future deployments
vercel --prod
```

### Option 2: GitHub Integration (Recommended)

1. Push your code to GitHub
2. Import project in Vercel dashboard
3. Vercel automatically detects `vercel.json`
4. Add environment variables in project settings
5. Deployments happen automatically on push to main

## Post-Deployment Verification

### 1. **Test Health Endpoint**

```bash
curl https://your-project.vercel.app/health
```

Expected response:

```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2025-11-15T..."
}
```

### 2. **Test API Endpoints**

- [ ] POST `/api/auth/login` - Should accept credentials
- [ ] GET `/health` - Should return 200 OK
- [ ] All protected routes should require JWT token

### 3. **Monitor Deployment**

- Check Vercel dashboard for errors
- Review function logs for connection issues
- Test database connectivity

## Important Notes for Serverless

✅ **What's already configured:**

- Express app supports serverless functions
- Stateless request handling
- Connection pooling with limits
- Error boundaries

⚠️ **Monitor these items:**

- **Cold starts** - First request may take 1-2 seconds
- **Timeout** - Vercel has 60-second timeout limit (sufficient for your API)
- **Memory** - Default 1024MB is sufficient
- **Concurrent connections** - Limited by MongoDB Atlas connection pool

## Troubleshooting

### Issue: Database Connection Timeout

**Solution:** Ensure MongoDB Atlas allows Vercel IP addresses

1. MongoDB Atlas Dashboard > Network Access
2. Add IP address: `0.0.0.0/0` (allows all IPs - for Vercel)
3. Or use Vercel's static IPs if available

### Issue: 503 Service Unavailable

**Cause:** Database connection failed
**Solution:** Check MONGODB_URI in environment variables and Atlas cluster status

### Issue: Authentication failing

**Cause:** JWT_SECRET not set or different between deployments
**Solution:** Ensure JWT_SECRET is exactly the same in all environments

## Quick Security Checklist

- [ ] `.env` file is NOT committed to git
- [ ] `.env.example` shows template structure
- [ ] All sensitive credentials are in Vercel environment variables
- [ ] JWT_SECRET is strong (minimum 32 characters)
- [ ] CORS is configured appropriately
- [ ] Error messages don't expose sensitive information
- [ ] Password fields excluded from query results (already done)

## Files Modified for Deployment

1. **vercel.json** - Updated to use `/api/index.js` instead of `app.js`
2. **package.json** - Added `dev` script
3. **app.js** - Added error handling for DB connection
4. **.env.example** - Created template file
5. **.gitignore** - Already properly configured

## Next Steps

1. **Create `.env` in Vercel dashboard** with all required variables
2. **Test locally:** `npm run dev`
3. **Deploy:** Use Vercel CLI or GitHub integration
4. **Monitor:** Check Vercel dashboard for errors
5. **Verify:** Test all endpoints after deployment

## Useful Links

- [Vercel Node.js Runtime](https://vercel.com/docs/functions/nodejs)
- [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables)
- [MongoDB Atlas Setup](https://docs.atlas.mongodb.com/)
- [Vercel Troubleshooting](https://vercel.com/docs/troubleshooting)

---

**Status:** ✅ Ready for Vercel deployment after setting environment variables
**Last Updated:** November 15, 2025
