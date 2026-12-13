// Not-found page words in the saved language. A plain file request, so the
// strict security rule (script-src 'self') allows it.
try {
  var saved = localStorage.getItem('scamguard:lang');
  var words = {
    hi: { title: 'पेज नहीं मिला', text: 'यह पता ScamGuard पर नहीं है।', link: 'कोई संदेश जाँचें' },
    ta: { title: 'பக்கம் கிடைக்கவில்லை', text: 'இந்த முகவரி ScamGuard-இல் இல்லை.', link: 'செய்தியைச் சரிபார்க்கவும்' },
    te: { title: 'పేజీ కనబడలేదు', text: 'ఈ చిరునామా ScamGuard లో లేదు.', link: 'సందేశాన్ని తనిఖీ చేయండి' },
    bn: { title: 'পেজ পাওয়া যায়নি', text: 'এই ঠিকানাটি ScamGuard-এ নেই।', link: 'বার্তা যাচাই করুন' },
    mr: { title: 'पृष्ठ सापडले नाही', text: 'हा पत्ता ScamGuard वर नाही.', link: 'संदेश तपासा' }
  };
  if (saved && words[saved]) {
    document.getElementById('not-found-title').textContent = words[saved].title;
    document.getElementById('not-found-text').textContent = words[saved].text;
    document.getElementById('not-found-link').textContent = words[saved].link;
    document.documentElement.lang = saved;
  }
} catch (e) { /* English stays. */ }
