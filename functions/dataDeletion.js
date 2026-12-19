const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

async function deleteSubcollection(docRef, subName) {
  const snap = await docRef.collection(subName).limit(500).get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

/**
 * Handles cascading user deletion across Firebase Auth, Firestore, and Cloud Storage.
 * @param {string} userId - The Firebase Auth UID of the user requesting deletion
 */
exports.handleDataDeletionRequest = async (userId) => {
  if (!userId) {
    throw new Error('userId is required for data deletion.');
  }
  console.log(`[Data Privacy] Starting automated deletion pipeline for user: ${userId}`);

  try {
    const userRef = db.collection('users').doc(userId);
    await deleteSubcollection(userRef, 'mixes');
    await deleteSubcollection(userRef, 'audioLibrary');
    await userRef.delete().catch(() => {});

    await db.collection('subscriptions').doc(userId).delete().catch(() => {});
    await db.collection('customers').doc(userId).delete().catch(() => {});

    // Delete user-owned public gallery items
    const gallerySnap = await db.collection('public_gallery').where('uid', '==', userId).limit(500).get();
    if (!gallerySnap.empty) {
      const batch = db.batch();
      gallerySnap.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    }

    // Remove assets from Cloud Storage if default bucket is configured
    try {
      const bucket = admin.storage().bucket();
      if (bucket && bucket.name) {
        await bucket.deleteFiles({ prefix: `users/${userId}/` });
      }
    } catch (storageErr) {
      console.warn('[Data Privacy] Cloud Storage cleanup skipped/failed:', storageErr.message);
    }

    // Finally delete the Firebase Auth user
    await admin.auth().deleteUser(userId);

    console.log(`[Data Privacy] Deletion pipeline completed successfully for user: ${userId}`);
    return { success: true, userId };
  } catch (error) {
    console.error(`[Data Privacy] Failed to execute deletion pipeline for user: ${userId}`, error);
    throw new Error(`Data deletion pipeline failed: ${error.message}`);
  }
};
