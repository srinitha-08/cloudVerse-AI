import { initializeApp, getApps } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

const authOnlyConfig = {
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(authOnlyConfig);

// Firebase Authentication ONLY — intentionally no Firestore or Realtime Database initialized.
export const auth = getAuth(app);

// Keep users signed in across refreshes and browser restarts.
export const authPersistenceReady = setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn("Could not enforce browserLocalPersistence:", err);
});

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please try again or reset your password.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please sign in instead.";
    case "auth/weak-password":
      return "Please choose a stronger password with at least 6 characters.";
    case "auth/missing-password":
      return "Please enter your password.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is not enabled yet. In Firebase Console, open Authentication → Sign-in method → enable Email/Password.";
    case "auth/unauthorized-domain":
      return "This domain is not allowlisted yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact your administrator.";
    case "auth/too-many-requests":
      return "Too many attempts right now. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error while contacting Firebase Authentication. Check your internet connection and retry.";
    default:
      return err instanceof Error
        ? err.message
        : "Authentication failed. Please check your details and try again.";
  }
}
