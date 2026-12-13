const viewer = document.getElementById('plate-view');
const photo = viewer.querySelector('img');
const caption = document.getElementById('plate-name');
document.querySelectorAll('[data-plate]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    photo.src = trigger.dataset.plate;
    photo.alt = trigger.dataset.title;
    caption.textContent = trigger.dataset.title;
    viewer.showModal();
  });
});
viewer.querySelector('.close-view').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) {
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  }
});
