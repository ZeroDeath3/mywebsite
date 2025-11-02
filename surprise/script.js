// High-quality interactions: canvas confetti, gallery, letter typing, audio control, accessibility
document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const revealBtn = document.getElementById('reveal-heart');
  const secret = document.getElementById('secret-message');
  const pulseHeart = document.getElementById('pulse-heart');
  const openLetter = document.getElementById('open-letter');
  const letterBody = document.getElementById('letter-body');
  const bgMusic = document.getElementById('bg-music');
  const musicToggle = document.getElementById('music-toggle');
  const muteToggle = document.getElementById('mute-toggle');
  const cake = document.getElementById('cake');
  const toast = document.getElementById('toast');

  // Gallery
  const photos = Array.from(document.querySelectorAll('.photo'));
  const thumbs = Array.from(document.querySelectorAll('.thumb'));
  const prevBtn = document.querySelector('.nav.prev');
  const nextBtn = document.querySelector('.nav.next');
  let currentIndex = 0;

  // Confetti (canvas)
  const confettiCanvas = document.getElementById('confetti-canvas');
  const ctx = confettiCanvas.getContext ? confettiCanvas.getContext('2d') : null;
  let confettiPieces = [];
  let confettiAnimation = null;
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Load lazy images progressively
  document.querySelectorAll('img.lazy').forEach(img => {
    const src = img.dataset.src;
    if (!src) return;
    const image = new Image();
    image.src = src;
    image.onload = () => {
      img.src = src;
      img.classList.remove('lazy');
    };
  });

  // Initialize gallery
  function showPhoto(i, focusThumb = true) {
    if (!photos.length) return;
    photos.forEach((p, idx) => p.classList.toggle('active', idx === i));
    thumbs.forEach((t, idx) => t.classList.toggle('active', idx === i));
    currentIndex = i;
    if (focusThumb && thumbs[i]) thumbs[i].focus();
  }
  showPhoto(0);

  prevBtn.addEventListener('click', () => showPhoto((currentIndex - 1 + photos.length) % photos.length));
  nextBtn.addEventListener('click', () => showPhoto((currentIndex + 1) % photos.length));
  thumbs.forEach(t => t.addEventListener('click', () => showPhoto(parseInt(t.dataset.index))));

  // Keyboard gallery
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') prevBtn.click();
    if (e.key === 'ArrowRight') nextBtn.click();
  });

  // Reveal secret message
  revealBtn.addEventListener('click', () => {
    const pressed = revealBtn.getAttribute('aria-pressed') === 'true';
    revealBtn.setAttribute('aria-pressed', String(!pressed));
    if (secret.classList.contains('hidden')) {
      secret.classList.remove('hidden');
      secret.setAttribute('aria-hidden', 'false');
      popConfetti(90);
      speakToast('Surprise opened');
    } else {
      secret.classList.add('hidden');
      secret.setAttribute('aria-hidden', 'true');
    }
  });

  // Pulse heart click
  if (pulseHeart) {
    pulseHeart.addEventListener('click', () => {
      const pressed = pulseHeart.getAttribute('aria-pressed') === 'true';
      pulseHeart.setAttribute('aria-pressed', String(!pressed));
      popConfetti(60);
      pulseAnimation(pulseHeart);
      speakToast('All my love ♥');
    });
  }

  // Open full letter with typing animation
  openLetter.addEventListener('click', async () => {
    openLetter.disabled = true;
    letterBody.classList.remove('collapsed');
    const fullText = `My dearest [Her Name],

On your birthday I wanted to write something from the heart — not just words, but promises. I promise to listen, to laugh with you, to hold you when days are hard, and to keep choosing you every morning.

You are my favorite story and my most beloved home. Today I celebrate everything you are: your curiosity, your courage, your gentle heart, and the little ways you make life vibrant.

Happy Birthday, beautiful. All my love, endlessly — [Your Name]`;
    await typeText(letterBody, fullText, 18);
    popConfetti(120);
    speakToast('Letter revealed');
    openLetter.style.display = 'none';
  });

  // Print letter
  document.getElementById('print-letter').addEventListener('click', () => window.print());

  // Cake click
  cake.addEventListener('click', () => {
    popConfetti(140);
    speakToast('Cake surprise!');
  });

  // Audio controls with persisted preference
  const musicPref = localStorage.getItem('birthday_music') || 'paused';
  if (musicPref === 'playing') {
    playAudio();
  } else {
    musicToggle.setAttribute('aria-pressed', 'false');
  }
  musicToggle.addEventListener('click', () => {
    if (bgMusic.paused) { playAudio(); localStorage.setItem('birthday_music','playing'); }
    else { bgMusic.pause(); musicToggle.setAttribute('aria-pressed','false'); localStorage.setItem('birthday_music','paused'); }
  });

  muteToggle.addEventListener('click', () => {
    const muted = muteToggle.getAttribute('aria-pressed') === 'true';
    muteToggle.setAttribute('aria-pressed', String(!muted));
    window.__effectsMuted = !muted;
  });

  // Helpers
  function playAudio(){
    bgMusic.play().catch(()=>{/* some browsers require user gesture */});
    musicToggle.setAttribute('aria-pressed','true');
  }

  // Typing effect into element
  function typeText(container, text, speed=20){
    return new Promise((resolve) => {
      container.innerHTML = '';
      let i = 0;
      function step(){
        if (i >= text.length) return resolve();
        const ch = text[i++];
        if (ch === '\n') container.appendChild(document.createElement('br'));
        else container.appendChild(document.createTextNode(ch));
        setTimeout(step, speed + Math.random()*12);
      }
      step();
    });
  }

  // Toast (SR-friendly)
  function speakToast(msg){
    toast.textContent = msg;
    setTimeout(()=> toast.textContent = '', 1600);
  }

  // Pulse animation helper (temporary scale change)
  function pulseAnimation(el){
    el.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.08)' },
      { transform: 'scale(1)' }
    ], {duration: 700, easing: 'cubic-bezier(.2,.9,.3,1)'});
  }

  /* ---------- Confetti system (canvas-based) ---------- */
  function resizeCanvas(){
    if (!ctx) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  function popConfetti(amount = 60){
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!ctx) return;
    for (let i = 0; i < amount; i++){
      confettiPieces.push(createPiece());
    }
    if (!confettiAnimation) runConfetti();
    if (window.__effectsMuted) return;
  }

  function createPiece(){
    const w = 6 + Math.random()*10;
    const h = w * (0.6 + Math.random()*0.8);
    const x = Math.random() * confettiCanvas.width;
    const y = -20 - Math.random() * 200;
    const tilt = Math.random() * Math.PI;
    const speed = 2 + Math.random()*4;
    const rot = Math.random() * 360;
    const color = randColor();
    return { x, y, w, h, tilt, speed, rot, color, spin: (Math.random() - 0.5) * 0.08 };
  }

  function randColor(){
    const palette = ['#ff5a8f','#ffd166','#6bc0ff','#8dffb1','#c58bff','#ff8fb2'];
    return palette[Math.floor(Math.random()*palette.length)];
  }

  function runConfetti(){
    confettiAnimation = requestAnimationFrame(runConfetti);
    ctx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
    for (let i = confettiPieces.length - 1; i >= 0; i--){
      const p = confettiPieces[i];
      p.y += p.speed;
      p.x += Math.sin(p.tilt) * 1.8;
      p.tilt += p.spin;
      p.rot += p.spin * 20;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h);
      ctx.restore();
      if (p.y > confettiCanvas.height + 60) confettiPieces.splice(i,1);
    }
    if (confettiPieces.length === 0){
      cancelAnimationFrame(confettiAnimation);
      confettiAnimation = null;
    }
  }

  /* ---------- End confetti ---------- */

  // Small initializer pop
  setTimeout(()=> popConfetti(28), 800);

  // Respect reduced motion by disabling animations where possible
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.documentElement.style.setProperty('--transition','0ms');
  }

});