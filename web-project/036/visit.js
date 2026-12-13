const addressButton = document.querySelector('.copy-address');
addressButton.addEventListener('click', async () => {
  const address = document.getElementById('store-address');
  const status = document.getElementById('copy-status');
  const range = document.createRange();
  range.selectNodeContents(address);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  try {
    // The launcher embeds this page. Copy the selected address during the click.
    if (!document.execCommand('copy')) {
      await navigator.clipboard.writeText(address.textContent.trim());
    }
    selection.removeAllRanges();
    status.textContent = '주소를 복사했습니다.';
  } catch {
    status.textContent = '선택된 주소를 복사해 주세요.';
  }
});
