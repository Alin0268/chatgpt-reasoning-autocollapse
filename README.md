# ChatGPT Reasoning AutoCollapse

Automatically collapse ChatGPT thinking, reasoning and analysis panels during response generation. A lightweight Tampermonkey userscript for Chrome/Chromium that respects manual expansion.

**[Install userscript](https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js)** · v1.0.1 · [MIT License](LICENSE)

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. If required, enable **Allow User Scripts** in `chrome://extensions` → Tampermonkey → Details. Allow access to `chatgpt.com`.
3. [Install the script](https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js), confirm in Tampermonkey and reload ChatGPT.

Keep only one enabled copy. Tampermonkey can check GitHub for updates.

## Features and privacy

- Automatically collapses recognized English and Russian reasoning panels.
- Respects manual expansion and limits automatic retries.
- Runs only on `https://chatgpt.com/*`; no external dependencies, telemetry, runtime network requests or persistent-storage access.
- Uses existing interface controls without changing response content.

This unofficial script is not affiliated with OpenAI. Compatibility depends on ChatGPT's interface; not all layouts and browsers have been tested. Disable it in Tampermonkey and reload if needed. Report problems through [Issues](https://github.com/Alin0268/chatgpt-reasoning-autocollapse/issues) without sharing private chat content.

## По-русски

Автоматическое сворачивание блоков анализа и рассуждений ChatGPT. Установите Tampermonkey, разрешите пользовательские скрипты, [установите скрипт](https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js) и обновите страницу ChatGPT. Ручное раскрытие сохраняется в текущем представлении беседы. Код работает локально; обновления проверяет Tampermonkey.

## License and maintainer

**Alin0268** · MIT · Developed with assistance from ChatGPT.

[Version history](CHANGELOG.md)
