# Пакет OWEDRIVE для itch.io

| Файл | Назначение |
| --- | --- |
| [cover.png](cover.png) | Обложка каталога · PNG · 1402 × 1122 |
| [banner.png](banner.png) | Баннер страницы · PNG · 2172 × 724 |
| [background.png](background.png) | Фон страницы · PNG · 1672 × 941 |
| [page.en.md](page.en.md) | Английский текст страницы |
| [page.ru.md](page.ru.md) | Русский текст страницы |

На обложке, баннере и фоне — промоиллюстрации, созданные для OWEDRIVE с помощью генеративного ИИ.

## Карточка проекта

| Поле | Значение |
| --- | --- |
| Title | OWEDRIVE |
| Project URL | `owedrive` |
| Classification | Games |
| Kind of project | HTML Game |
| Genre | Racing |
| Suggested tags | 3D, Arcade, Cars, Driving, Open World, Racing, Retro, Singleplayer |
| Theme colors | BG `#101114`, BG2 `#17181c`, текст `#f4f2ec`, ссылки `#ff852e` |

Для международной страницы используйте английское описание. Игра запускается на английском, русский включается кнопкой EN · RU на титульном экране или в паузе. Ссылку на [авторов музыки и лицензии](../../CREDITS.md) можно добавить внизу описания.

## Оформление страницы

В редакторе **Edit Theme** загрузите `banner.png` как шапку, а `background.png` как фон. Фон рассчитан на широкие экраны: слева видна эстакада в холодных тонах, справа — городские фонари. Тёмная середина остаётся под центральной колонкой.

| Настройка темы | Значение |
| --- | --- |
| BG | `#101114` |
| BG2 | `#17181c` |
| BG2 Alpha | 96% |
| Text | `#f4f2ec` |
| Link | `#ff852e` |
| Background image | По центру, без повторения |

## Скриншоты

В папке [screenshots](screenshots/) — шесть кадров 1280 × 720 из английской версии: титул, Чёрный список, гараж с винилом, город, карта района, гонка.

## Веб-сборка для itch.io

ZIP собирается одной командой из корня репозитория (после `bash build.sh`):

```
python3 make_itch.py
```

Получится `dist/owedrive-itch.zip` (~100 МБ): `index.html` в корне, папки `cars`, `tex` (только WebP) и `music` (музыка пережата в 112 кбит/с для быстрой загрузки), плюс `CREDITS.md`. Офлайн-файл в архив не входит — он больше лимита itch.io в 200 МБ на файл.

Настройки на itch.io:
- Kind of project: **HTML**, у загруженного ZIP отметить **This file will be played in the browser**.
- Embed options: размер **1280 × 720**, включить **Fullscreen button** и **Mobile friendly** (ориентация **Landscape**). Запуск по кнопке (Click to launch) — чтобы звук включался после нажатия.
- В игре есть своя кнопка «Полный экран» на титуле и в паузе.

[Играть в браузере на GitHub Pages](https://belovida.github.io/blacklist/) · [Открыть отдельную офлайн-версию](https://belovida.github.io/blacklist/owedrive-offline.html)
