# Healthcare Assistant — Mobile App

Expo (React Native) mobile app for the Healthcare Assistant project. Android APK only.

## Tech Stack
- Expo SDK 54 + React Native
- Expo Router v6 (file-based navigation)
- Zustand (auth state) + TanStack Query v5 (server state)
- Axios with JWT refresh interceptor
- React Native Paper (Material Design UI)
- expo-image-picker + expo-document-picker (file selection)
- expo-secure-store (token storage)

## Setup

### Prerequisites
- Node.js 20+
- Expo CLI: `npm install -g expo-cli`
- Android Studio (for emulator) or physical Android device with Expo Go

### Install & Run

```bash
npm install --legacy-peer-deps

# Copy environment variables
cp .env.example .env
# Edit .env — set EXPO_PUBLIC_API_URL to your backend address

# Start Expo dev server
npm start

# Run on Android emulator
npm run android
```

### Connecting to the Backend

| Environment | EXPO_PUBLIC_API_URL |
|---|---|
| Android emulator | `http://10.0.2.2:8000` |
| Physical device (same WiFi) | `http://192.168.1.YOUR_IP:8000` |
| Production (EC2) | `https://your-domain.com` |

## Building the APK (EAS)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
```

The APK download link will appear in the EAS dashboard after the build completes (~10–15 min).

## Project Structure

```
app/
├── _layout.tsx           ← Root layout: QueryClient, PaperProvider, auth gate
├── (auth)/
│   ├── login.tsx
│   └── register.tsx
├── (patient)/
│   ├── _layout.tsx       ← Tab navigator for patients
│   ├── dashboard.tsx
│   ├── symptom-checker.tsx
│   ├── upload-image.tsx
│   ├── recommendations.tsx
│   └── health-records.tsx
└── (doctor)/
    ├── _layout.tsx       ← Tab navigator for doctors
    ├── dashboard.tsx
    └── patients.tsx

services/
└── api.ts                ← Axios client + all API call functions

store/
└── authStore.ts          ← Zustand: tokens, user, persist to SecureStore

constants/
└── config.ts             ← API_BASE_URL
```
