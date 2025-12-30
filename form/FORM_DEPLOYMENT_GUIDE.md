#  Form Deployment Guide

## Current Setup:
- **Source**: `form.go-umrah.net` (redirects to `form.go-umrah.com`)
- **Target**: `form.go-umrah.com` (where the form should be deployed)
- **Current redirect**: `form.go-umrah.net`  `form.go-umrah.com`

## Files to Upload:

###  Upload these files to your hosting:

**From**: `form/dist/` folder
**To**: Your hosting root directory (where `form.go-umrah.com` points)

###  Files to Upload:

1. **index.html** (3.9KB) - Main HTML file
2. **assets/index-37471628.css** (30KB) - Styles
3. **assets/index-c885438d.js** (765KB) - JavaScript with Firebase integration
4. **.htaccess** (508B) - Apache configuration for SPA routing

##  Directory Structure on Hosting:

```
public_html/ (or your domain root)
 index.html
 .htaccess
 assets/
     index-37471628.css
     index-c885438d.js
```

##  Upload Methods:

### Method 1: File Manager (Easiest)
1. Login to your hosting control panel
2. Open File Manager
3. Navigate to your domain root directory
4. Upload all files from `form/dist/` folder
5. Make sure to maintain the folder structure

### Method 2: FTP/SFTP
1. Use FTP client (FileZilla, WinSCP, etc.)
2. Connect to your hosting
3. Upload files to domain root
4. Maintain folder structure

### Method 3: ZIP Upload
1. Create ZIP of `form/dist/` contents
2. Upload ZIP to hosting
3. Extract in domain root directory

##  Important Notes:

### 1. **Remove the redirect** (if you want form.go-umrah.net to work):
- Delete or rename the `form` folder in public_html
- Or update the .htaccess to point to the correct location

### 2. **Firebase Configuration**:
-  Already configured to use your Firebase project
-  Will save to same database as main app
-  No additional configuration needed

### 3. **HTTPS Required**:
- Firebase requires HTTPS in production
- Make sure your domain has SSL certificate

##  Testing After Deployment:

1. **Visit**: `https://form.go-umrah.com`
2. **Fill out the form**
3. **Submit** - should work without console errors
4. **Check admin dashboard** - request should appear
5. **Verify Firebase** - data should be saved

##  If Issues Occur:

1. **Check file permissions** (644 for files, 755 for folders)
2. **Verify .htaccess is working** (SPA routing)
3. **Check browser console** for errors
4. **Verify Firebase connection**

##  The form will be accessible at:
- **Primary**: `https://form.go-umrah.com`
- **Redirect**: `https://form.go-umrah.net` (if redirect is kept)

Ready to deploy! 
