const path='/Users/jatu/app/tjkim4/node_modules/playwright-core';
const {chromium}=require(path);
module.exports.launch=(o={})=>chromium.launch({executablePath:o.full?undefined:process.env.HOME+'/Library/Caches/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell',...o.opts});
