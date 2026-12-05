/* Экраны приложения. Каждый вид возвращает промис {title, html, after?} */
(function (global) {
  'use strict';

  var esc = UI.esc, num = UI.num;

  /* ======================= ГЛАВНАЯ ======================= */

  function home() {
    return DB.loadAll(['ops', 'guide']).then(function (res) {
      var ops = res[0].ops, guide = res[1];
      var hard = ops.slice(-5).reverse();

      var html =
        '<div class="hero">' +
          '<span class="hero-badge">Boom Beach</span>' +
          '<h1>Справочник опергруппы</h1>' +
          '<p>Операции, войска, прототипы, оборона и расчёт энергии канонерки.</p>' +
        '</div>' +

        '<div class="searchbar" data-href="#/search">' +
          '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
          '<input readonly placeholder="Найти юнит, оборонку, операцию…">' +
        '</div>' +

        UI.secTitle('Разделы') +
        UI.tiles([
          { img: 'img/operation.webp', title: 'Операции', sub: '24 операции, интел, очки силы', href: '#/ops' },
          { img: 'img/gunboat.webp', title: 'Калькулятор', sub: 'Энергия канонерки и снос целей', href: '#/calc' },
          { img: 'img/tank.webp', title: 'Войска', sub: '13 юнитов по уровням', href: '#/cat/troops' },
          { img: 'img/dr-vitamin.webp', title: 'Прототипы', sub: '20 прото-войск', href: '#/cat/proto_troops' },
          { img: 'img/cannon.webp', title: 'Оборона', sub: 'Что и в каком порядке сносить', href: '#/cat/defenses' },
          { img: 'img/warrior.webp', title: 'Связки и схемы', sub: 'Солянки, оборона базы', href: '#/guide/combos' }
        ]) +

        UI.secTitle('Тяжёлые операции', { href: '#/ops', title: 'все' }) +
        hard.map(function (o) {
          return UI.rowItem({
            title: o.ru,
            sub: '№' + o.n + ' · ' + o.bases + ' баз · ' + o.fp + ' очков силы',
            href: '#/op/' + o.n
          });
        }).join('') +

        UI.secTitle('Гайды', { href: '#/more', title: 'ещё' }) +
        guide.articles.slice(0, 4).map(function (a) {
          return UI.rowItem({ title: a.title, sub: a.sub, href: '#/guide/' + a.id });
        }).join('') +

        '<button class="row" data-href="#/tickets" style="margin-top:14px">' +
          '<span class="t-ico" style="width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:var(--surface-2);border:1px solid var(--line);font-style:normal;font-size:20px">💬</span>' +
          '<span class="rt"><b>Задачи и идеи</b><span>Что поправить в справочнике — оставь предложение</span></span>' +
          '<span class="chev">›</span>' +
        '</button>' +

        '<button class="ai-cta" data-href="#/ai">' +
          '<span class="ico">🤖</span>' +
          '<span class="t"><b>Спросить ИИ-помощника</b><span>Связки, оборона, операции — ответ сразу</span></span>' +
          '<span class="chev">›</span>' +
        '</button>' +

        '<div class="src tiny">Данные с англоязычной вики Boom Beach · схемы из чата опергруппы</div>';

      return { title: 'Опергруппа', html: html };
    });
  }

  /* ======================= ОПЕРАЦИИ ======================= */

  var opTfSize = UI.store.get('bb_tf', '25');

  function ops(params) {
    return DB.loadAll(['ops', 'guide']).then(function (res) {
      var data = res[0];
      var tab = (params && params.tab) || 'list';

      var tabs = UI.seg([
        { v: 'list', t: 'Операции' },
        { v: 'rules', t: 'Как играть' },
        { v: 'order', t: 'Порядок атак' },
        { v: 'bases', t: 'Про базы' },
        { v: 'sab', t: 'Саботаж' }
      ], tab, 'data-optab');

      var body = '';
      if (tab === 'list') {
        body =
          '<div class="sec-title" style="margin-top:14px"><span>Размер опергруппы</span></div>' +
          UI.seg([
            { v: '5', t: '5 игроков' }, { v: '10', t: '10' },
            { v: '25', t: '25' }, { v: '50', t: '50' }
          ], opTfSize, 'data-tf') +
          '<div class="tiny" style="margin:7px 2px 10px">Цена интела зависит от максимального размера группы, а не от числа тех, кто онлайн. ОС — очки силы, нажми на строку для подробностей.</div>' +
          '<div id="ops-table"></div>';
      } else if (tab === 'sab') {
        body =
          '<div class="card" style="margin-top:12px">' +
            '<p class="tiny" style="margin:0 0 10px">Офицер, соруководитель или лидер может за интел уничтожить случайное оборонительное здание на базе операции. Выбрать конкретное здание нельзя, каждый следующий саботаж дороже.</p>' +
            UI.table(['Саботаж', 'Интел', 'Всего интела'],
              data.sabotage.map(function (s) { return [s.n, s.cost, s.total]; })) +
          '</div>';
      } else {
        var wantId = tab === 'rules' ? 'op-flow' : (tab === 'bases' ? 'power-bases' : 'op-order');
        var art = res[1].articles.filter(function (a) { return a.id === wantId; })[0];
        body = '<div class="article" style="margin-top:12px">' + renderBlocks(art.blocks) + '</div>' +
          (tab === 'bases'
            ? UI.rowItem({ title: 'Каталог баз', sub: 'Схемы разведки из чата', href: '#/bases' })
            : '') +
          UI.rowItem({ title: 'Все гайды', sub: 'Связки войск, энергия, ошибки', href: '#/more' });
      }

      return {
        title: 'Операции',
        html: tabs + body,
        after: function (root) {
          if (tab === 'list') drawOpsTable(root, data.ops);
          root.querySelectorAll('[data-optab]').forEach(function (b) {
            b.onclick = function () { App.go('#/ops?tab=' + b.dataset.optab); };
          });
          root.querySelectorAll('[data-tf]').forEach(function (b) {
            b.onclick = function () {
              opTfSize = b.dataset.tf;
              UI.store.set('bb_tf', opTfSize);
              root.querySelectorAll('[data-tf]').forEach(function (x) { x.classList.toggle('on', x === b); });
              drawOpsTable(root, data.ops);
              UI.haptic('sel');
            };
          });
        }
      };
    });
  }

  function drawOpsTable(root, list) {
    var box = root.querySelector('#ops-table');
    if (!box) return;
    var html = '<div class="tablewrap"><table class="ops"><thead><tr>' +
      ['Операция', 'Интел', 'ОС', 'Баз'].map(function (h) { return '<th>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      list.map(function (o) {
        return '<tr data-op="' + o.n + '">' +
          '<td class="opname"><b>' + o.n + '. ' + esc(o.ru) + '</b>' +
          '<span class="en">' + esc(o.en) + '</span></td>' +
          '<td class="num">' + esc(o.intel[opTfSize]) + '</td>' +
          '<td class="num">' + esc(o.fp) + '</td>' +
          '<td class="num">' + esc(o.bases) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    box.innerHTML = html;
    box.querySelectorAll('[data-op]').forEach(function (tr) {
      tr.onclick = function () { App.go('#/op/' + tr.dataset.op); };
    });
  }

  /* --- страница одной операции --- */

  function operation(n) {
    return DB.loadAll(['ops', 'bases']).then(function (res) {
      var o = res[0].ops.filter(function (x) { return String(x.n) === String(n); })[0];
      if (!o) return { title: 'Операция', html: '<div class="empty"><i>🤷</i>Такой операции нет</div>' };
      var bases = res[1].filter(function (b) { return (b.ops || []).indexOf(o.n) >= 0; });

      var html =
        '<div class="hero" style="background:linear-gradient(135deg,var(--gold-soft),transparent)">' +
          '<span class="hero-badge">Операция №' + o.n + '</span>' +
          '<h1>' + esc(o.ru) + '</h1>' +
          '<p>' + esc(o.en) + (o.note ? ' · ' + esc(o.note) : '') + '</p>' +
        '</div>' +

        '<div class="statgrid">' +
          stat('Силовых баз', o.bases) +
          stat('Очки силы', o.fp) +
        '</div>' +

        UI.secTitle('Цена интела') +
        UI.table(['ОПГ 5', 'ОПГ 10', 'ОПГ 25', 'ОПГ 50'],
          [[o.intel['5'], o.intel['10'], o.intel['25'], o.intel['50']]]) +

        UI.secTitle('Базы этой операции');

      if (bases.length) {
        html += basesGrid(bases) +
          '<div class="tiny" style="margin:9px 2px">' + bases.length + ' типов баз. Состав операции меняется ' +
          'при каждом запуске — здесь всё, что встречалось: разведка из чата и кадры из видео-разборов.</div>';
      } else {
        html += '<div class="card"><p style="margin:0 0 10px;font-size:13.5px;color:var(--muted);line-height:1.5">' +
          'Для этой операции базы ещё не отмечены. Набор баз генерируется заново при каждом запуске, ' +
          'поэтому список собирается по скриншотам разведки.</p>' +
          '<div class="tiny">Как добавить: скрин разведки базы → <code>webapp/img/bases/</code>, ' +
          'строка в <code>webapp/content/bases.json</code> с номером операции ' + o.n + '.</div></div>' +
          UI.rowItem({ title: 'Все известные базы', sub: 'Каталог со схемами', href: '#/bases' });
      }

      html += UI.secTitle('Пригодится') +
        UI.rowItem({ title: 'Порядок атак на базе', sub: 'Что сносить первым и чем', href: '#/ops?tab=order' }) +
        UI.rowItem({ title: 'Про силовые базы', sub: 'Почему они каждый раз разные', href: '#/ops?tab=bases' }) +
        '<div class="tiny" style="margin-top:14px">Операция длится 23 ч 55 мин. У каждого игрока одна атака. ' +
        'Урон по базам сохраняется между атаками.</div>';

      return { title: o.ru, html: html };
    });
  }

  /* --- каталог баз --- */

  function basesGrid(list) {
    return '<div class="base-grid">' + list.map(function (b) {
      var s = b.shots[0] || {};
      return '<button class="base-card" data-href="#/base/' + esc(b.id) + '">' +
        (s.thumb ? '<img loading="lazy" src="' + esc(s.thumb) + '" alt="">' : '') +
        '<span class="bc-t"><b>' + esc(b.name) + '</b>' +
        '<span>' + (s.fp ? s.fp + ' ОС' : '') + (s.lvl ? ' · ур. ' + s.lvl : '') +
        (b.shots.length > 1 ? ' · ' + b.shots.length + ' варианта' : '') + '</span></span>' +
        '</button>';
    }).join('') + '</div>';
  }

  function bases() {
    return DB.loadAll(['bases', 'ops']).then(function (res) {
      var list = res[0], ops = res[1].ops;
      var html =
        '<div class="hero" style="background:linear-gradient(135deg,var(--red-soft),transparent)">' +
          '<span class="hero-badge">схемы</span><h1>Силовые базы</h1>' +
          '<p>' + list.length + ' баз со скриншотами разведки. Нажми на базу, чтобы посмотреть схему целиком.</p>' +
        '</div>' +
        '<div class="card" style="margin-bottom:12px"><div class="tiny">' +
          'Готовых расстановок в интернете не существует: база собирается заново при каждом запуске операции, ' +
          'меняются и уровни обороны. Тип базы (например «Лабиринт» или «Мантикора») узнаётся по общему рисунку — ' +
          'единственный источник схем это разведка нашего чата. Скрин разведки → <code>webapp/img/bases/</code> + ' +
          'строка в <code>webapp/content/bases.json</code>, и база появится в каталоге и на странице своей операции.' +
        '</div></div>' +
        '<div class="searchbar" style="margin-bottom:10px">' +
          '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
          '<input id="b-q" placeholder="Название базы">' +
        '</div>' +
        '<div id="b-grid"></div>';
      return {
        title: 'Базы', html: html,
        after: function (root) {
          var inp = root.querySelector('#b-q');
          function draw() {
            var q = inp.value.trim().toLowerCase();
            var f = list.filter(function (b) { return !q || b.name.toLowerCase().indexOf(q) >= 0; });
            root.querySelector('#b-grid').innerHTML = f.length
              ? basesGrid(f)
              : '<div class="empty"><i>🔍</i>Ничего не нашлось</div>';
          }
          inp.oninput = draw;
          draw();
        }
      };
    });
  }

  function base(id) {
    return DB.loadAll(['bases', 'ops']).then(function (res) {
      var b = res[0].filter(function (x) { return x.id === id; })[0];
      if (!b) return { title: 'База', html: '<div class="empty"><i>🤷</i>Такой базы нет</div>' };
      var ops = res[1].ops;
      var onOps = (b.ops || []).map(function (n) {
        var o = ops.filter(function (x) { return x.n === n; })[0];
        return o ? { n: n, ru: o.ru } : null;
      }).filter(Boolean);

      var maxFp = Math.max.apply(null, b.shots.map(function (s) { return s.fp || 0; }));
      var lvls = b.shots.map(function (s) { return s.lvl; }).filter(Boolean);

      var html =
        '<div class="hero" style="background:linear-gradient(135deg,var(--red-soft),transparent)">' +
          '<span class="hero-badge">силовая база</span><h1>' + esc(b.name) + '</h1>' +
          '<p>' + (b.from === 'video' ? 'Схема из видео-разбора' : 'Схема разведки из чата опергруппы')
            + (b.note ? ' · ' + esc(b.note) : '') + '</p>' +
        '</div>' +

        '<div class="statgrid">' +
          stat('Очки силы', maxFp || '—') +
          stat('Уровень базы', lvls.length ? (Math.min.apply(null, lvls) === Math.max.apply(null, lvls)
            ? lvls[0] : Math.min.apply(null, lvls) + '–' + Math.max.apply(null, lvls)) : '—') +
        '</div>' +

        UI.secTitle('Схема' + (b.shots.length > 1 ? 'ы (' + b.shots.length + ')' : '')) +
        b.shots.map(function (s, i) {
          var meta = [];
          if (s.lvl) meta.push('ур. ' + s.lvl);
          if (s.fp) meta.push(s.fp + ' очков силы');
          if (s.date) meta.push(esc(s.date));
          return '<div class="base-shot" data-shot="' + i + '">' +
            '<img loading="lazy" src="' + esc(s.img) + '" alt="">' +
            '<div class="bs-meta">' + meta.join(' · ') +
            ' <span class="bs-hint">нажми, чтобы открыть</span></div></div>';
        }).join('') +

        (b.video
          ? UI.rowItem({ title: '🎬 Видео: как её закрывают', sub: b.video.t, href: b.video.u })
          : '') +

        UI.secTitle('Встречается на операциях');

      if (onOps.length) {
        html += onOps.map(function (o) {
          return UI.rowItem({ title: '№' + o.n + ' · ' + o.ru, sub: 'Открыть операцию', href: '#/op/' + o.n });
        }).join('');
      } else {
        html += '<div class="card"><div class="tiny">Операция ещё не отмечена. ' +
          'Открой <code>webapp/content/bases.json</code>, найди «' + esc(b.name) +
          '» и впиши номер операции в <code>"ops"</code> — база появится на её странице.</div></div>';
      }

      html += UI.rowItem({ title: 'Все базы', sub: 'Каталог схем', href: '#/bases' });

      return {
        title: b.name, html: html,
        after: function (root) {
          root.querySelectorAll('[data-shot]').forEach(function (el) {
            el.onclick = function () {
              var s = b.shots[+el.dataset.shot];
              UI.lightbox(s.img, b.name + ' · ур. ' + s.lvl + ' · ' + s.fp + ' очков силы');
            };
          });
        }
      };
    });
  }

  function stat(label, value) {
    return '<div class="stat"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }

  /* ======================= КАТАЛОГ ======================= */

  function catalog(key) {
    var meta = DB.catalogOf(key);
    return DB.load(key).then(function (list) {
      var html = '';
      if (key === 'meta') {
        html = list.map(function (e) {
          return UI.rowItem({ title: e.ru, sub: e.en, img: e.img, href: '#/p/meta/' + e.id });
        }).join('');
      } else {
        html = UI.unitGrid(list, key);
      }
      var others = DB.CATALOG.filter(function (c) { return c.key !== key && c.key !== 'meta'; });
      html += UI.secTitle('Другие разделы') +
        '<div class="grid g2">' + others.map(function (c) {
          return '<button class="tile accent-' + c.accent + '" data-href="#/cat/' + c.key + '">' +
            '<i>' + c.icon + '</i><b>' + esc(c.title) + '</b></button>';
        }).join('') + '</div>';
      return { title: meta.title, html: html };
    });
  }

  /* ======================= КАРТОЧКА ======================= */

  function detail(group, id) {
    return Promise.all([
      DB.loadAll([group, 'ru_text']),
      DB.load('ru_wiki').catch(function () { return {}; })
    ]).then(function (res) {
      var list = res[0][0], ruText = res[0][1], wikiRu = res[1];
      var ru = ruText[group + ':' + id];
      var wRu = wikiRu[group + ':' + id] || {};
      var e = list.filter(function (x) { return x.id === id; })[0];
      if (!e) return { title: 'Не найдено', html: '<div class="empty"><i>🤷</i>Такой страницы нет</div>' };

      var lvls = e.levels;
      var maxL = lvls ? CALC.maxLevel(e) : 0;
      var minL = 1;
      if (lvls) {
        lvls.rows.forEach(function (r) {
          var n = CALC.toNum(r[0]);
          if (!isNaN(n) && n < minL) minL = n;
        });
      }
      var startL = Math.min(maxL, 10) || 1;
      var lvlWord = lvls && /марка/i.test(lvls.headers[0]) ? 'Марка' : 'Ур.';

      var infoKeys = Object.keys(e.info || {});
      var head =
        '<div class="detail-head">' +
          '<div class="art">' + (e.img ? '<img src="' + esc(e.img) + '" alt="">' : '🏝️') + '</div>' +
          '<div><h2>' + esc(e.ru) + '</h2>' +
          '<div class="en">' + esc(e.en) + '</div>' +
          '</div>' +
        '</div>';

      var ruHtml = '';
      if (ru) {
        ruHtml = '<div class="card ru-sum"><p>' + esc(ru.s) + '</p>' +
          ((ru.p && ru.p.length) || (ru.m && ru.m.length)
            ? '<div class="pm">' +
              (ru.p || []).map(function (x) { return '<div class="pm-i plus">' + esc(x) + '</div>'; }).join('') +
              (ru.m || []).map(function (x) { return '<div class="pm-i minus">' + esc(x) + '</div>'; }).join('') +
              '</div>' : '') +
          '</div>' +
          ((ru.u && ru.u.length)
            ? '<div class="card" style="margin-top:10px"><div class="card-h">Как играть</div>' +
              '<ul class="use">' + ru.u.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'
            : '');
      }

      /* «Топ-5 прототипов» — мнение из чата опергруппы */
      if (ru && ru.op) {
        var o = ru.op;
        var medals = ['🥇 1 место', '🥈 2 место', '🥉 3 место', '4 место', '5 место'];
        ruHtml += '<div class="card opinion">' +
          '<div class="card-h">🏆 Топ-5 прототипов · ' + esc(medals[o.rank - 1] || o.rank + ' место') + '</div>' +
          '<p class="tiny" style="margin:0 0 9px;color:var(--muted)">Мнение ' + esc(o.by) + '</p>' +
          (o.what && o.what.length
            ? '<div class="tiny" style="margin:0 0 7px;font-weight:700;color:var(--text)">Что делает</div>' +
              '<ul class="use" style="margin-bottom:10px">' + o.what.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
            : '') +
          ((o.p && o.p.length) || (o.m && o.m.length)
            ? '<div class="pm">' +
              (o.p || []).map(function (x) { return '<div class="pm-i plus">' + esc(x) + '</div>'; }).join('') +
              (o.m || []).map(function (x) { return '<div class="pm-i minus">' + esc(x) + '</div>'; }).join('') +
              '</div>' : '') +
          (o.verdict ? '<div class="note tip" style="margin:10px 0 0"><b>Оценка</b>' + esc(o.verdict) + '</div>' : '') +
          '</div>';
      }

      var infoHtml = infoKeys.length
        ? '<div class="card" style="margin-top:10px"><dl class="kv">' + infoKeys.map(function (k) {
            return '<dt>' + esc(k) + '</dt><dd>' + esc(e.info[k]) + '</dd>';
          }).join('') + '</dl></div>'
        : '';

      var lvlHtml = '';
      if (lvls && lvls.rows.length) {
        lvlHtml =
          UI.secTitle('Характеристики по уровням') +
          '<div class="lvlpick">' +
            '<input type="range" id="lv" min="' + minL + '" max="' + maxL + '" value="' + startL + '">' +
            '<span class="lv" id="lvv">' + lvlWord + ' ' + startL + '</span>' +
          '</div>' +
          '<div class="statgrid" id="lvstats"></div>' +
          UI.accordion('Полная таблица', UI.table(lvls.headers, lvls.rows), false);
      }

      var extrasHtml = (e.extras || []).map(function (t) {
        var name = t.title || guessTableName(t.headers);
        return UI.accordion(name, UI.table(t.headers, t.rows), false);
      }).join('');

      var textHtml = (e.text || []).map(function (s) {
        var ruLines = wRu[s.title];
        if (ruLines && ruLines.length) {
          return UI.accordion(s.title, UI.bullets(ruLines),
            !ru && s.title === 'Общая информация');
        }
        return UI.accordion(s.title + ' (англ.)', UI.bullets(s.lines),
          !ru && (s.title === 'Коротко' || s.title === 'Общая информация'));
      }).join('');

      var related = relatedLinks(group, e);

      var html = head + ruHtml + infoHtml + lvlHtml +
        (textHtml ? UI.secTitle(ru
          ? 'Подробно с вики' + ((e.text || []).some(function (s) { return !wRu[s.title]; }) ? ' · часть на англ.' : '')
          : 'Описание и тактика') + textHtml : '') +
        (extrasHtml ? UI.secTitle('Другие таблицы') + extrasHtml : '') +
        related +
        '<div class="src"><a class="link" href="' + esc(e.wiki) + '" target="_blank" rel="noopener">Источник на вики ↗</a></div>';

      return {
        title: e.ru,
        html: html,
        after: function (root) {
          var range = root.querySelector('#lv');
          if (!range) return;
          function paint() {
            var l = parseInt(range.value, 10);
            root.querySelector('#lvv').textContent = lvlWord + ' ' + l;
            var row = null;
            for (var i = 0; i < lvls.rows.length; i++) {
              if (CALC.toNum(lvls.rows[i][0]) === l) { row = lvls.rows[i]; break; }
            }
            var box = root.querySelector('#lvstats');
            if (!row) { box.innerHTML = '<div class="tiny">Нет данных для этого уровня</div>'; return; }
            var cells = [];
            for (var c = 1; c < lvls.headers.length && cells.length < 8; c++) {
              var v = row[c];
              if (!v || v === 'N/A' || v === '-' || v === '—') continue;
              cells.push(stat(lvls.headers[c], v));
            }
            box.innerHTML = cells.join('');
          }
          range.oninput = paint;
          paint();
        }
      };
    });
  }

  function guessTableName(headers) {
    var h = headers.join(' ').toLowerCase();
    if (h.indexOf('всего энергии') >= 0) return 'Цена применений подряд';
    if (h.indexOf('ранг') >= 0) return 'Боевые корабли: ранги';
    if (h.indexOf('жетон') >= 0) return 'Прото-жетоны';
    if (h.indexOf('ур. штаба') >= 0) return 'Доступно по уровням штаба';
    if (h.indexOf('способность') >= 0) return 'Способности по уровням';
    if (h.indexOf('статуи') >= 0) return 'Статуи';
    if (headers[0] === 'Ур.') return 'Вариант для боевых кораблей';
    return 'Дополнительная таблица';
  }

  function relatedLinks(group, e) {
    if (group === 'gunboat' && e.id !== 'gunboat') {
      return UI.secTitle('Пригодится') +
        UI.rowItem({ title: 'Калькулятор канонерки', sub: 'Посчитать энергию и снос цели', href: '#/calc' });
    }
    if (group === 'defenses' || group === 'proto_defenses') {
      return UI.secTitle('Пригодится') +
        UI.rowItem({ title: 'Сколько энергии на снос', sub: 'Открыть калькулятор с этой целью', href: '#/calc?target=' + group + ':' + e.id });
    }
    return '';
  }

  /* ======================= КАНОНЕРКА ======================= */

  function gunboat() {
    return DB.load('gunboat').then(function (list) {
      var gb = list.filter(function (x) { return x.id === 'gunboat'; })[0];
      var abil = list.filter(function (x) { return x.id !== 'gunboat'; });

      var html =
        '<div class="hero" style="background:linear-gradient(135deg,var(--blue-soft),var(--teal-soft))">' +
          '<span class="hero-badge">Канонерка</span>' +
          '<h1>Энергия канонерки</h1>' +
          '<p>Каждое следующее применение одной способности дороже предыдущего. Разрушенное здание возвращает 3 энергии.</p>' +
        '</div>' +
        UI.rowItem({ title: 'Калькулятор канонерки', sub: 'Энергия, план атаки, снос цели', href: '#/calc' }) +
        UI.secTitle('Способности') +
        '<div class="ab-list">' + abil.map(function (a) {
          var c = CALC.abilityCost(a);
          return '<button class="ab" data-href="#/p/gunboat/' + a.id + '" style="cursor:pointer;text-align:left;font:inherit;color:inherit">' +
            (a.img ? '<img src="' + esc(a.img) + '" alt="">' : '') +
            '<span class="abn"><b>' + esc(a.ru) + '</b>' +
            '<span>старт ' + c.base + ' ⚡ · дальше +' + c.step + ' за применение</span></span>' +
            '<span class="chev">›</span></button>';
        }).join('') + '</div>' +
        (gb ? UI.secTitle('Сама канонерка') + UI.rowItem({ title: gb.ru, sub: 'Запас энергии по уровням', img: gb.img, href: '#/p/gunboat/gunboat' }) : '');

      return { title: 'Канонерка', html: html };
    });
  }

  /* ======================= КАЛЬКУЛЯТОР ======================= */

  function calcView(params) {
    return DB.loadAll(['gunboat', 'defenses', 'proto_defenses', 'buildings']).then(function (res) {
      var gunboats = res[0];
      var st = CALC.loadState();
      if (params && params.target) {
        var p = params.target.split(':');
        if (p.length === 2) { st.target = { group: p[0], id: p[1], lvl: st.target.lvl }; CALC.saveState(st); }
      }
      var tab = (params && params.tab) === 'adv' ? 'adv' : 'simple';

      var gb = gunboats.filter(function (x) { return x.id === 'gunboat'; })[0];
      var gbMax = CALC.maxLevel(gb);

      var abilEntries = {};
      CALC.ABILS.forEach(function (a) {
        abilEntries[a.id] = gunboats.filter(function (x) { return x.id === a.id; })[0];
      });

      function opts(n, sel, label) {
        var s = '';
        for (var i = 1; i <= n; i++) {
          s += '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>' + (label || '') + i + '</option>';
        }
        return s;
      }

      var tabs = UI.seg([
        { v: 'simple', t: 'Быстрый' },
        { v: 'adv', t: 'Подробный' }
      ], tab, 'data-calc-tab');

      var html = tabs;

      if (tab === 'simple') {
        html +=
          '<div class="card" style="margin-top:12px">' +
            '<div class="calc-row">' +
              '<div class="calc-field"><label>Уровень канонерки</label>' +
                '<select id="c-gb">' + opts(gbMax, st.gb) + '</select></div>' +
              '<div class="calc-field"><label>Бонус статуй энергии, %</label>' +
                '<input type="number" id="c-eb" min="0" max="120" step="1" value="' + st.energyBonus + '"></div>' +
            '</div>' +
            '<div class="calc-field" style="margin-bottom:0"><label>Снесено зданий (+3 ⚡ за каждое)</label>' +
              '<input type="number" id="c-dest" min="0" max="80" step="1" value="' + st.destroyed + '"></div>' +
          '</div>' +

          profilesBar(st) +

          '<div class="result" id="c-res"></div>' +
          '<div class="ab-list" id="c-plan"></div>' +

          UI.secTitle('Способности героев') +
          '<div class="ab-list" id="c-hero"></div>' +

          '<div class="src"><button class="chip" id="c-reset">Сбросить</button></div>';
      } else {
        var targetGroups = [
          { key: 'defenses', t: 'Оборона' },
          { key: 'proto_defenses', t: 'Прототипы' },
          { key: 'buildings', t: 'Постройки' }
        ];

        html +=
          '<div class="hero" style="background:linear-gradient(135deg,var(--blue-soft),transparent);margin-top:12px">' +
            '<span class="hero-badge">Калькулятор</span>' +
            '<h1>Канонерка</h1>' +
            '<p>Запас энергии, стоимость способностей и расчёт сноса цели.</p>' +
          '</div>' +

          '<div class="card">' +
            '<div class="calc-row">' +
              '<div class="calc-field"><label>Уровень канонерки</label>' +
                '<select id="c-gb">' + opts(gbMax, st.gb) + '</select></div>' +
              '<div class="calc-field"><label>Бонус энергии, %</label>' +
                '<input type="number" id="c-eb" min="0" max="120" step="1" value="' + st.energyBonus + '"></div>' +
            '</div>' +
            '<div class="calc-field" style="margin-bottom:0"><label>Снесено зданий на базе (+3 ⚡ за каждое)</label>' +
              '<input type="number" id="c-dest" min="0" max="80" step="1" value="' + st.destroyed + '"></div>' +
          '</div>' +

          profilesBar(st) +

          '<div class="result" id="c-res"></div>' +

          UI.secTitle('План применений') +
          '<div class="ab-list" id="c-plan"></div>' +

          UI.secTitle('Способности героев') +
          '<div class="ab-list" id="c-hero"></div>' +

          UI.secTitle('Сколько нужно на цель') +
          '<div class="card">' +
            '<div class="calc-field"><label>Чем бьём</label>' +
              UI.seg([{ v: 'artillery', t: 'Артиллерия' }, { v: 'barrage', t: 'Обстрел' }], st.weapon, 'data-wp') +
            '</div>' +
            '<div class="calc-row">' +
              '<div class="calc-field"><label>Уровень оружия</label><select id="c-wl"></select></div>' +
              '<div class="calc-field"><label>Бонус урона, %</label>' +
                '<input type="number" id="c-db" min="0" max="200" step="1" value="' + st.dmgBonus + '"></div>' +
            '</div>' +
            '<div class="calc-field"><label>Цель</label>' +
              UI.seg(targetGroups.map(function (g) { return { v: g.key, t: g.t }; }), st.target.group, 'data-tg') +
            '</div>' +
            '<div class="calc-field"><label>Что сносим</label><select id="c-tgt"></select></div>' +
            '<div class="calc-row">' +
              '<div class="calc-field"><label>Уровень цели</label><select id="c-tl"></select></div>' +
              '<div class="calc-field"><label>Бонус прочности, %</label>' +
                '<input type="number" id="c-hb" min="0" max="200" step="1" value="' + st.hpBonus + '"></div>' +
            '</div>' +
            '<div id="c-target-res"></div>' +
          '</div>' +

          '<div class="note tip" style="margin-top:12px"><b>Как пользоваться</b>' +
          'Бонусы — это суммарные проценты от статуй, гравировок и эффектов. Если бонусов нет, оставь нули — расчёт пойдёт по базовым цифрам вики.</div>' +

          '<div class="src"><button class="chip" id="c-reset">Сбросить настройки</button></div>';
      }

      return {
        title: 'Калькулятор',
        html: html,
        after: function (root) {
          wireCalc(root, st, gunboats, abilEntries, gb, res, tab);
          root.querySelectorAll('[data-calc-tab]').forEach(function (b) {
            b.onclick = function () { App.go('#/calc?tab=' + b.dataset.calcTab); };
          });
          wireProfiles(root, st, tab);
        }
      };
    });
  }

  /* ---------- профили калькулятора ---------- */

  function profilesBar(st) {
    var list = CALC.loadProfiles();
    var chips = list.map(function (p) {
      return '<span class="chip sm' + (st.profile === p.name ? ' on' : '') + '" data-profile="' + esc(p.name) + '">' +
        esc(p.name) + '</span>';
    }).join('');
    return '<div class="chips" style="margin:12px 0">' + chips +
      '<span class="chip sm" data-profile-save="1">💾 Сохранить</span>' +
      (st.profile ? '<span class="chip sm" data-profile-del="1">🗑</span>' : '') +
    '</div>';
  }

  function wireProfiles(root, st, tab) {
    var go = function () { App.go('#/calc?tab=' + tab); };
    root.querySelectorAll('[data-profile]').forEach(function (c) {
      c.onclick = function () {
        var list = CALC.loadProfiles();
        var p = list.filter(function (x) { return x.name === c.dataset.profile; })[0];
        if (!p) return;
        var d = CALC.defaults();
        var s = Object.assign({}, d, p.state);
        ['plan', 'lv', 'target'].forEach(function (k) { s[k] = Object.assign({}, d[k], p.state[k] || {}); });
        CALC.saveState(s);
        go();
      };
    });
    var saveBtn = root.querySelector('[data-profile-save]');
    if (saveBtn) saveBtn.onclick = function () {
      UI.sheet(
        '<div class="sec-title" style="margin-top:12px">Сохранить пресет</div>' +
        '<div class="card">' +
          '<div class="calc-field"><label>Название</label>' +
            '<input id="pf-name" placeholder="Например: Дымы на воинах / Акк №2" value="' + esc(st.profile || '') + '"></div>' +
          '<button class="chip" id="pf-save" style="width:100%;padding:12px">Сохранить</button>' +
        '</div>'
      );
      var inp = document.getElementById('pf-name');
      var b = document.getElementById('pf-save');
      b.onclick = function () {
        var name = (inp.value || '').trim();
        if (!name) return;
        var list = CALC.loadProfiles().filter(function (x) { return x.name !== name; });
        st.profile = name;
        list.unshift({ name: name, state: CALC.snapshot(st) });
        CALC.saveProfiles(list);
        CALC.saveState(st);
        UI.closeSheet();
        go();
      };
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 80);
    };
    var delBtn = root.querySelector('[data-profile-del]');
    if (delBtn) delBtn.onclick = function () {
      var list = CALC.loadProfiles().filter(function (x) { return x.name !== st.profile; });
      CALC.saveProfiles(list);
      delete st.profile;
      CALC.saveState(st);
      go();
    };
  }

  function wireCalc(root, st, gunboats, abilEntries, gb, res, tab) {
    var groupsData = { defenses: res[1], proto_defenses: res[2], buildings: res[3] };

    function save() { CALC.saveState(st); }

    function renderPlan() {
      var box = root.querySelector('#c-plan');
      box.innerHTML = CALC.ABILS.map(function (a) {
        var e = abilEntries[a.id];
        var c = CALC.abilityCost(e);
        var n = st.plan[a.id] || 0;
        var cost = CALC.costOf(n, c.base, c.step);
        var nextCost = c.base + c.step * n;
        return '<div class="ab">' +
          (e && e.img ? '<img src="' + esc(e.img) + '" alt="">' : '') +
          '<span class="abn"><b>' + esc(a.ru) + '</b>' +
          '<span>' + (n ? n + ' шт · ' + cost + ' ⚡ · следующее ' + nextCost + ' ⚡' : 'старт ' + c.base + ' ⚡, рост +' + c.step) + '</span></span>' +
          '<span class="stepper"><button data-dec="' + a.id + '">−</button>' +
          '<b>' + n + '</b><button data-inc="' + a.id + '">+</button></span>' +
          '</div>';
      }).join('');
      box.querySelectorAll('[data-inc]').forEach(function (b) {
        b.onclick = function () { st.plan[b.dataset.inc] = (st.plan[b.dataset.inc] || 0) + 1; save(); renderPlan(); renderEnergy(); UI.haptic('light'); };
      });
      box.querySelectorAll('[data-dec]').forEach(function (b) {
        b.onclick = function () { st.plan[b.dataset.dec] = Math.max(0, (st.plan[b.dataset.dec] || 0) - 1); save(); renderPlan(); renderEnergy(); UI.haptic('light'); };
      });
    }

    function renderHeroPlan() {
      var box = root.querySelector('#c-hero');
      if (!box) return;
      box.innerHTML = CALC.HEROES.map(function (h) {
        var rows = h.abils.map(function (a) {
          var n = st.heroPlan[a.id] || 0;
          var cost = CALC.costOf(n, a.base, a.step);
          var nextCost = a.base + a.step * n;
          return '<div class="ab">' +
            '<span class="abn"><b>' + esc(a.ru) + '</b>' +
            '<span>' + (n ? n + ' раз · ' + cost + ' ⚡ · следующее ' + nextCost + ' ⚡'
                            : 'старт ' + a.base + ' ⚡, рост +' + a.step) + '</span></span>' +
            '<span class="stepper"><button data-hdec="' + a.id + '">−</button>' +
            '<b>' + n + '</b><button data-hinc="' + a.id + '">+</button></span>' +
          '</div>';
        }).join('');
        return '<div class="ab-hero"><img src="img/' + h.id + '.webp" alt=""><b>' + esc(h.ru) + '</b></div>' + rows;
      }).join('');
      box.querySelectorAll('[data-hinc]').forEach(function (b) {
        b.onclick = function () {
          var id = b.dataset.hinc;
          st.heroPlan[id] = (st.heroPlan[id] || 0) + 1;
          save(); renderHeroPlan(); renderEnergy(); UI.haptic('light');
        };
      });
      box.querySelectorAll('[data-hdec]').forEach(function (b) {
        b.onclick = function () {
          var id = b.dataset.hdec;
          st.heroPlan[id] = Math.max(0, (st.heroPlan[id] || 0) - 1);
          save(); renderHeroPlan(); renderEnergy(); UI.haptic('light');
        };
      });
    }

    function totalEnergy() {
      return CALC.gunboatEnergy(gb, st.gb, st.energyBonus) + (st.destroyed || 0) * 3;
    }

    function spentEnergy() {
      var s = 0;
      CALC.ABILS.forEach(function (a) {
        var c = CALC.abilityCost(abilEntries[a.id]);
        s += CALC.costOf(st.plan[a.id] || 0, c.base, c.step);
      });
      CALC.HEROES.forEach(function (h) {
        h.abils.forEach(function (a) {
          s += CALC.costOf(st.heroPlan[a.id] || 0, a.base, a.step);
        });
      });
      return s;
    }

    function renderEnergy() {
      var tot = totalEnergy(), sp = spentEnergy(), left = tot - sp;
      var pct = tot > 0 ? Math.min(100, Math.round(sp / tot * 100)) : 0;
      var base = CALC.gunboatEnergy(gb, st.gb, 0);
      root.querySelector('#c-res').innerHTML =
        '<div class="tiny">Доступно энергии</div>' +
        '<div class="big">' + tot + ' ⚡</div>' +
        '<div class="energy-bar' + (left < 0 ? ' over' : '') + '"><i style="width:' + pct + '%"></i></div>' +
        '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">' +
          '<span>потрачено ' + sp + '</span>' +
          '<span style="color:' + (left < 0 ? 'var(--red)' : 'var(--teal)') + ';font-weight:700">' +
          (left < 0 ? 'не хватает ' + (-left) : 'остаток ' + left) + ' ⚡</span>' +
        '</div>' +
        '<div class="tiny" style="margin-top:8px">Канонерка ур. ' + st.gb + ': ' + base + ' ⚡' +
        (st.energyBonus ? ' + ' + st.energyBonus + '% статуй' : '') +
        (st.destroyed ? ' + ' + (st.destroyed * 3) + ' ⚡ со снесённых зданий' : '') + '</div>';
    }

    function fillWeaponLevels() {
      var e = abilEntries[st.weapon];
      var max = CALC.maxLevel(e);
      if (!st.lv[st.weapon]) st.lv[st.weapon] = Math.min(max, 15);
      st.lv[st.weapon] = Math.min(st.lv[st.weapon], max);
      var sel = root.querySelector('#c-wl');
      var s = '';
      for (var i = 1; i <= max; i++) s += '<option value="' + i + '"' + (i === st.lv[st.weapon] ? ' selected' : '') + '>Ур. ' + i + '</option>';
      sel.innerHTML = s;
    }

    function fillTargets() {
      var list = (groupsData[st.target.group] || []).filter(function (x) { return x.levels && x.levels.rows.length; });
      var sel = root.querySelector('#c-tgt');
      if (!list.filter(function (x) { return x.id === st.target.id; }).length && list.length) {
        st.target.id = list[0].id;
      }
      sel.innerHTML = list.map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === st.target.id ? ' selected' : '') + '>' + esc(x.ru) + '</option>';
      }).join('');
      fillTargetLevels();
    }

    function currentTarget() {
      var list = groupsData[st.target.group] || [];
      return list.filter(function (x) { return x.id === st.target.id; })[0];
    }

    function fillTargetLevels() {
      var e = currentTarget();
      var max = e ? CALC.maxLevel(e) : 1;
      st.target.lvl = Math.min(st.target.lvl || 1, max);
      var sel = root.querySelector('#c-tl');
      var s = '';
      for (var i = 1; i <= max; i++) s += '<option value="' + i + '"' + (i === st.target.lvl ? ' selected' : '') + '>Ур. ' + i + '</option>';
      sel.innerHTML = s;
    }

    function renderTarget() {
      var e = currentTarget();
      var box = root.querySelector('#c-target-res');
      if (!e) { box.innerHTML = '<div class="tiny">Выбери цель</div>'; return; }
      var hp = CALC.targetHp(e, st.target.lvl, st.hpBonus);
      var dmg = CALC.weaponDamage(abilEntries[st.weapon], st.lv[st.weapon], st.dmgBonus, st.weapon);
      if (isNaN(hp) || isNaN(dmg) || dmg <= 0) {
        box.innerHTML = '<div class="tiny">Для этой пары нет данных в таблицах вики</div>';
        return;
      }
      var shots = Math.ceil(hp / dmg);
      var c = CALC.abilityCost(abilEntries[st.weapon]);
      var energy = CALC.costOf(shots, c.base, c.step);
      var tot = totalEnergy();
      var wname = st.weapon === 'barrage' ? 'обстрела' : 'артиллерии';
      box.innerHTML =
        '<div class="statgrid" style="margin-top:4px">' +
          stat('Прочность цели', num(hp)) +
          stat('Урон за применение', num(dmg)) +
          stat('Нужно ' + wname, shots + ' шт') +
          stat('Энергии', energy + ' ⚡') +
        '</div>' +
        '<div class="tiny" style="margin-top:8px">' +
          (energy <= tot
            ? 'Влезает: после сноса останется ' + (tot - energy) + ' ⚡ (если больше ничего не тратить).'
            : 'Не влезает: не хватает ' + (energy - tot) + ' ⚡. Попробуй другое оружие, уровень или снеси склады ради энергии.') +
          ' Урон по площади может задеть соседние постройки — тогда выстрелов понадобится меньше.' +
        '</div>' +
        '<div style="margin-top:10px">' +
          '<button class="chip" id="c-apply">Добавить ' + shots + ' в план</button>' +
        '</div>';
      var ap = box.querySelector('#c-apply');
      if (ap) ap.onclick = function () {
        st.plan[st.weapon] = (st.plan[st.weapon] || 0) + shots;
        save(); renderPlan(); renderEnergy(); UI.haptic('medium');
      };
    }

    function repaintAll() {
      renderEnergy();
      if (tab !== 'simple') renderTarget();
    }

    root.querySelector('#c-gb').onchange = function (ev) { st.gb = +ev.target.value; save(); repaintAll(); };
    root.querySelector('#c-eb').oninput = function (ev) { st.energyBonus = +ev.target.value || 0; save(); repaintAll(); };
    root.querySelector('#c-dest').oninput = function (ev) { st.destroyed = +ev.target.value || 0; save(); repaintAll(); };

    if (tab !== 'simple') {
      root.querySelector('#c-db').oninput = function (ev) { st.dmgBonus = +ev.target.value || 0; save(); renderTarget(); };
      root.querySelector('#c-hb').oninput = function (ev) { st.hpBonus = +ev.target.value || 0; save(); renderTarget(); };
      root.querySelector('#c-wl').onchange = function (ev) { st.lv[st.weapon] = +ev.target.value; save(); renderTarget(); };
      root.querySelector('#c-tgt').onchange = function (ev) { st.target.id = ev.target.value; save(); fillTargetLevels(); renderTarget(); };
      root.querySelector('#c-tl').onchange = function (ev) { st.target.lvl = +ev.target.value; save(); renderTarget(); };

      root.querySelectorAll('[data-wp]').forEach(function (b) {
        b.onclick = function () {
          st.weapon = b.dataset.wp; save();
          root.querySelectorAll('[data-wp]').forEach(function (x) { x.classList.toggle('on', x === b); });
          fillWeaponLevels(); renderTarget(); UI.haptic('sel');
        };
      });
      root.querySelectorAll('[data-tg]').forEach(function (b) {
        b.onclick = function () {
          st.target.group = b.dataset.tg; save();
          root.querySelectorAll('[data-tg]').forEach(function (x) { x.classList.toggle('on', x === b); });
          fillTargets(); renderTarget(); UI.haptic('sel');
        };
      });
    }

    root.querySelector('#c-reset').onclick = function () {
      UI.store.del('bb_calc_v1');
      App.go('#/calc?tab=' + (tab || 'simple'), true);
    };

    renderPlan();
    renderHeroPlan();
    if (tab !== 'simple') {
      fillWeaponLevels();
      fillTargets();
    }
    repaintAll();
  }

  /* ======================= СТАТУИ ======================= */

  function statues() {
    return DB.load('meta').then(function (list) {
      var st = list.filter(function (x) { return x.id === 'statue'; })[0];
      var ps = list.filter(function (x) { return x.id === 'power-stone'; })[0];
      if (!st) return { title: 'Статуи', html: '<div class="empty"><i>🗿</i>Нет данных</div>' };

      var bonusTable = (st.extras || []).filter(function (t) {
        return t.headers.join(' ').indexOf('Идол') >= 0;
      })[0];

      var BON = {
        'Gold production increase': 'Добыча золота',
        'Wood , Stone or Iron production increase': 'Добыча дерева / камня / железа',
        'All Resources Production increase': 'Добыча всех ресурсов',
        'Building Health increase': 'Прочность построек',
        'Defensive Building Damage increase': 'Урон обороны',
        'Troop Health increase': 'Прочность войск',
        'Troop Damage increase': 'Урон войск',
        'Gunboat Energy increase': 'Энергия канонерки',
        'Resource Reward increase': 'Награда ресурсами',
        'Power Stone chance increase': 'Шанс камней силы'
      };

      var ELEM = {
        'Жизнь': { cls: 'life', ru: 'Жизнь (зелёные)' },
        'Лёд': { cls: 'ice', ru: 'Лёд (синие)' },
        'Магма': { cls: 'magma', ru: 'Магма (красные)' },
        'Тьма': { cls: 'dark', ru: 'Тьма (фиолетовые)' }
      };
      var CLASSES = [
        { key: 'mp', cls: 'masterpiece', t: 'шедевр', col: 4 },
        { key: 'gd', cls: 'guardian', t: 'страж', col: 3 },
        { key: 'id', cls: 'idol', t: 'идол', col: 2 }
      ];

      var byElem = {};
      (bonusTable ? bonusTable.rows : []).forEach(function (r) {
        var e = ELEM[r[0]] ? r[0] : null;
        if (!e) return;
        byElem[e] = byElem[e] || [];
        byElem[e].push({ bonus: BON[r[1]] || r[1], vals: CLASSES.map(function (c) { return r[c.col]; }) });
      });

      var stHtml = Object.keys(ELEM).filter(function (e) { return byElem[e]; }).map(function (e) {
        var cards = byElem[e].map(function (b) {
          var vals = CLASSES.map(function (c, i) {
            return '<div class="st-v ' + c.key + '">' +
              '<img loading="lazy" src="img/statues/' + ELEM[e].cls + '-' + c.cls + '.webp" alt="">' +
              '<b>' + esc(b.vals[i]) + '</b><span>' + c.t + '</span></div>';
          }).join('');
          return '<div class="st-bonus"><div class="st-name">' + esc(b.bonus) + '</div>' +
            '<div class="st-vals">' + vals + '</div></div>';
        }).join('');
        return '<h3 class="st-elem st-e-' + ELEM[e].cls + '">' + ELEM[e].ru + '</h3>' + cards;
      }).join('');

      var html =
        '<div class="hero" style="background:linear-gradient(135deg,var(--purple-soft),var(--gold-soft))">' +
          '<span class="hero-badge">Артефакты</span><h1>Статуи</h1>' +
          '<p>Четыре стихии, три класса. Процент бонуса выпадает случайно — повлиять нельзя.</p>' +
        '</div>' +
        stHtml +
        UI.secTitle('Что важно для операций') +
        '<div class="card"><ul style="margin:0;padding-left:18px;color:var(--muted);font-size:13.5px;line-height:1.5">' +
          '<li><b style="color:var(--text)">Тьма → энергия канонерки</b> — больше арты и обстрелов за атаку.</li>' +
          '<li><b style="color:var(--text)">Магма → урон и прочность войск</b> — армия дольше живёт и быстрее сносит.</li>' +
          '<li><b style="color:var(--text)">Лёд</b> — только оборона своей базы, на атаку не влияет.</li>' +
          '<li><b style="color:var(--text)">Жизнь</b> — добыча ресурсов, на операции не влияет.</li>' +
        '</ul></div>' +
        (st.extras || []).filter(function (t) { return t.headers.join(' ').indexOf('Класс статуи') >= 0; })
          .map(function (t) { return UI.secTitle('Создание и разбор') + UI.table(t.headers, t.rows); }).join('') +
        UI.rowItem({ title: 'Полная страница вики', sub: st.en, img: st.img, href: '#/p/meta/statue' }) +
        (ps ? UI.rowItem({ title: 'Камни силы', sub: ps.en, img: ps.img, href: '#/p/meta/power-stone' }) : '');

      return { title: 'Статуи', html: html };
    });
  }

  /* ======================= ГАЙДЫ ======================= */

  function renderBlocks(blocks) {
    return blocks.map(function (b) {
      if (b.t === 'h') return '<h3>' + esc(b.v) + '</h3>';
      if (b.t === 'p') return '<p>' + esc(b.v) + '</p>';
      if (b.t === 'ul') return '<ul>' + b.v.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (b.t === 'ol') return '<ol>' + b.v.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
      if (b.t === 'tip') return '<div class="note tip"><b>Совет</b>' + esc(b.v) + '</div>';
      if (b.t === 'warn') return '<div class="note warn"><b>Важно</b>' + esc(b.v) + '</div>';
      if (b.t === 'table') return UI.table(b.h, b.r);
      if (b.t === 'combo') {
        var c = b.v;
        return '<div class="combo-card">' +
          '<b class="combo-name">' + esc(c.n) + '</b>' +
          '<div class="combo-units">' + (c.u || []).map(function (u) {
            return '<button class="combo-unit" data-href="' + esc(u.h) + '" title="' + esc(u.n) + '">' +
              '<img loading="lazy" src="' + esc(u.i) + '" alt=""><span>' + esc(u.n) + '</span></button>';
          }).join('') + '</div>' +
          (c.d ? '<p class="combo-desc">' + esc(c.d) + '</p>' : '') +
        '</div>';
      }
      if (b.t === 'imgs') return (b.v || []).map(function (im) {
        return '<div class="base-shot" data-lbsrc="' + esc(im.src) + '" data-lbcap="' + esc(im.cap || '') + '">' +
          '<img loading="lazy" src="' + esc(im.src) + '" alt="">' +
          '<div class="bs-meta">' + esc(im.cap || '') + ' <span class="bs-hint">нажми, чтобы открыть</span></div></div>';
      }).join('');
      if (b.t === 'links') return b.v.map(function (l) {
        return UI.rowItem({ title: l.t, sub: l.s, href: l.h });
      }).join('');
      return '';
    }).join('');
  }

  function guideArticle(id) {
    return DB.load('guide').then(function (g) {
      var a = g.articles.filter(function (x) { return x.id === id; })[0];
      if (!a) return { title: 'Гайд', html: '<div class="empty"><i>📄</i>Статья не найдена</div>' };
      return {
        title: a.title,
        html: '<div class="hero"><span class="hero-badge">' + esc((a.tags || [])[0] || 'гайд') + '</span>' +
          '<h1>' + esc(a.title) + '</h1><p>' + esc(a.sub || '') + '</p></div>' +
          '<div class="article">' + renderBlocks(a.blocks) + '</div>',
        after: function (root) {
          root.querySelectorAll('[data-lbsrc]').forEach(function (el) {
            el.onclick = function () { UI.lightbox(el.dataset.lbsrc, el.dataset.lbcap); };
          });
        }
      };
    });
  }

  function faqView() {
    return DB.load('guide').then(function (g) {
      var html = '<div class="hero"><span class="hero-badge">вопросы</span><h1>FAQ</h1>' +
        '<p>Короткие ответы на то, что спрашивают чаще всего.</p></div>' +
        g.faq.map(function (f) {
          return UI.accordion(f.q, '<p style="color:var(--muted);margin:0;line-height:1.5">' + esc(f.a) + '</p>', false);
        }).join('');
      return { title: 'FAQ', html: html };
    });
  }

  /* ======================= ЕЩЁ ======================= */

  function more() {
    return DB.load('guide').then(function (g) {
      var html =
        UI.secTitle('Гайды') +
        g.articles.map(function (a) {
          return UI.rowItem({ title: a.title, sub: a.sub, href: '#/guide/' + a.id });
        }).join('') +

        UI.secTitle('Справочники') +
        UI.tiles([
          { img: 'img/warrior.webp', title: 'Связки и солянки', sub: 'Чем ходить и что сносить', href: '#/guide/combos' },
          { img: 'img/headquarters.webp', title: 'Оборона базы', sub: 'Схемы расстановок', href: '#/guide/base-defense' },
          { img: 'img/statue.webp', title: 'Статуи', sub: 'Бонусы и классы', href: '#/statues' },
          { img: 'img/sgt-brick.webp', title: 'Герои', sub: '5 героев', href: '#/cat/heroes' },
          { img: 'img/armory.webp', title: 'Постройки', sub: 'Экономика и штаб', href: '#/cat/buildings' },
          { img: 'img/shock-blaster.webp', title: 'Прото-оборона', sub: '12 прототипов', href: '#/cat/proto_defenses' },
          { img: 'img/boss-base.webp', title: 'Базы операций', sub: 'Схемы разведки', href: '#/bases' },
          { icon: '❓', title: 'FAQ', sub: 'Частые вопросы', href: '#/faq' },
          { img: 'img/intel.webp', title: 'Механики', sub: 'Интел, очки силы, подбор', href: '#/p/meta/intel' },
          { img: 'img/player-guide.webp', title: 'Вся вики', sub: 'Механики и события', href: '#/cat/meta' }
        ]) +

        UI.rowItem({ title: '🗞 Обновления игры', sub: 'Последние патчи с вики (автоперевод)', href: '#/updates' }) +

        UI.rowItem({ title: '🩺 Диагностика', sub: 'Если приложение открылось криво', href: 'debug.html' }) +

        '<div class="card" style="margin-top:16px">' +
          '<div class="tiny">Сборка ' + (window.APP_VERSION || '?') + '. ' +
          'Цифры взяты с англоязычной вики Boom Beach и могут отставать от последнего обновления игры. ' +
          'Русские названия — из русской вики, где они есть; остальные подписаны английским оригиналом. ' +
          'Скриншоты — из выгрузки чата опергруппы.</div>' +
        '</div>' +

        supportButton();
      return {
        title: 'Ещё', html: html,
        after: function (root) {
          var b = root.querySelector('[data-support]');
          if (b) b.onclick = supportSheet;
        }
      };
    });
  }

  /* ======================= ПОДДЕРЖКА ======================= */

  /* Номер карты задаётся в index.html рядом с APP_VERSION.
     Пусто — кнопки нет: показывать заглушку с чужим номером хуже, чем ничего. */
  function supportCard() {
    return String(window.SUPPORT_CARD || '').replace(/\s+/g, ' ').trim();
  }

  function supportButton() {
    if (!supportCard()) return '';
    return '<button class="row support-btn" data-support="1" style="margin-top:16px">' +
      '<span class="t-ico" style="width:44px;height:44px;border-radius:13px;display:grid;place-items:center;' +
      'background:var(--gold-soft);border:1px solid var(--line);font-style:normal;font-size:20px">☕</span>' +
      '<span class="rt"><b>Поддержать разработчика</b><span>Переводом на карту</span></span>' +
      '<span class="chev">›</span></button>';
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    /* старые webview внутри Telegram не знают navigator.clipboard */
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy')); }
      catch (e) { reject(e); }
      finally { ta.remove(); }
    });
  }

  function supportSheet() {
    var card = supportCard();
    UI.sheet(
      '<div class="sec-title" style="margin-top:12px">Поддержать разработчика</div>' +
      '<div class="card">' +
        '<div class="tiny" style="margin-bottom:12px">Справочник бесплатный и без рекламы. ' +
        'Поблагодарить можно переводом по номеру карты — из любого банка.</div>' +
        '<div class="pay-card" data-copy="1">' + esc(card) + '</div>' +
        '<button class="chip pay-copy" data-copy="1" style="width:100%;padding:12px;margin-top:12px">' +
          'Скопировать номер</button>' +
        '<div class="tiny pay-ok" hidden style="margin-top:8px;color:var(--teal)">Номер скопирован ✓</div>' +
      '</div>'
    );
    var cardEls = document.querySelectorAll('[data-copy]');
    cardEls.forEach(function (el) {
      el.onclick = function () {
        copyText(card.replace(/\s/g, '')).then(function () {
          var ok = document.querySelector('.pay-ok');
          if (ok) ok.hidden = false;
          UI.haptic('medium');
        }).catch(function () {});
      };
    });
  }

  /* ======================= ПОИСК ======================= */

  function searchView(params) {
    return DB.buildIndex().then(function () {
      var q = (params && params.q) || '';
      var html =
        '<div class="searchbar" style="margin-bottom:12px">' +
          '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' +
          '<input id="s-q" placeholder="Юнит, оборонка, операция, база…" value="' + esc(q) + '">' +
        '</div><div id="s-res"></div>';
      return {
        title: 'Поиск',
        html: html,
        after: function (root) {
          var inp = root.querySelector('#s-q');
          var box = root.querySelector('#s-res');
          function draw() {
            var r = DB.search(inp.value);
            if (!inp.value.trim()) {
              box.innerHTML = '<div class="empty"><i>🔎</i>Введи название: «базука», «дупло», «тяж», «лабиринт»…' +
                '<div class="tiny" style="margin-top:6px">Понимает и сленг чата: «зука», «шу», «бочка»</div></div>';
              return;
            }
            if (!r.length) { box.innerHTML = '<div class="empty"><i>🤷</i>Ничего не нашлось</div>'; return; }
            box.innerHTML = r.map(function (i) {
              var tag = '';
              return UI.rowItem({ title: tag + i.title, sub: i.sub, img: i.img, href: i.href });
            }).join('');
          }
          inp.oninput = draw;
          draw();
          setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
        }
      };
    });
  }

  /* ======================= ЗАДАЧИ И ИДЕИ ======================= */

  function ticketsView() {
    var pin = UI.store.get('bb_ticket_pin', '');

    function draw(root) {
      fetch('api/tickets').then(function (r) { return r.json(); }).then(function (out) {
        var items = out.items || [];
        var open = items.filter(function (t) { return !t.done; });
        var done = items.filter(function (t) { return t.done; });

        function ticket(t, isDone) {
          return '<div class="ticket' + (isDone ? ' done' : '') + '">' +
            '<div class="t-body">' + esc(t.text) +
              (t.who ? '<span class="tiny" style="display:block;margin-top:5px">— ' + esc(t.who) + '</span>' : '') +
            '</div>' +
            '<span class="tiny t-date">' + esc(t.ts) + '</span>' +
            (isDone
              ? '<button class="chip sm t-btn" data-undone="' + esc(t.id) + '">вернуть</button>'
              : '<button class="chip sm t-btn" data-done="' + esc(t.id) + '">✓ готово</button>') +
          '</div>';
        }

        root.querySelector('#tk-list').innerHTML =
          (open.length ? open.map(function (t) { return ticket(t, false); }).join('')
                        : '<div class="empty" style="padding:20px"><i>📭</i>Открытых задач нет</div>') +
          (done.length ? UI.accordion('Выполнено · ' + done.length,
              done.map(function (t) { return ticket(t, true); }).join(''), false) : '');

        root.querySelectorAll('[data-done]').forEach(function (b) {
          b.onclick = function () { mark(root, b.dataset.done); };
        });
        root.querySelectorAll('[data-undone]').forEach(function (b) {
          b.onclick = function () { mark(root, b.dataset.undone); };
        });
      }).catch(function () {
        root.querySelector('#tk-list').innerHTML =
          '<div class="empty"><i>⚠️</i>Не удалось загрузить — попробуй позже</div>';
      });
    }

    function mark(root, id) {
      var send = function (p) {
        fetch('api/tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: id, pin: p || '' })
        }).then(function (r) {
          if (r.status === 403) {
            UI.store.set('bb_ticket_pin', '');
            pin = '';
            askPin(root, 'Пин неверен. Введи пин хозяина:');
            return null;
          }
          return r.json();
        }).then(function (ok) {
          if (ok) { UI.haptic('medium'); draw(root); }
        }).catch(function () {});
      };
      if (window._tkNeedsPin && !pin) { askPin(root, 'Отметку делает хозяин — введи пин:'); return; }
      send(pin);
    }

    function askPin(root, msg) {
      UI.sheet(
        '<div class="sec-title" style="margin-top:12px">Пин хозяина</div>' +
        '<div class="card">' +
          '<div class="tiny" style="margin-bottom:8px">' + esc(msg) + '</div>' +
          '<div class="calc-field"><input id="tk-pin" placeholder="Пин"></div>' +
          '<button class="chip" id="tk-pin-ok" style="width:100%;padding:12px">Отправить</button>' +
        '</div>'
      );
      var inp = document.getElementById('tk-pin');
      document.getElementById('tk-pin-ok').onclick = function () {
        pin = inp.value.trim();
        UI.store.set('bb_ticket_pin', pin);
        window._tkNeedsPin = false;
        UI.closeSheet();
        draw(root);
      };
    }

    var html =
      '<div class="hero"><span class="hero-badge">предложения</span>' +
        '<h1>Задачи и идеи</h1>' +
        '<p>Что поправить и что добавить в справочник. Задачу оставляет любой, отмечает выполненной хозяин.</p>' +
      '</div>' +
      '<div class="card" style="margin-bottom:12px">' +
        '<div class="calc-field"><label>Задача или идея</label>' +
          '<textarea id="tk-text" rows="3" maxlength="600" placeholder="Например: добавь видео по операции «Лабиринт»"></textarea></div>' +
        '<div class="calc-row">' +
          '<div class="calc-field"><label>От кого (не обязательно)</label>' +
            '<input id="tk-who" maxlength="40" placeholder="Ник в игре"></div>' +
          '<div class="calc-field" style="align-self:end"><button class="chip" id="tk-send" ' +
            'style="width:100%;padding:12px">Отправить</button></div>' +
        '</div>' +
      '</div>' +
      '<div id="tk-list"><div class="skel"></div></div>';

    return {
      title: 'Задачи и идеи',
      html: html,
      after: function (root) {
        fetch('api/tickets').then(function (r) { return r.json(); }).then(function (o) {
          window._tkNeedsPin = !!o.pin;
        }).catch(function () {});
        var send = root.querySelector('#tk-send');
        send.onclick = function () {
          var text = root.querySelector('#tk-text').value.trim();
          if (!text) return;
          send.disabled = true;
          fetch('api/tickets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text, who: root.querySelector('#tk-who').value.trim() })
          }).then(function () {
            root.querySelector('#tk-text').value = '';
            UI.haptic('medium');
            draw(root);
          }).catch(function () {}).then(function () { send.disabled = false; });
        };
        draw(root);
      }
    };
  }

  /* ======================= ОБНОВЛЕНИЯ ИГРЫ ======================= */

  function updatesView() {
    return DB.load('updates').then(function (data) {
      var list = Array.isArray(data) ? data : (data && data.items) || [];
      if (!list.length) {
        return { title: 'Обновления', html: '<div class="empty"><i>🗞️</i>Список обновлений пока не собран</div>' };
      }
      var html =
        '<div class="hero"><span class="hero-badge">патчи</span>' +
          '<h1>Обновления игры</h1>' +
          '<p>Последние патчи с официальной вики, перевод автоматический. Проверяется каждый день.</p>' +
        '</div>' +
        list.map(function (u, i) {
          var body = u.s.map(function (sec) {
            return (sec.h ? '<div class="card-h" style="margin-top:10px">' + esc(sec.h) + '</div>' : '') +
              '<ul class="use">' + sec.v.map(function (l) {
                return '<li>' + esc(l) + '</li>';
              }).join('') + '</ul>';
          }).join('') +
          '<div class="src tiny"><a class="link" target="_blank" rel="noopener" href="https://boombeach.fandom.com/wiki/Version_History">Полный патчноут на вики ↗</a></div>';
          var title = u.t + ' · ' + u.d;
          return UI.accordion(title, body, i === 0);
        }).join('') +
        '<div class="src tiny">Источник: полная история на вики · обновляется при пересборке справочника</div>';
      return { title: 'Обновления', html: html };
    });
  }

  /* ======================= ИИ-ПОМОЩНИК ======================= */

  var AI_STARTERS = [
    'Чем бить базу с двумя роковыми пушками?',
    'Как ходить против С.И.М.О. и микроволновки?',
    'Объясни порядок атак на операции'
  ];

  function aiView() {
    var hist = [];
    try { hist = JSON.parse(UI.store.get('bb_ai', '[]')) || []; } catch (e) { /* битая память — начнём заново */ }

    function bubble(m) {
      var cls = m.role === 'user' ? 'me' : (m.error ? 'bot err' : 'bot');
      return '<div class="ai-msg ' + cls + '">' + esc(m.content) + '</div>';
    }

    var html =
      '<div class="hero"><span class="hero-badge">ИИ-помощник</span>' +
        '<h1>Спроси про Boom Beach</h1>' +
        '<p>Связки, оборона, операции, прототипы — отвечает модель Groq. Помнит разговор внутри визита.</p>' +
      '</div>' +
      '<div class="ai-log" id="ai-log">' + hist.map(bubble).join('') + '</div>' +
      (hist.length ? '' : '<div class="chips" style="margin:2px 0 10px" id="ai-start">' +
        AI_STARTERS.map(function (q) {
          return '<span class="chip sm" data-q="' + esc(q) + '">' + esc(q) + '</span>';
        }).join('') + '</div>');

    return {
      title: 'ИИ-помощник',
      html: html +
        '<div class="ai-input">' +
          '<input id="ai-q" placeholder="Например: чем ходить против танков?" maxlength="500">' +
          '<button id="ai-send" aria-label="Отправить">' +
            '<svg viewBox="0 0 24 24"><path d="M4 12h15"/><path d="M13 6l6 6-6 6"/></svg>' +
          '</button>' +
        '</div>',
      after: function (root) {
        var log = root.querySelector('#ai-log');
        var inp = root.querySelector('#ai-q');
        var send = root.querySelector('#ai-send');
        var busy = false;

        function save() { UI.store.set('bb_ai', JSON.stringify(hist.slice(-24))); }
        function scroll() { log.scrollIntoView({ block: 'end' }); }

        function ask(q) {
          if (busy || !q.trim()) return;
          busy = true;
          inp.value = '';
          var start = root.querySelector('#ai-start');
          if (start) start.hidden = true;
          hist.push({ role: 'user', content: q.trim() });
          log.insertAdjacentHTML('beforeend', bubble(hist[hist.length - 1]));
          log.insertAdjacentHTML('beforeend', '<div class="ai-msg bot ai-typing" id="ai-wait">думает…</div>');
          scroll();

          fetch('api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ q: q.trim(), history: hist.slice(0, -1) })
          }).then(function (r) { return r.json(); }).then(function (out) {
            var wait = root.querySelector('#ai-wait');
            if (wait) wait.remove();
            var m = out.reply
              ? { role: 'assistant', content: out.reply }
              : { role: 'assistant', content: out.error || 'ИИ не ответил', error: !out.reply };
            hist.push(m);
            log.insertAdjacentHTML('beforeend', bubble(m));
          }).catch(function () {
            var wait = root.querySelector('#ai-wait');
            if (wait) wait.remove();
            var m = { role: 'assistant', content: 'Не получилось связаться с сервером — попробуй ещё раз', error: true };
            hist.push(m);
            log.insertAdjacentHTML('beforeend', bubble(m));
          }).then(function () {
            busy = false;
            save();
            scroll();
          });
        }

        send.onclick = function () { UI.haptic('light'); ask(inp.value); };
        inp.onkeydown = function (ev) { if (ev.key === 'Enter') ask(inp.value); };
        root.querySelectorAll('#ai-start .chip').forEach(function (c) {
          c.onclick = function () { ask(c.dataset.q); };
        });
        setTimeout(function () { try { inp.focus(); } catch (e) {} }, 80);
      }
    };
  }

  global.VIEWS = {
    home: home, ops: ops, operation: operation, bases: bases, base: base,
    catalog: catalog, detail: detail,
    gunboat: gunboat, calcView: calcView, statues: statues,
    guideArticle: guideArticle, faqView: faqView,
    more: more, searchView: searchView, ai: aiView, updates: updatesView,
    tickets: ticketsView
  };
})(window);
