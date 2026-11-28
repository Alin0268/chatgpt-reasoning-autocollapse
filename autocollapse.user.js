// ==UserScript==
// @name         ChatGPT - Auto-collapse reasoning during generation
// @name:ru      ChatGPT - Автосворачивание анализа при генерации
// @namespace    local.user.chatgpt.reasoning.autocollapse
// @version      1.0.1
// @author       Alin0268
// @description  Collapse recognized reasoning panels during streaming, but respect manual expansion. Local DOM only.
// @description:ru Сворачивает блоки анализа во время генерации; раскрытые вручную блоки больше не трогает.
// @match        https://chatgpt.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// @license      MIT
// @homepageURL  https://github.com/Alin0268/chatgpt-reasoning-autocollapse
// @supportURL   https://github.com/Alin0268/chatgpt-reasoning-autocollapse/issues
// @updateURL    https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js
// @downloadURL  https://raw.githubusercontent.com/Alin0268/chatgpt-reasoning-autocollapse/main/autocollapse.user.js
// ==/UserScript==

/*
MIT License

Copyright (c) 2026 Alin0268

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

(() => {
  'use strict';

  // Runtime: no network requests, storage access, or external dependencies.
  // Tampermonkey may check GitHub for script updates using the metadata above.
  // Do not guess: if the structure or the label is unfamiliar, do nothing.
  const NAME = '[ReasoningAutoCollapse]';
  const POLL_MS = 850;
  const MIN_RETRY_MS = 700;
  const MAX_AUTO_CLICKS = 12; // prevent click loops if ChatGPT repeatedly forces a panel open
  const REASONING_LABEL = /\b(?:thinking|thought|reasoning|reasoned|analysis|analysed|analyzed|working|worked)\b|(?:анализ|размышлени|рассуждени|рассужда|обдумывани|размышлял|думал(?:а)?)/i;

  const MODERN_TURN = '[data-turn-key]';
  const LEGACY_TURN = '[data-turn-id-container]';

  // Keys are path + stable turn ID + disclosure index; never store conversation text.
  const states = new Map();
  let route = location.pathname;
  let lastRoot = null;
  let initialScanNeeded = true;
  let mutationObserver = null;
  let scanPending = false;

  function rootElement() {
    return document.querySelector('[data-thread-find-target="conversation"]') ||
           document.querySelector('#thread');
  }

  function isUserTurn(turn) {
    if (turn.getAttribute('data-turn') === 'user' ||
        turn.getAttribute('data-message-author-role') === 'user') return true;
    // Additional guard when a wrapper has no explicit role attribute.
    return Boolean(!turn.getAttribute('data-turn') &&
      turn.querySelector('[data-message-author-role="user"]') &&
      !turn.querySelector('[data-message-author-role="assistant"]'));
  }

  function turnElements(root, scanAll) {
    const candidates = Array.from(root.querySelectorAll(`${MODERN_TURN}, ${LEGACY_TURN}`))
      .filter(el => el instanceof HTMLElement && !isUserTurn(el) &&
        (el.hasAttribute('data-turn-key') ||
         (el.hasAttribute('data-turn-id-container') &&
          el.getAttribute('data-turn-id-container') !== 'client-created-root')));
    // Full scan on first load and navigation; small bounded scan while streaming.
    return scanAll ? candidates : candidates.slice(-12);
  }

  function isReasoningLabel(node) {
    let raw = node?.textContent || '';
    if (node?.matches?.('span.block')) {
      const toggleText = node.querySelector('button')?.textContent || '';
      if (toggleText) raw = raw.replace(toggleText, '');
    }
    const t = raw.replace(/\s+/g, ' ').trim();
    return t.length > 0 && t.length < 140 && REASONING_LABEL.test(t);
  }

  function modernDisclosure(button) {
    if (!(button instanceof HTMLButtonElement) || button.disabled) return null;
    const expanded = button.getAttribute('aria-expanded');
    if (expanded !== 'true' && expanded !== 'false') return null;

    const header = button.parentElement;
    const container = header?.parentElement;
    if (!header || !container || header.firstElementChild !== button) return null;
    if (button.closest('[data-chatgpt-composer]')) return null;

    const labelId = button.getAttribute('aria-labelledby');
    if (!labelId) return null;
    const label = document.getElementById(labelId);
    if (!label || label.parentElement !== header || !isReasoningLabel(label)) return null;

    if (expanded === 'true') {
      const content = header.nextElementSibling;
      if (!(content instanceof HTMLElement) || content.parentElement !== container) return null;
    }
    return { button, header, open: expanded === 'true' };
  }

  function legacyDisclosure(summary) {
    if (!(summary instanceof HTMLElement) || !isReasoningLabel(summary)) return null;
    if (summary.closest('[class*="group/tool-message"]')) return null;
    const button = summary.querySelector('button');
    const content = summary.nextElementSibling;
    if (!(button instanceof HTMLButtonElement) || button.disabled ||
        !(content instanceof HTMLElement) || content.tagName !== 'DIV') return null;

    // In legacy markup a sibling with height:auto contains the visible reasoning body.
    // Other markup is treated as unknown and skipped.
    const open = content.style.height.trim().toLowerCase() === 'auto' &&
                 !content.hasAttribute('data-message-author-role') &&
                 !content.querySelector('[data-message-author-role]') &&
                 Boolean(content.querySelector('.markdown, pre, [data-start]'));
    return { button, header: summary, open };
  }

  function disclosuresForTurn(turn) {
    if (turn.hasAttribute('data-turn-key')) {
      return Array.from(turn.querySelectorAll('button[aria-expanded][aria-labelledby]'))
        .map(modernDisclosure).filter(Boolean);
    }
    return Array.from(turn.querySelectorAll('span.block'))
      .map(legacyDisclosure).filter(Boolean);
  }

  function keyFor(turn, index) {
    const id = turn.getAttribute('data-turn-key') ||
               turn.getAttribute('data-turn-id-container');
    return id ? `${location.pathname}|${id}|${index}` : null;
  }

  function onManualInteraction(event) {
    // Synthetic clicks from this script aren't trusted and must not count as manual.
    if (!event.isTrusted) return;
    if (event.type === 'keydown' && !['Enter', ' ', 'Spacebar'].includes(event.key)) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const turn = target.closest(`${MODERN_TURN}, ${LEGACY_TURN}`);
    if (!turn || isUserTurn(turn)) return;
    const panels = disclosuresForTurn(turn);
    panels.forEach((panel, index) => {
      if (panel.header.contains(target)) {
        const key = keyFor(turn, index);
        if (key) {
          const previous = states.get(key) || { clicks: 0, lastClick: 0, manual: false };
          previous.manual = true;
          states.set(key, previous);
        }
      }
    });
  }

  function scan() {
    scanPending = false;
    if (location.pathname !== route) {
      route = location.pathname;
      states.clear();
      initialScanNeeded = true;
    }
    const root = rootElement();
    if (!root) return;
    if (root !== lastRoot) {
      lastRoot = root;
      initialScanNeeded = true;
      connectObserver(root);
    }
    const turns = turnElements(root, initialScanNeeded);
    initialScanNeeded = false;

    for (const turn of turns) {
      const panels = disclosuresForTurn(turn);
      panels.forEach((panel, index) => {
        if (!panel.open) return;
        const key = keyFor(turn, index);
        if (!key) return;
        let state = states.get(key);
        if (!state) {
          state = { clicks: 0, lastClick: 0, manual: false };
          states.set(key, state);
        }
        if (state.manual || state.clicks >= MAX_AUTO_CLICKS) return;
        const now = Date.now();
        if (now - state.lastClick < MIN_RETRY_MS) return;
        state.clicks++;
        state.lastClick = now;
        // Native ChatGPT toggle; never modify answer text or the model's output.
        panel.button.click();
      });
    }
    // Bound memory use in very long sessions.
    if (states.size > 3000) {
      const excess = states.size - 2500;
      const keys = states.keys();
      for (let n = 0; n < excess; n++) states.delete(keys.next().value);
    }
  }

  function requestScan() {
    if (scanPending) return;
    scanPending = true;
    setTimeout(scan, 140);
  }

  function connectObserver(root) {
    mutationObserver?.disconnect();
    mutationObserver = new MutationObserver(requestScan);
    // Ignore characterData; frequent token changes need not cause frequent scans.
    mutationObserver.observe(root, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['aria-expanded', 'style']
    });
  }

  // Capture, never cancel, and never replace the user's real clicks/keyboard input.
  document.addEventListener('pointerdown', onManualInteraction, true);
  document.addEventListener('click', onManualInteraction, true);
  document.addEventListener('keydown', onManualInteraction, true);
  setInterval(scan, POLL_MS);
  scan();
  console.info(`${NAME} enabled (local-only, cautious selectors)`);
})();
