# Ronaq (رونق) — Shade Hall & Banquet Venues

Static, zero-dependency Progressive Web App (PWA) ready for direct deployment on **GitHub Pages** and installation on Android & iPhone — no `npm`, no `node_modules`, and no build step required.

## 1. Deploy to GitHub Pages

1. Push all files in this folder to your GitHub repository.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select your branch (e.g. `main`) and folder **`/ (root)`**, then click **Save**.
5. Your site will be live at `https://<your-username>.github.io/<repo-name>/`.

## 2. Install & Run on Mobile (Full-Screen App)

### Android (Chrome)
1. Open your GitHub Pages URL (`https://<your-username>.github.io/<repo-name>/`) in **Google Chrome**.
2. Tap the **⋮** menu (top right) and tap **Install app** (or **Add to Home screen**).
3. Tap **Install**. Ronaq now appears in your app drawer and home screen and opens full-screen without the browser bar.

### iPhone / iPad (Safari)
1. Open your GitHub Pages URL in **Safari**.
2. Tap the **Share** button (bottom center).
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.
4. Open the **Ronaq** icon from your Home Screen to run it full-screen.

### Optional: Generate an Android `.apk` File
1. Open https://www.pwabuilder.com in your browser.
2. Paste your live GitHub Pages URL and click **Start**.
3. Click **Package For Stores → Android → Generate Package** to download an installable Android `.apk` file (no coding or npm required).

## 3. Firebase Google Sign-In Setup (Optional)

If you use Google Sign-In for Owner/Admin panels on GitHub Pages, add your GitHub Pages domain (`<your-username>.github.io`) in **Firebase Console → Authentication → Settings → Authorized domains**.
