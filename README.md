# Zyphr AI

**The Ultimate AI-Powered Interview Assistant**

Zyphr AI is a next-generation coding interview tool designed to give you the edge. Running completely locally on your machine, it integrates advanced AI models to analyze problems, generate optimal solutions, and debug code in real-time—all while remaining completely invisible to screen sharing and recording software.

## Key Features

- **🛡️ True Invisibility**: Our advanced window management ensures the application is undetectable by screen sharing tools (Zoom, Google Meet, Discord) and screen recording software.
- **🧠 Advanced AI Analysis**: Instantly extracts and understands complex coding problems from screenshots using GPT-4o Vision.
- **⚡ Real-Time Solutions**: Generates optimized solutions with time and space complexity analysis in seconds.
- **🐞 Smart Debugging**: Interactive debugging assistance that identifies issues and suggests fixes immediately.
- **🔒 100% Privacy**: Your data and API keys never leave your device. All processing happens locally or directly via secure API calls to OpenAI.
- **🎨 Modern UI**: A sleek, completely customizable interface with adjustable opacity, zoom, and positioning.

## Getting Started

### Prerequisites

- **Node.js** (v16 or higher)
- **npm** or **bun**
- **OpenAI API Key**

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/imrakesh-1/interview-coder-v2.git
    cd interview-coder-v2
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run the application:**

    **macOS / Linux:**
    ```bash
    chmod +x stealth-run.sh
    ./stealth-run.sh
    ```

    **Windows:**
    ```bash
    stealth-run.bat
    ```

    > **Note:** The window launches in **invisible mode** by default. Press `Cmd + B` (Mac) or `Ctrl + B` (Win) to toggle visibility.

## Controls & Shortcuts

| Action | Shortcut (Mac) | Shortcut (Win) |
| :--- | :--- | :--- |
| **Toggle Visibility** | `Cmd + B` | `Ctrl + B` |
| **Take Screenshot** | `Cmd + H` | `Ctrl + H` |
| **Process Problem** | `Cmd + Enter` | `Ctrl + Enter` |
| **New Problem** | `Cmd + R` | `Ctrl + R` |
| **Move Window** | `Cmd + Arrows` | `Ctrl + Arrows` |
| **Adjust Opacity** | `Cmd + [` / `Cmd + ]` | `Ctrl + [` / `Ctrl + ]` |
| **Quit App** | `Cmd + Q` | `Ctrl + Q` |

## Configuration

Zyphr AI allows you to bring your own AI models. Configure your API keys in the settings menu:

-   **OpenAI**: Fully supported (GPT-4o, GPT-4o-mini).
-   **Local Details**: API keys are stored securely on your local machine.

## Building for Production

To create a standalone installer for your OS:

```bash
# For macOS (DMG)
npm run package-mac

# For Windows (EXE)
npm run package-win
```

## License

This project is licensed under the AGPL-3.0 License.
