# 🔄 Firebase Project Migration Guide

## 🎯 **Changing Database Name from `game-recharge-store`**

### ⚠️ **WARNING: This will affect your entire project!**

## 📋 **Impact Assessment**

### **🔴 Critical Services Affected:**

- ✅ **Firestore Database**: All data collections
- ✅ **Authentication**: User accounts and sessions
- ✅ **Storage**: File uploads and media
- ✅ **Hosting**: Web application hosting
- ✅ **Functions**: Serverless functions (if any)

### **📁 Files That Need Updates:**

1. `.firebaserc` (Line 2)
2. `src/firebase/config.js` (Lines 8-10)
3. `.github/workflows/firebase-hosting-pull-request.yml` (Line 20)
4. `deploy-firestore-rules.md` (Line 26)

## 🚨 **Important Considerations**

### **Data Loss Risk:**

- **All existing data** will be lost unless migrated
- **User accounts** will need to be recreated
- **File uploads** will need to be transferred
- **Authentication tokens** will become invalid

### **Service Dependencies:**

- **Firebase Hosting**: Will need new domain/subdomain
- **Authentication**: All user sessions will be invalidated
- **Storage**: All file URLs will change
- **Firestore**: All database queries will fail

## 🔧 **Migration Options**

### **Option 1: Create New Firebase Project (Recommended)**

#### **Step 1: Create New Project**

```bash
# Create new Firebase project
firebase projects:create your-new-project-name

# Initialize new project
firebase init --project your-new-project-name
```

#### **Step 2: Update Configuration Files**

**1. Update `.firebaserc`:**

```json
{
  "projects": {
    "default": "your-new-project-name"
  }
}
```

**2. Update `src/firebase/config.js`:**

```javascript
const firebaseConfig = {
  apiKey: "your-new-api-key",
  authDomain: "your-new-project-name.firebaseapp.com",
  projectId: "your-new-project-name",
  storageBucket: "your-new-project-name.firebasestorage.app",
  messagingSenderId: "your-new-sender-id",
  appId: "your-new-app-id",
  measurementId: "your-new-measurement-id",
};
```

**3. Update `.github/workflows/firebase-hosting-pull-request.yml`:**

```yaml
projectId: your-new-project-name
```

#### **Step 3: Data Migration (If Needed)**

```bash
# Export data from old project
firebase firestore:export ./backup-data --project game-recharge-store

# Import data to new project
firebase firestore:import ./backup-data --project your-new-project-name
```

### **Option 2: Update Existing Project (Risky)**

#### **Step 1: Backup Everything**

```bash
# Backup Firestore data
firebase firestore:export ./backup-data

# Backup Storage files
gsutil -m cp -r gs://game-recharge-store.appspot.com ./backup-storage
```

#### **Step 2: Update Project ID in Firebase Console**

1. Go to Firebase Console
2. Select your project
3. Go to Project Settings
4. Change Project ID (if allowed)

#### **Step 3: Update All Configuration Files**

(Same as Option 1, Step 2)

## 📝 **Step-by-Step Migration Process**

### **Phase 1: Preparation (1-2 hours)**

1. **Backup Current Data**

   ```bash
   firebase firestore:export ./backup-data
   gsutil -m cp -r gs://game-recharge-store.appspot.com ./backup-storage
   ```

2. **Document Current Setup**

   - Note all Firebase configurations
   - Document all environment variables
   - List all deployed functions

3. **Create New Firebase Project**
   ```bash
   firebase projects:create your-new-project-name
   ```

### **Phase 2: Configuration Updates (30 minutes)**

1. **Update `.firebaserc`**
2. **Update `src/firebase/config.js`**
3. **Update GitHub Actions workflow**
4. **Update documentation files**

### **Phase 3: Testing (1-2 hours)**

1. **Test Firebase Connection**

   ```bash
   firebase projects:list
   firebase use your-new-project-name
   ```

2. **Test Authentication**
3. **Test Firestore Operations**
4. **Test Storage Operations**
5. **Test Hosting Deployment**

### **Phase 4: Data Migration (If Needed)**

1. **Import Firestore Data**
2. **Upload Storage Files**
3. **Verify Data Integrity**

### **Phase 5: Deployment (30 minutes)**

1. **Deploy to New Project**

   ```bash
   firebase deploy --project your-new-project-name
   ```

2. **Update DNS/Subdomain**
3. **Test Production Environment**

## 🎯 **Recommended Approach**

### **For Production Projects:**

**Use Option 1 (Create New Project)** because:

- ✅ **Safer**: No risk of breaking existing setup
- ✅ **Cleaner**: Fresh start with new configuration
- ✅ **Reversible**: Can always go back to old project
- ✅ **Testable**: Can test thoroughly before switching

### **For Development Projects:**

**Option 2 might be acceptable** if:

- ❌ No critical data to preserve
- ❌ No active users
- ❌ Simple project structure

## ⚠️ **Critical Warnings**

1. **Backup Everything First**
2. **Test Thoroughly Before Going Live**
3. **Plan for Downtime**
4. **Update All Documentation**
5. **Notify Team Members**
6. **Update Environment Variables**
7. **Check Third-Party Integrations**

## 🔍 **Post-Migration Checklist**

- [ ] Firebase connection working
- [ ] Authentication working
- [ ] Firestore operations working
- [ ] Storage operations working
- [ ] Hosting deployed successfully
- [ ] All tests passing
- [ ] Documentation updated
- [ ] Team notified
- [ ] Monitoring configured
- [ ] Backup verified

## 📞 **Need Help?**

If you need assistance with the migration:

1. **Backup your data first**
2. **Test in development environment**
3. **Follow the step-by-step guide**
4. **Contact Firebase support if needed**

---

**⚠️ Remember: This is a significant change that affects your entire application. Take your time and test thoroughly!**
