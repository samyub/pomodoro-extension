# 🍅 Pomodoro Timer Chrome Extension

A beautiful, minimalistic Pomodoro timer Chrome extension with website blocking, light/dark themes, and a friendly tomato mascot!

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)
![Version](https://img.shields.io/badge/Version-1.1.0-16a34a?style=for-the-badge)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🕐 **Dual Timer Modes** | Quick (25/5 min) and Deep (50/10 min) focus sessions |
| 🚫 **Website Blocker** | Block distracting sites during focus time |
| 🎨 **Light/Dark Themes** | Toggle between themes with one click |
| 🍅 **Tomato Timer** | Beautiful timer displayed on a tomato SVG |
| 🔔 **Notifications** | Get notified when your session ends |
| 💾 **Persistent State** | Your progress is saved automatically |

---

## 📸 Screenshots

### Setup Screen
Add websites you want to block during focus sessions.

### Timer Screen  
The timer is displayed on top of a beautiful green tomato with a progress ring.

---

## 🚀 Installation

1. **Download** or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the `Pomodoro` folder
6. Click the extension icon in your toolbar to start!

---

## 🔄 How It Works

### Application Flow

```mermaid
flowchart TD
    A[🚀 Open Extension] --> B{First Time?}
    B -->|Yes| C[📋 Setup Screen]
    B -->|No| C
    C --> D[Add Blocked Websites]
    D --> E[Click 'Start Focusing']
    E --> F[⏱️ Timer Screen]
    F --> G{Choose Mode}
    G -->|Quick| H[25 min Focus / 5 min Break]
    G -->|Deep| I[50 min Focus / 10 min Break]
    H --> J[▶️ Start Timer]
    I --> J
    J --> K{Timer Running}
    K -->|Complete| L[🔔 Notification]
    L --> M{Was Focus?}
    M -->|Yes| N[Switch to Break]
    M -->|No| O[Switch to Focus]
    N --> K
    O --> K
```

### Website Blocking Flow

```mermaid
flowchart LR
    A[👤 User Opens Tab] --> B{Timer Active?}
    B -->|No| C[✅ Allow Site]
    B -->|Yes| D{Site Blocked?}
    D -->|No| C
    D -->|Yes| E[🚫 Redirect to Block Page]
    E --> F[Show 'Stay Focused' Message]
    F --> G[User Clicks 'Close Tab']
    G --> H[Tab Closes]
```

### State Management Flow

```mermaid
flowchart TD
    A[State Change] --> B[Save to Chrome Storage]
    B --> C[(Chrome Local Storage)]
    C --> D[Popup Opened]
    D --> E[Load State]
    E --> F[Restore UI]
    
    subgraph Saved Data
        G[Timer Mode]
        H[Time Remaining]
        I[Current Phase]
        J[Sessions Count]
        K[Blocked Sites]
        L[Theme Preference]
    end
    
    C --> G & H & I & J & K & L
```

---

## 📁 File Structure

```
Pomodoro/
├── manifest.json      # Extension configuration & permissions
├── popup.html         # Main UI structure
├── popup.css          # Styling with light/dark themes
├── popup.js           # Timer logic & state management
├── background.js      # Tab monitoring & website blocking
├── blocked.html       # Blocked site redirect page
├── blocked.js         # Close tab functionality
└── icons/
    ├── icon16.png     # Toolbar icon
    ├── icon48.png     # Extension menu icon
    └── icon128.png    # Store/settings icon
```

---

## 🧩 Architecture

```mermaid
flowchart TB
    subgraph Popup ["popup.html/js/css"]
        A[Timer Display]
        B[Mode Toggle]
        C[Controls]
        D[Theme Toggle]
        E[Setup Screen]
    end
    
    subgraph Background ["background.js"]
        F[Tab Listener]
        G[URL Checker]
        H[Notification Sender]
    end
    
    subgraph Storage ["Chrome Storage"]
        I[(Local Storage)]
    end
    
    subgraph BlockedPage ["blocked.html/js"]
        J[Block Message]
        K[Close Tab Button]
    end
    
    A <--> I
    B <--> I
    E <--> I
    F --> G
    G <--> I
    G -->|Blocked| J
    G -->|Blocked| H
    K -->|Close| L[Tab Closed]
```

---

## ⚙️ Components Explained

### 1. **Popup (popup.js)**
The main interface handles:
- ⏱️ Timer countdown with `setInterval`
- 🔄 Mode switching (Quick/Deep)
- 🌙 Phase toggling (Focus/Break)
- 🎨 Theme switching
- 💾 State persistence

### 2. **Background Script (background.js)**
Runs in the background to:
- 👀 Monitor all tab URL changes
- 🔍 Check URLs against blocked list
- 🚫 Redirect blocked sites
- 📢 Show notifications

### 3. **Blocked Page (blocked.html)**
Displays when user tries to access a blocked site:
- 🍅 Friendly tomato mascot
- 💬 Encouraging message
- ❌ Close tab button

---

## 🎨 Theme Colors

| Element | Dark Theme | Light Theme |
|---------|------------|-------------|
| Background | `#1a1f25` | `#f8faf9` |
| Card | `#252b33` | `#ffffff` |
| Primary | `#22c55e` | `#22c55e` |
| Text | `#ffffff` | `#1a1f25` |

---

## 🛠️ Technologies Used

- **HTML5** - Structure
- **CSS3** - Styling with CSS Variables
- **JavaScript** - Logic & Chrome APIs
- **Chrome Extension API** - Storage, Tabs, Notifications
- **SVG** - Tomato mascot & icons

---

## 📝 License

MIT License - feel free to use and modify!

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

<p align="center">
  Made with 💚 and 🍅
</p>
