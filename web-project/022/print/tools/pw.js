const { chromium } = require('/Users/jatu/app/tjkim4/node_modules/playwright-core');
const exe = require('os').homedir() + '/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell';
module.exports = () => chromium.launch({ executablePath: exe });
