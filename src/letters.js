// Envelopes on the recruiter page: a guess breaks the seal, the letter comes out. Without this file every letter lies open.
export function letters(off) {
  const hello = document.querySelector('#hello');
  if (!hello) return;
  if (document.documentElement.classList.contains('simple')) return;
  // one moment on arrival: the first envelope opens by itself
  if (!off && !document.hidden) { hello.classList.add('shut'); setTimeout(() => hello.classList.remove('shut'), 700); }

  document.querySelectorAll('.case').forEach((box) => {
    const post = box.querySelector('.post'), guess = box.querySelector('.guess'), paper = box.querySelector('.paper');
    const yours = box.querySelector('.yours'), again = box.querySelector('.again');
    let last = null;
    guess.hidden = false; again.hidden = false; box.classList.add('ready'); post.classList.add('shut');
    const open = (text, from) => {
      last = from; yours.hidden = !text; yours.textContent = text ? `Your guess: ${text}` : '';
      box.classList.add('opened'); post.classList.remove('shut');
      paper.focus({ preventScroll: true });
      const top = paper.getBoundingClientRect().top; if (top < 90) scrollBy({ top: top - 110, behavior: off ? 'instant' : 'smooth' });
    };
    guess.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) open(b.textContent, b); });
    post.addEventListener('click', () => { if (post.classList.contains('shut')) open('', guess.querySelector('button')); });
    again.addEventListener('click', (e) => { e.stopPropagation(); box.classList.remove('opened'); post.classList.add('shut'); last?.focus({ preventScroll: true }); });
  });
}
