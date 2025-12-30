const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

// Cloud Function to list all users from Firebase Authentication
exports.listAllUsers = functions.https.onCall(async (data, context) => {
  // Verify that the user is authenticated and is an admin
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "User must be authenticated"
    );
  }

  // Check if user is admin (you can customize this check)
  const adminEmail = "taw3iaaa@gmail.com";
  const userRecord = await admin.auth().getUser(context.auth.uid);
  if (userRecord.email !== adminEmail) {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Only admins can list users"
    );
  }

  try {
    const users = [];
    let nextPageToken;

    // List all users in batches
    do {
      const listUsersResult = await admin.auth().listUsers(1000, nextPageToken);
      listUsersResult.users.forEach((userRecord) => {
        users.push({
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName || "",
          emailVerified: userRecord.emailVerified,
          disabled: userRecord.disabled,
          metadata: {
            creationTime: userRecord.metadata.creationTime,
            lastSignInTime: userRecord.metadata.lastSignInTime,
          },
          phoneNumber: userRecord.phoneNumber || "",
        });
      });
      nextPageToken = listUsersResult.pageToken;
    } while (nextPageToken);

    return { users };
  } catch (error) {
    throw new functions.https.HttpsError(
      "internal",
      "Error listing users: " + error.message
    );
  }
});

// Cloud Function to delete a user from Firebase Authentication
exports.deleteUserFromAuth = functions.https.onCall(async (data, context) => {
  // Verify that the user is authenticated and is an admin
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "User must be authenticated"
    );
  }

  // Check if user is admin
  const adminEmail = "taw3iaaa@gmail.com";
  const userRecord = await admin.auth().getUser(context.auth.uid);
  if (userRecord.email !== adminEmail) {
    throw new functions.https.HttpsError(
      "permission-denied",
      "Only admins can delete users"
    );
  }

  const { userId } = data;
  if (!userId) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "User ID is required"
    );
  }

  try {
    await admin.auth().deleteUser(userId);
    return { success: true, message: "User deleted successfully" };
  } catch (error) {
    throw new functions.https.HttpsError(
      "internal",
      "Error deleting user: " + error.message
    );
  }
});

// Cloud Function to create a team member without auto sign-in
exports.createTeamMember = functions.https.onCall(async (data, context) => {
  // Verify that the user is authenticated and is an admin
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "User must be authenticated"
    );
  }

  // Check if user is admin or has fullAccess
  const adminEmail = "taw3iaaa@gmail.com";
  const userRecord = await admin.auth().getUser(context.auth.uid);

  // Check if user is main admin
  if (userRecord.email === adminEmail) {
    // Main admin, allow
  } else {
    // Check if user has fullAccess in workTeamMembers
    const db = admin.firestore();
    const memberDoc = await db.collection("workTeamMembers").doc(context.auth.uid).get();

    if (!memberDoc.exists) {
      throw new functions.https.HttpsError(
        "permission-denied",
        "Only admins or fullAccess team members can create team members"
      );
    }

    const memberData = memberDoc.data();
    if (!memberData.permissions || memberData.permissions.fullAccess !== true) {
      throw new functions.https.HttpsError(
        "permission-denied",
        "Only admins or fullAccess team members can create team members"
      );
    }
  }

  const { email, password, name, countryCode, phoneNumber, groupId, groupName, permissions } = data;

  if (!email || !password || !name || !phoneNumber) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "Email, password, name, and phoneNumber are required"
    );
  }

  try {
    // Create user in Firebase Authentication using Admin SDK
    // This won't automatically sign in the new user
    const userRecord = await admin.auth().createUser({
      email: email,
      password: password,
      emailVerified: false,
    });

    // Create member document in Firestore
    const db = admin.firestore();
    const memberData = {
      name: name,
      email: email,
      countryCode: countryCode || "+966",
      phoneNumber: phoneNumber,
      groupId: groupId || "",
      groupName: groupName || "",
      authUid: userRecord.uid,
      permissions: permissions || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.collection("workTeamMembers").doc(userRecord.uid).set(memberData);

    return {
      success: true,
      uid: userRecord.uid,
      message: "Team member created successfully"
    };
  } catch (error) {
    throw new functions.https.HttpsError(
      "internal",
      "Error creating team member: " + error.message
    );
  }
});

