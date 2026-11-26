/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.12.4/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.4/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyDJUWToxwiUvdDB0uoF-ms58hqfWzKXRDM",
  authDomain: "futbolao-push.firebaseapp.com",
  projectId: "futbolao-push",
  messagingSenderId: "707405478704",
  appId: "1:707405478704:web:aaf36c6bd45e0848dc26f5",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload?.data?.title || "FutBolão";

  const options = {
    body: payload?.data?.body || "",
    icon: "/icons/icon-192x192.png",
    badge: "/icons/icon-192x192.png",
    data: payload?.data || {},
  };

  self.registration.showNotification(title, options);
});
