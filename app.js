(() => {
  'use strict';
  if (!window.isSecureContext || !/^https?:$/.test(location.protocol)) return;
  const el = id => document.getElementById(id);
  const guide = el('appGuide'), install = el('installApp');
  const display = window.matchMedia('(display-mode: standalone)');
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  let pending = null, installed = false, preparing = false, failed = false;
  const text = {
    en: {
      label:'Install', heading:'Install GameStop02', close:'Close',
      apple:'Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',
      android:'Open the Chrome menu (⋮). Choose Add to Home screen or Install app, then confirm Install.',
      note:'Open this website on your phone. Stay online for the first visit so both catalogues and the covers can be saved.',
      progress:'Saving the catalogues for offline browsing…',
      ready:'Ready for offline browsing. PDF downloads and channel links need internet.',
      offline:'You’re offline. PDF downloads and channel links need internet.',
      error:'Offline storage is unavailable. Reopen the app online to try again.'
    },
    fr: {
      label:'Installer', heading:'Installer GameStop02', close:'Fermer',
      apple:'Touchez Partager, puis Sur l’écran d’accueil. Activez Ouvrir comme app web si cette option apparaît, puis touchez Ajouter.',
      android:'Ouvrez le menu de Chrome (⋮). Sélectionnez Ajouter à l’écran d’accueil ou Installer l’application, puis confirmez avec Installer.',
      note:'Ouvrez ce site sur votre téléphone. Restez en ligne lors de la première visite pour enregistrer les deux catalogues et leurs jaquettes.',
      progress:'Enregistrement des catalogues pour la consultation hors ligne…',
      ready:'Les catalogues sont disponibles hors ligne. Les PDF et les liens vers les chaînes nécessitent Internet.',
      offline:'Vous êtes hors ligne. Les PDF et les liens vers les chaînes nécessitent Internet.',
      error:'Le stockage hors ligne est indisponible. Rouvrez l’application en ligne pour réessayer.'
    },
    ar: {
      label:'تثبيت', heading:'تثبيت GameStop02', close:'إغلاق',
      apple:'اضغط على «مشاركة»، ثم «إضافة إلى الشاشة الرئيسية». فعّل «فتح كتطبيق ويب» إذا ظهر هذا الخيار، ثم اضغط على «إضافة».',
      android:'افتح قائمة Chrome ‏(⋮) واختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق»، ثم اضغط على «تثبيت».',
      note:'افتح الموقع على هاتفك وابقَ متصلاً بالإنترنت في المرة الأولى لحفظ الكتالوجين وأغلفة الألعاب.',
      progress:'جارٍ حفظ الكتالوجين للتصفح دون إنترنت…',
      ready:'يمكنك الآن التصفح دون إنترنت. يتطلب تنزيل ملفات PDF وفتح روابط القنوات اتصالاً بالإنترنت.',
      offline:'أنت غير متصل بالإنترنت. يتطلب تنزيل ملفات PDF وفتح روابط القنوات اتصالاً بالإنترنت.',
      error:'تعذّر الحفظ للتصفح دون إنترنت. افتح التطبيق مجددًا عند الاتصال بالإنترنت لإعادة المحاولة.'
    }
  };
  const isApp = () => installed || display.matches || navigator.standalone === true;
  function render() {
    const t = text[document.documentElement.lang] || text.en;
    install.hidden = isApp();
    install.querySelector('span').textContent = t.label;
    install.title = t.heading;
    el('appHeading').textContent = t.heading;
    el('appClose').setAttribute('aria-label', t.close);
    el('appleGuide').hidden = android;
    el('androidGuide').hidden = apple;
    el('appleGuide').querySelector('p').textContent = t.apple;
    el('androidGuide').querySelector('p').textContent = t.android;
    const status = failed ? t.error : preparing ? t.progress : t.ready;
    el('installNote').textContent = (apple || android) ? status : t.note;
    const offline = !navigator.onLine;
    el('offlineNotice').hidden = !offline && !(isApp() && (preparing || failed));
    el('offlineNotice').textContent = offline ? t.offline : status;
    el('pdf').hidden = offline;
    el('channels').hidden = offline || !el('channels').childElementCount;
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pending = event;
    render();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    pending = null;
    if (guide.open) guide.close();
    render();
  });
  install.addEventListener('click', async () => {
    const prompt = pending;
    if (prompt) {
      pending = null;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') installed = true;
        render();
        return;
      } catch { /* The platform instructions below also work after an expired prompt. */ }
    }
    render();
    if (!guide.open) guide.showModal();
  });
  el('appClose').onclick = () => guide.close();
  guide.addEventListener('click', event => { if (event.target === guide) guide.close(); });
  new MutationObserver(render).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
  window.addEventListener('offline', render);
  window.addEventListener('online', render);
  window.addEventListener('pageshow', render);
  display.addEventListener?.('change', render);
  if ('serviceWorker' in navigator) {
    preparing = true;
    navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'})
      .then(registration => {
        if (!registration.active && registration.installing) {
          const worker = registration.installing;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'redundant' && !registration.active) {
              failed = true; preparing = false; render();
            }
          });
        }
        return navigator.serviceWorker.ready;
      })
      .then(() => { preparing = false; failed = false; render(); })
      .catch(() => { failed = true; preparing = false; render(); });
  } else { failed = true; }
  render();
})();
