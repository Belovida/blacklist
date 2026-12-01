# Пакет OWEDRIVE для itch.io

| Файл | Назначение |
| --- | --- |
| [cover.png](cover.png) | Обложка каталога · PNG · 1402 × 1122 |
| [banner.png](banner.png) | Баннер страницы · PNG · 2172 × 724 |
| [page.en.md](page.en.md) | Английский текст страницы |
| [page.ru.md](page.ru.md) | Русский текст страницы |

На обложке и баннере — промоиллюстрации, созданные для OWEDRIVE с помощью генеративного ИИ.

## Карточка проекта

| Поле | Значение |
| --- | --- |
| Title | OWEDRIVE |
| Project URL | `owedrive` |
| Classification | Games |
| Kind of project | HTML Game |
| Genre | Racing |
| Suggested tags | 3D, Arcade, Cars, Driving, Open World, Racing, Retro, Singleplayer |
| Theme colors | Фон `#101114`, текст `#f4f2ec`, акцент `#ff5b16` |

Для международной страницы используйте английское описание. Интерфейс и диалоги этой сборки на русском. Ссылку на [авторов музыки и лицензии](../../CREDITS.md) можно добавить внизу описания.

## Веб-сборка

Скачайте и распакуйте [артефакт owedrive-web](https://github.com/Belovida/blacklist/actions/runs/46741119836/artifacts/15537481972). Готовый ZIP для itch.io должен содержать `index.html` в корне и папки `cars`, `tex` и `music`. Автономный HTML со всеми встроенными ресурсами занимает 269,8 МБ и превышает лимит itch.io в 200 МБ на один распакованный файл.

В Windows откройте PowerShell в папке с распакованным `index.html` и выполните:

```powershell
Compress-Archive -Path index.html,cars,tex,music -DestinationPath OWEDRIVE-itch.zip
```

Загрузите `OWEDRIVE-itch.zip` как HTML5-сборку и отметьте запуск в браузере. Выберите запуск по кнопке. Игра поддерживает сенсорное управление в горизонтальной ориентации. Перед включением мобильного режима проверьте запуск в окне itch.io. [Инструкция itch.io для HTML5-игр](https://itch.io/docs/creators/html5).

[Играть в браузере на GitHub Pages](https://belovida.github.io/blacklist/) · [Открыть отдельную офлайн-версию](https://belovida.github.io/blacklist/owedrive-offline.html)
