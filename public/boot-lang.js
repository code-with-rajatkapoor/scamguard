// Boot screen language: read the saved language and set the boot words
// before the app loads. A plain file request, so the strict security rule
// (script-src 'self') allows it. The inline version was blocked live.
try {
  var bootTitle = {
    hi: 'ScamGuard लोड हो रहा है…',
    ta: 'ScamGuard ஏற்றப்படுகிறது…',
    te: 'ScamGuard లోడ్ అవుతోంది…',
    bn: 'ScamGuard লোড হচ্ছে…',
    mr: 'ScamGuard लोड होत आहे…'
  };
  var bootHint = {
    hi: 'घोटालों की जाँच हो रही है…',
    ta: 'மோசடிகளைச் சரிபார்க்கிறோம்…',
    te: 'మోసాలను తనిఖీ చేస్తున్నాం…',
    bn: 'প্রতারণা খোঁজা হচ্ছে…',
    mr: 'फसवणूक तपासली जात आहे…'
  };
  var savedLang = localStorage.getItem('scamguard:lang');
  if (savedLang && bootTitle[savedLang]) {
    document.getElementById('boot-brand').textContent = bootTitle[savedLang];
    document.getElementById('boot-hint').textContent = bootHint[savedLang];
    document.getElementById('boot-screen').setAttribute('aria-label', bootTitle[savedLang]);
  }
} catch (e) { /* English stays. */ }
