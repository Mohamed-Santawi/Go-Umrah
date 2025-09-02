# Hostinger Deployment Guide for Go-Umrah

This guide will walk you through deploying your React application to Hostinger hosting.

## Prerequisites

- Hostinger hosting account with cPanel access
- Your domain connected to Hostinger
- FTP credentials or File Manager access

## Step 1: Build Your Project (Already Done)

Your project has been built successfully with PayPal references removed. The production files are in the `dist/` folder.

## Step 2: Access Hostinger cPanel

1. Log in to your Hostinger account
2. Go to your hosting dashboard
3. Click on "Manage" for your hosting plan
4. Access cPanel

## Step 3: Upload Files to Hostinger

### Option A: Using File Manager (Recommended)

1. In cPanel, click on "File Manager"
2. Navigate to `public_html` folder (this is your website's root directory)
3. **IMPORTANT**: If you have existing files, backup them first
4. Upload all contents from your `dist/` folder to `public_html`
5. Make sure `index.html` is in the root of `public_html`
6. **CRITICAL**: Upload the `.htaccess` file to the root directory

### Option B: Using FTP

1. Use an FTP client (FileZilla, WinSCP, etc.)
2. Connect using your Hostinger FTP credentials
3. Navigate to `public_html` folder
4. Upload all contents from your `dist/` folder
5. Upload the `.htaccess` file to the root directory

## Step 4: Configure .htaccess (CRITICAL FOR MIME TYPES)

The `.htaccess` file has been updated to fix MIME type issues. This file handles:

- **MIME Type Fixes** - Ensures CSS, JS, and other files are served with correct content types
- React Router compatibility
- URL rewriting
- Performance optimization
- Security headers

**IMPORTANT**: The `.htaccess` file MUST be uploaded to your `public_html` folder to fix the MIME type errors you were experiencing.

## Step 5: Test Your Website

1. Visit your domain in a browser
2. Test all major functionality:
   - Navigation between pages
   - Forms and user interactions
   - Image loading
   - Responsive design
3. Check browser console - MIME type errors should be resolved

## Step 6: Configure Domain Settings (if needed)

If you're using a subdomain or custom domain:

1. In cPanel, go to "Domains"
2. Add your domain or subdomain
3. Point it to the correct directory

## Step 7: SSL Certificate (Recommended)

1. In cPanel, go to "SSL"
2. Install a free Let's Encrypt SSL certificate
3. Force HTTPS redirect for security

## Troubleshooting Common Issues

### 1. MIME Type Errors (CSS/JS not loading)

**Problem:** Files served as `text/html` instead of proper MIME types
**Solution:** Ensure `.htaccess` file is uploaded to root directory

**Symptoms:**

- CSS files show as HTML in browser
- JavaScript files show as HTML in browser
- Console errors: "Refused to apply style... MIME type ('text/html')"

### 2. 404 Errors on Page Refresh

- Ensure `.htaccess` file is uploaded correctly
- Check that `mod_rewrite` is enabled in Hostinger

### 3. Images Not Loading

- Verify all assets are uploaded to the correct location
- Check file permissions (should be 644 for files, 755 for folders)

### 4. Slow Loading

- Enable Gzip compression in cPanel
- Optimize images before upload
- Consider using a CDN

### 5. Firebase Issues

- Ensure your Firebase configuration allows your domain
- Check Firebase console for domain restrictions

## File Structure After Upload

Your `public_html` folder should look like this:

```
public_html/
├── index.html          ← Must be in root
├── .htaccess          ← MUST be in root (fixes MIME types)
└── assets/            ← All asset files
    ├── index-*.css
    ├── index-*.js
    └── [other asset files]
```

## Performance Optimization Tips

1. **Enable Hostinger's built-in caching**
2. **Use a CDN** for better global performance
3. **Optimize images** before upload
4. **Minimize HTTP requests** by combining files
5. **Enable browser caching** (already configured in .htaccess)

## Security Considerations

1. **Keep your .htaccess file secure**
2. **Regularly update dependencies**
3. **Monitor for suspicious activities**
4. **Use HTTPS everywhere**

## PayPal Removal

✅ **PayPal has been completely removed from your project:**

- PayPal script removed from `index.html`
- PayPal payment method removed from Payment component
- All PayPal-related code cleaned up

## Support

If you encounter issues:

1. Check Hostinger's knowledge base
2. Contact Hostinger support
3. Review browser console for JavaScript errors
4. Check server error logs in cPanel

## Next Steps

After successful deployment:

1. Set up monitoring and analytics
2. Configure backup solutions
3. Set up staging environment for future updates
4. Consider implementing CI/CD pipeline

---

**Note**: This guide assumes you're deploying to the root domain. If deploying to a subdirectory, adjust the paths accordingly.

## Quick Fix Checklist

If you're still experiencing MIME type issues:

- [ ] `.htaccess` file is uploaded to root directory
- [ ] All files from `dist/` folder are uploaded
- [ ] File permissions are correct (644 for files, 755 for folders)
- [ ] Clear browser cache and reload
- [ ] Check if `mod_rewrite` is enabled in Hostinger
