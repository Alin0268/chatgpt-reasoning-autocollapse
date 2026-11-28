# ChatGPT Reasoning AutoCollapse

A lightweight Tampermonkey userscript that collapses recognized ChatGPT reasoning panels, including while a response is being generated. Manually opened panels remain open for the current conversation view.

**[Install the userscript](https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js)** · Version 1.0.1 · MIT License

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) for Chrome or Chromium.
2. If required, open `chrome://extensions`, select Tampermonkey → Details, and enable **Allow User Scripts**. Allow access to `https://chatgpt.com/*`.
3. Click the installation link above and confirm installation in Tampermonkey.
4. Reload [ChatGPT](https://chatgpt.com/). Check that the script is enabled in Tampermonkey.
5. If you already installed the local version, confirm that the existing script was updated rather than enabling two copies.

Tampermonkey can check GitHub for new versions using the update and download URLs in the userscript header. Update behavior depends on your Tampermonkey settings.

## Behavior and privacy

- Recognizes supported English and Russian reasoning labels and known DOM structures.
- Uses existing disclosure buttons; it does not alter the model's output or access hidden reasoning.
- Respects manual interaction, with a bounded automatic retry count.
- Runs only on `https://chatgpt.com/*`, with `@grant none` and no external dependencies.
- The script reads relevant DOM elements locally; its runtime code has no network requests, persistent-storage access, or telemetry. Tampermonkey may contact GitHub to check for updates.

## Limitations

This is an unofficial UI convenience tool, not affiliated with OpenAI. ChatGPT interface changes may prevent detection or affect other matching disclosures. Unsupported markup is skipped. The original version was tested against simulated DOM structures; the current release preserves the behavior of a locally used copy and passes a JavaScript syntax check. Compatibility with all live ChatGPT variants and browsers has not been independently verified.

If the script stops working, verify that it is installed and enabled, check site access and user-script permissions, and reload the page. To disable it, turn it off in Tampermonkey and refresh. Report issues without including private conversation content.

## Установка и использование

1. Установите Tampermonkey в Chrome/Chromium.
2. При необходимости в `chrome://extensions` → Tampermonkey → «Сведения» разрешите пользовательские скрипты и доступ к chatgpt.com.
3. [Установите скрипт](https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js) и подтвердите установку.
4. Перезагрузите страницу ChatGPT. Если ранее была установлена локальная копия, убедитесь, что активен только один экземпляр скрипта.

Скрипт сворачивает распознанные блоки рассуждений, не меняя текст ответа. Ручное раскрытие учитывается в текущем представлении беседы. Код работает локально, без телеметрии; Tampermonkey может обращаться к GitHub для обновлений. Изменение интерфейса ChatGPT может нарушить совместимость.

## Maintainer and license

Author & maintainer: **Alin0268**. Developed with assistance from ChatGPT.

Licensed under the [MIT License](LICENSE). See [CHANGELOG.md](CHANGELOG.md) for version history.
