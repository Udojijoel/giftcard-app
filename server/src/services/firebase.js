import admin from 'firebase-admin';
import { prisma } from './prisma.js';

let app;

const getApp = () => {
  if (!app) {
    app = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
  }
  return admin;
};

/**
 * Send a push notification to a user
 * Looks up FCM token from user record
 */
export const sendNotification = async (userId, { title, body, data = {} }) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fcm_token: true },
    });

    if (!user?.fcm_token) return null;

    const firebase = getApp();
    const message = {
      notification: { title, body },
      data: Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, String(v)])
      ),
      token: user.fcm_token,
      android: {
        priority: 'high',
        notification: { sound: 'default', channelId: 'default' },
      },
      apns: {
        payload: { aps: { sound: 'default', badge: 1 } },
      },
    };

    const result = await firebase.messaging().send(message);
    return result;
  } catch (err) {
    console.error('Push notification error:', err.message);
    return null;
  }
};

/**
 * Send push notifications to multiple users
 */
export const sendMulticastNotification = async (userIds, payload) => {
  const results = await Promise.allSettled(
    userIds.map((id) => sendNotification(id, payload))
  );
  return results;
};
