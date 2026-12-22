import { _L } from './i18n.js';

// Night cups: a few races in different districts, one points table, a one-off paint for the winner.
export const CUPS = [
  { id: 'harbor', name: _L('Кубок причалов'), need: 2, cash: 4000, paint: 0x0f6f78, paintName: _L('Портовая волна'), region: 'port',
    text: _L('Мокрый бетон, краны и два новых круга у воды.'),
    races: [['breakwater', 'circuit'], ['drydock', 'sprint'], ['port', 'speedtrap'], ['breakwater', 'knockout']] },
  { id: 'oldtown', name: _L('Кубок старых улиц'), need: 3, cash: 8000, paint: 0xc4553b, paintName: _L('Терракота'), region: 'railyard',
    text: _L('Узкие кварталы, аркады и площадь Санта-Лусия.'),
    races: [['freight', 'circuit'], ['depot', 'sprint'], ['railyard', 'drift'], ['depot', 'knockout']] },
  { id: 'coast', name: _L('Кубок побережья'), need: 5, cash: 14000, paint: 0xff8f6b, paintName: _L('Закатный коралл'), region: 'spillway',
    text: _L('От холмов к пляжу. Ветер с океана и длинные дуги.'),
    races: [['cypress', 'sprint'], ['canal', 'circuit'], ['marina', 'drift'], ['neon', 'knockout']] },
  { id: 'desert', name: _L('Кубок пустыни'), need: 7, cash: 20000, paint: 0xd9a441, paintName: _L('Золото пустыни'), region: 'highway',
    text: _L('Самые быстрые трассы города. Нитро решает всё.'),
    races: [['salt', 'circuit'], ['highway', 'speedtrap'], ['junction', 'sprint'], ['salt', 'knockout']] },
  { id: 'sanardo', name: _L('Кубок Сан-Ардо'), need: 10, cash: 40000, paint: 0x7af0ff, paintName: _L('Первый свет'), region: 'downtown',
    text: _L('Пять заездов через весь город для тех, кто закрыл Чёрный список.'),
    races: [['market', 'knockout'], ['ridge', 'circuit'], ['mesa', 'circuit'], ['neon', 'sprint'], ['salt', 'marathon']] },
];
export const CUP_RIVALS = ['RICO', 'NOVA', 'JUNE'];
export const CUP_POINTS = [10, 7, 4, 2];
export const cupById = (id) => CUPS.find((c) => c.id === id);
export const newCup = (id) => ({ id, i: 0, pts: { me: 0, RICO: 0, NOVA: 0, JUNE: 0 }, log: [] });

/** Adds one race. `place` is 1–4 (0 = disqualified), `rivals` the other three in finishing order. */
export function scoreCup(cup, place, rivals) {
  const got = {}, order = [...rivals];
  if (place) order.splice(place - 1, 0, 'me');
  order.forEach((name, i) => { got[name] = CUP_POINTS[i]; });
  got.me ??= 0;
  for (const name of Object.keys(cup.pts)) cup.pts[name] += got[name] || 0;
  cup.log.push(place); cup.i++;
  return got;
}
/** Leader first; the player wins a tie. */
export const cupTable = (cup) => Object.entries(cup.pts).sort((a, b) => b[1] - a[1] || (b[0] === 'me') - (a[0] === 'me'));
export const cupPlace = (cup) => cupTable(cup).findIndex(([name]) => name === 'me') + 1;
export const cupPrize = (def, place) => Math.round(def.cash * [0, 1, .4, .2, 0][place]);

const count = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
const stat = (key) => (s) => s.stat?.[key] || 0;
export const FEATS = [
  ['win1', _L('Первая кровь'), _L('Выиграй заезд'), 1, 500, stat('wins')],
  ['win25', _L('Ночная смена'), _L('Выиграй 25 заездов'), 25, 5000, stat('wins')],
  ['win100', _L('Легенда улиц'), _L('Выиграй 100 заездов'), 100, 20000, stat('wins')],
  ['boss1', _L('Имя в списке'), _L('Победи первого босса'), 1, 1000, (s) => s.beaten.length],
  ['boss5', _L('Половина пути'), _L('Победи пятерых боссов'), 5, 5000, (s) => s.beaten.length],
  ['boss10', _L('Список закрыт'), _L('Победи всех десятерых'), 10, 25000, (s) => s.beaten.length],
  ['cup1', _L('Первый кубок'), _L('Выиграй любой кубок'), 1, 3000, (s) => Object.values(s.cups || {}).filter((p) => p === 1).length],
  ['cup5', _L('Полная полка'), _L('Выиграй все пять кубков'), 5, 30000, (s) => Object.values(s.cups || {}).filter((p) => p === 1).length],
  ['near100', _L('Впритирку'), _L('100 обгонов впритирку'), 100, 3000, stat('near')],
  ['drift50', _L('Дым над городом'), _L('Набери 50 000 очков дрифта'), 50000, 5000, stat('drift')],
  ['esc1', _L('Не сегодня'), _L('Уйди от погони'), 1, 1000, stat('escape')],
  ['esc10', _L('Призрак на радаре'), _L('Уйди от 10 погонь'), 10, 8000, stat('escape')],
  ['down10', _L('Таран'), _L('Выбей 10 полицейских машин'), 10, 6000, stat('takedown')],
  ['star12', _L('Звёздная ночь'), _L('Собери 12 звёзд в испытаниях'), 12, 5000, (s) => count(s.stars)],
  ['km200', _L('Двести до рассвета'), _L('Проедь 200 км'), 200, 5000, stat('km')],
  ['cars5', _L('Свой гараж'), _L('Собери 5 машин'), 5, 4000, (s) => 1 + s.beaten.filter((r) => r > 1).length + (s.owned || []).length],
  ['cars15', _L('Коллекционер'), _L('Собери 15 машин'), 15, 15000, (s) => 1 + s.beaten.filter((r) => r > 1).length + (s.owned || []).length],
  ['photo1', _L('Хороший кадр'), _L('Сохрани снимок в фоторежиме'), 1, 500, stat('photo')],
].map(([id, name, goal, target, cash, value]) => ({ id, name, goal, target, cash, value }));

/** Pays every feat reached since the last call and returns them. */
export function claimFeats(save) {
  const done = save.feats ||= {}, fresh = [];
  for (const f of FEATS) if (!done[f.id] && f.value(save) >= f.target) { done[f.id] = 1; save.cash += f.cash; fresh.push(f); }
  return fresh;
}
