# CALCUS — Voice-Powered Calculator

A slick, voice-enabled calculator app built with **React Native**.

## ✨ Features

- 🎤 **Voice Input** — Speak math expressions like *"five plus three"* or *"10 divided by 2"*
- 🔢 **Full Keypad** — Tap-to-enter with a premium dark UI
- ⌫ **Backspace** — Correct mistakes without clearing everything
- 🧮 **Powered by mathjs** — Safe, accurate expression evaluation
- 📳 **Haptic Feedback** — Subtle vibration on button press
- 🌑 **Premium Dark Theme** — Purple-accented, glassmorphic feel

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 18
- JDK 17 (for Android)
- Android Studio / Xcode (for iOS)
- React Native CLI

### Install Dependencies

```bash
npm install
```

### Android
```bash
npm run android
```

### iOS
```bash
cd ios && pod install && cd ..
npm run ios
```

### Dev Server
```bash
npm start
```

## 🗣️ Voice Commands

| You say                       | Parsed as    |
|-------------------------------|--------------|
| "five plus three"             | `5+3`        |
| "ten divided by two"          | `10/2`       |
| "six times four"              | `6*4`        |
| "twenty minus seven"          | `20-7`       |
| "fifty percent"               | `50%`        |

## 📁 Project Structure

```
CALCUS/
├── App.js              ← Main component (UI + logic)
├── index.js            ← RN entry point
├── app.json            ← App name config
├── package.json        ← Dependencies
├── babel.config.js     ← Babel preset
├── metro.config.js     ← Metro bundler
└── claud.md            ← Original spec
```

## 🔧 Key Dependencies

| Package                     | Purpose                        |
|-----------------------------|--------------------------------|
| `react-native`              | Core framework                 |
| `mathjs`                    | Safe math expression evaluator |
| `@react-native-voice/voice` | Microphone / speech recognition|
