import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
const firebaseConfig = {
  projectId: "gen-lang-client-0658779700",
  appId: "1:507428043401:web:e8f8e80b82f1cdf6a6a458",
  apiKey: "AIzaSyBO9IOk1O60PASQedlTUOJrvbY5BNcF4nM",
  authDomain: "gen-lang-client-0658779700.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-ronaq-e60a4e74-61ac-46a4-8ad4-d5f9be8d571c",
  storageBucket: "gen-lang-client-0658779700.firebasestorage.app",
  messagingSenderId: "507428043401",
  measurementId: "",
  oAuthClientId: "507428043401-0p08drbsovga9ms065ofals4rlsns9g1.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
const BOOTSTRAPPED_ADMIN_EMAIL = "orionfxservis@gmail.com";
var OperationType = /* @__PURE__ */ ((OperationType2) => {
  OperationType2["CREATE"] = "create";
  OperationType2["UPDATE"] = "update";
  OperationType2["DELETE"] = "delete";
  OperationType2["LIST"] = "list";
  OperationType2["GET"] = "get";
  OperationType2["WRITE"] = "write";
  return OperationType2;
})(OperationType || {});
function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email
      })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
void testConnection();
export {
  BOOTSTRAPPED_ADMIN_EMAIL,
  FIREBASE_PROJECT_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError
};
