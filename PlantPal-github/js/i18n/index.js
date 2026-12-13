/* Локализация. Новый язык: добавьте файл js/i18n/xx.js с PP.i18n.register(...) и подключите его в index.html. */
window.PP = window.PP || {};
PP.i18n = (function () {
  const dicts = {};
  let lang = 'ru';
  function t(key, vars) {
    let s = dicts[lang][key] ?? dicts.en[key] ?? key;
    if (typeof s === 'object') {               // формы множественного числа
      const form = new Intl.PluralRules(dicts[lang]._locale).select(vars.n);
      s = s[form] ?? s.other;
    }
    return s.replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? vars[k] : ''));
  }
  return {
    register: (code, dict) => { dicts[code] = dict; },
    set: (code) => { if (dicts[code]) { lang = code; document.documentElement.lang = code; } },
    get: () => lang,
    locale: () => dicts[lang]._locale,
    list: () => Object.keys(dicts).map((c) => ({ code: c, name: dicts[c]._name })),
    dict: (c) => dicts[c],
    t,
  };
})();
PP.t = PP.i18n.t;
