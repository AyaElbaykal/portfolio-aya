const root = document.documentElement;
const theme = document.getElementById('theme');
try {
  const saved = localStorage.getItem('aya-theme');
  if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
} catch {}
theme.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  try { localStorage.setItem('aya-theme', next); } catch {}
});
const menu = document.getElementById('menu');
const navigation = document.getElementById('navigation');
function closeMenu() {
  navigation.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
document.addEventListener('click', event => {
  if (!navigation.contains(event.target) && !menu.contains(event.target)) closeMenu();
});

// FormSubmit sends contact form submissions to this address.
const profile = { email: 'ayaelbaykal@gmail.com' };
const emailLink = document.getElementById('email-link');
if (profile.email) {
  emailLink.href = 'mailto:' + profile.email;
  emailLink.hidden = false;
  document.getElementById('contact-note').hidden = true;
}
const certificateDialog = document.getElementById('certificate-dialog');
const certificateImage = document.getElementById('certificate-image');
document.querySelectorAll('.credential-preview').forEach(button => {
  button.addEventListener('click', () => {
    document.getElementById('certificate-title').textContent = button.dataset.title;
    certificateImage.src = button.dataset.image;
    certificateImage.alt = 'Certificate: ' + button.dataset.title;
    certificateDialog.showModal();
  });
});
document.getElementById('close-certificate').addEventListener('click', () => certificateDialog.close());
certificateDialog.addEventListener('click', event => {
  if (event.target === certificateDialog) {
    const box = certificateDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) certificateDialog.close();
  }
});

const contactForm = document.getElementById('contact-form');
contactForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;
  const status = document.getElementById('form-status');
  const submitButton = contactForm.querySelector('button[type="submit"]');
  const data = Object.fromEntries(new FormData(contactForm).entries());
  data._subject = '[Portfolio Aya] ' + data.subject;
  if (window.location.protocol === 'file:') {
    status.textContent = root.lang === 'fr'
      ? 'Le formulaire ne peut pas envoyer depuis un fichier local. Publiez le portfolio sur un site web puis réessayez.'
      : 'The form cannot send from a local file. Publish the portfolio to a website and try again.';
    return;
  }
  submitButton.disabled = true;
  status.textContent = root.lang === 'fr' ? 'Envoi en cours…' : 'Sending…';
  try {
    const response = await fetch('https://formsubmit.co/ajax/' + profile.email, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    });
    const responseText = await response.text();
    let result;
    try { result = JSON.parse(responseText); } catch { result = {}; }
    const rejected = result.success === false || result.success === 'false';
    if (!response.ok || rejected) {
      const reason = result.message || result.error || ('HTTP ' + response.status);
      throw new Error(reason);
    }
    status.textContent = root.lang === 'fr'
      ? 'Merci, votre message a été envoyé.'
      : 'Thank you, your message has been sent.';
    contactForm.reset();
  } catch (error) {
    console.error('Contact form submission failed:', error);
    status.textContent = root.lang === 'fr'
      ? 'Envoi impossible (' + (error.message || 'erreur réseau') + '). Vérifiez que le site est publié et que l’adresse a été activée par FormSubmit. Sinon, écrivez à ' + profile.email + '.'
      : 'Could not send (' + (error.message || 'network error') + '). Check that the site is published and the address is activated by FormSubmit. Otherwise, email ' + profile.email + '.';
  } finally {
    submitButton.disabled = false;
  }
});

const sectionLinks = Array.from(navigation.querySelectorAll('a'));
const pageSections = Array.from(document.querySelectorAll('main section[id]'));
function updateCurrentSection() {
  let current = 'home';
  for (const section of pageSections) {
    if (section.getBoundingClientRect().top <= 145) current = section.id;
  }
  sectionLinks.forEach(link => {
    if (link.getAttribute('href') === '#' + current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateCurrentSection, { passive: true });
window.addEventListener('resize', updateCurrentSection);
updateCurrentSection();

const heroArt = document.querySelector('.hero-art');
if (heroArt && window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
  heroArt.addEventListener('pointermove', event => {
    const rect = heroArt.getBoundingClientRect();
    heroArt.style.setProperty('--shift-x', ((event.clientX - rect.left) / rect.width - .5) * 18 + 'px');
    heroArt.style.setProperty('--shift-y', ((event.clientY - rect.top) / rect.height - .5) * 18 + 'px');
  });
  heroArt.addEventListener('pointerleave', () => {
    heroArt.style.removeProperty('--shift-x');
    heroArt.style.removeProperty('--shift-y');
  });
}

const languageSelect = document.getElementById('language');
const textEntries = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  if (node.parentElement.closest('script, style, select, .sr-only')) continue;
  const original = node.nodeValue;
  const key = original.trim();
  if (Object.prototype.hasOwnProperty.call(translations, key)) {
    textEntries.push({ node, key, original });
  }
}
function setLanguage(language) {
  const lang = language === 'fr' ? 'fr' : 'en';
  root.lang = lang;
  languageSelect.value = lang;
  document.title = translations['Aya El Baykal | Digital Engineering'][lang];
  for (const entry of textEntries) {
    let value = translations[entry.key][lang];
    if (entry.key === 'About' && entry.node.parentElement.tagName === 'H2' && lang === 'fr') value = 'À propos de';
    entry.node.nodeValue = entry.original.replace(entry.key, value);
  }
  document.getElementById('theme').setAttribute('aria-label', lang === 'fr' ? 'Changer le thème' : 'Switch color theme');
  document.getElementById('theme').title = lang === 'fr' ? 'Changer le thème' : 'Switch color theme';
  document.getElementById('close-certificate').setAttribute('aria-label', lang === 'fr' ? 'Fermer l’aperçu' : 'Close preview');
  navigation.setAttribute('aria-label', lang === 'fr' ? 'Navigation principale' : 'Main navigation');
  try { localStorage.setItem('aya-language', lang); } catch {}
}
let initialLanguage = navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en';
try {
  const savedLanguage = localStorage.getItem('aya-language');
  if (savedLanguage === 'fr' || savedLanguage === 'en') initialLanguage = savedLanguage;
} catch {}
setLanguage(initialLanguage);
languageSelect.addEventListener('change', () => setLanguage(languageSelect.value));
