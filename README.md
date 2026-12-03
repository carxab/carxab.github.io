# AutoCalc Hub — Car & Auto Calculators

Статический англоязычный сайт с 8 автомобильными калькуляторами. Сайт работает без бэкенда, базы данных и платных API: весь расчёт выполняется в браузере посетителя на чистом HTML, CSS и JavaScript.

**Адрес сайта после публикации:** <https://carxab.github.io/>

## Что уже готово

| Файл | Назначение |
| --- | --- |
| `index.html` | Главная страница-хаб с поиском и фильтрацией калькуляторов |
| `calculators/fuel-cost-calculator.html` | Стоимость топлива и поездки, деление чека |
| `calculators/tire-size-calculator.html` | Сравнение шин, клиренс, погрешность спидометра, SVG-схема |
| `calculators/auto-loan-calculator.html` | Платёж по автокредиту, налог, trade-in, переплата |
| `calculators/lease-vs-buy-calculator.html` | Лизинг против покупки с учётом остаточной стоимости |
| `calculators/ev-charging-calculator.html` | Стоимость зарядки EV против бензина |
| `calculators/quarter-mile-calculator.html` | Оценка 0–60 mph, 1/4 мили и скорости на финише |
| `calculators/car-depreciation-calculator.html` | Обесценивание по годам и пробегу, график и таблица |
| `calculators/engine-displacement-calculator.html` | Рабочий объём двигателя и степень сжатия |
| `about.html`, `privacy-policy.html`, `terms.html`, `contact.html` | Обязательные страницы для Google AdSense |
| `sitemap.xml`, `robots.txt`, `ads.txt` | SEO и заготовка для рекламы |
| `.github/workflows/seo.yml` | Автообновление дат `<lastmod>` в `sitemap.xml` |

Все калькуляторы поддерживают переключатель **US / Metric** (где он применим), сохраняют выбор единиц в `localStorage`, пересчитывают результат при каждом изменении поля и умеют копировать результат или ссылку с уже введёнными значениями.

## 1. Локальный просмотр

~~~bash
cd путь/к/папке/сайта
python -m http.server 8000
~~~

Откройте <http://localhost:8000/>. Можно также просто открыть `index.html` в браузере — сайт не требует сборки.

## 2. Публикация репозитория на GitHub

Все файлы уже лежат в папке проекта. Если репозиторий `carxab/carxab.github.io` пустой, выполните из папки проекта:

~~~bash
git init
git add .
git commit -m "Initial release: AutoCalc Hub"
git branch -M main
git remote add origin https://github.com/carxab/carxab.github.io.git
git push -u origin main
~~~

Если `origin` уже настроен, достаточно:

~~~bash
git add .
git commit -m "Initial release: AutoCalc Hub"
git push origin main
~~~

## 3. Включить GitHub Pages

1. Откройте репозиторий `carxab/carxab.github.io` на GitHub.
2. Перейдите в **Settings → Pages**.
3. В разделе **Build and deployment** выберите **Source: Deploy from a branch**.
4. Укажите **Branch: main**, папку **/ (root)** и нажмите **Save**.
5. Через 1–2 минуты сайт будет доступен по адресу <https://carxab.github.io/>.

Проверка: откройте главную и один калькулятор, затем проверьте страницы `privacy-policy.html` и `contact.html`. Если сайт отдаёт 404, подождите пару минут и обновите страницу.

> Если позже вы подключите собственный домен, замените базовый адрес `https://carxab.github.io` во всех файлах (`canonical`, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`). Для этого удобно выполнить поиск по строке `carxab.github.io` и заменить её на новый домен.

## 4. Google Search Console

1. Откройте <https://search.google.com/search-console/> и добавьте свойство **URL prefix**: `https://carxab.github.io/`.
2. Подтвердите права через **HTML tag**. Вставьте выданный Google тег в `<head>` каждой страницы — в шаблоне уже оставлено место с комментарием `<!-- Google Search Console: paste the HTML verification tag here ... -->`. Тег нужно вставить на главную и на все страницы сайта, затем нажать **Verify**.
3. После подтверждения откройте **Sitemaps**, введите `sitemap.xml` и отправьте.
4. Через несколько дней проверьте **Pages** и **Coverage**, чтобы убедиться, что все 13 страниц проиндексированы.

## 5. Google AdSense

1. Подайте заявку на <https://adsense.google.com/> после того, как сайт проиндексируется и получит первый органический трафик (обычно 2–3 недели).
2. После одобрения вставьте выданный код в каждый рекламный контейнер. В разметке уже есть слоты:
   - `data-slot="top-banner"` — верх страницы;
   - `data-slot="in-content"` — между калькулятором и текстом;
   - `data-slot="sidebar"` — боковая колонка;
   - `data-slot="bottom"` — низ страницы.
   Найдите комментарии `<!-- INSERT GOOGLE ADSENSE CODE HERE -->` и замените их кодом объявления. Пустые контейнеры скрыты через CSS, поэтому до подключения рекламы вёрстка не ломается.
3. Скопируйте точную строку продавца из **AdSense → Sites → ads.txt** и замените ею содержимое файла `ads.txt` (сейчас там только комментарий-пример).
4. Проверьте страницу **Privacy & messaging**: для трафика из ЕЭЗ, Великобритании и Швейцарии AdSense требует сертифицированную CMP. Настройте её в AdSense и обновите `privacy-policy.html`, когда платформа будет подключена.
5. Cookie-баннер на сайте уже есть: он сохраняет выбор в `localStorage` и не блокирует калькуляторы. Ссылка **Cookie settings** в футере позволяет изменить выбор.

## 6. Автообновление `lastmod` в sitemap.xml

Файл `.github/workflows/seo.yml` запускается при пуше в `main`, если изменились HTML-файлы или `sitemap.xml`. Он берёт дату последнего коммита каждого файла и обновляет `<lastmod>`.

Что нужно включить один раз:

1. **Settings → Actions → General → Workflow permissions**.
2. Выберите **Read and write permissions** и нажмите **Save**. Без этого шага шаг `git push` в workflow не сможет обновить `sitemap.xml`.
3. Проверьте работу во вкладке **Actions → Auto-Update Sitemap Lastmod → Run workflow**.

Коммит делает `github-actions[bot]`, поэтому новый пуш не запускает workflow по кругу. GitHub Pages автоматически переопубликует сайт после коммита.

## 7. Безопасность

Токен GitHub, который использовался для загрузки, был отправлен в чат. После публикации **отзовите его** в GitHub: **Settings → Developer settings → Personal access tokens** → удалите или отзовите старый токен. Для дальнейших пушей создайте новый токен с минимальными правами (`repo`) или используйте GitHub Desktop / GitHub CLI.

Не коммитьте токены, пароли и ключи в репозиторий. В проекте нет `.env` и секретов.

## Структура проекта

~~~
.
├── index.html
├── about.html
├── privacy-policy.html
├── terms.html
├── contact.html
├── sitemap.xml
├── robots.txt
├── ads.txt
├── README.md
├── assets/
│   ├── css/style.css
│   └── js/
│       ├── common.js
│       ├── fuel-cost.js
│       ├── tire-size.js
│       ├── auto-loan.js
│       ├── lease-vs-buy.js
│       ├── ev-charging.js
│       ├── quarter-mile.js
│       ├── car-depreciation.js
│       └── engine-displacement.js
├── calculators/
│   └── … восемь страниц калькуляторов …
└── .github/workflows/seo.yml
~~~

## Ограничения

Все результаты — оценочные. Кредитные, лизинговые и страховые условия зависят от кредитора, штата и кредитной истории. Реальный расход топлива, износ шин и обесценивание зависят от условий эксплуатации и рынка. Сайт не является финансовым, юридическим или налоговым советником.
