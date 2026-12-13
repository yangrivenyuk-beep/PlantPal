PP.screens.plants = function () {
  const { t } = PP, { card, empty } = PP.ui;
  const list = [...PP.store.state.plants].sort((a, b) => PP.logic.status(a).diff - PP.logic.status(b).diff);
  return `${PP.ui.segments('plants')}<h1 class="title">${t('home.myPlants')}</h1>${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : empty(t('empty.title'), t('empty.text'))}`;
};
