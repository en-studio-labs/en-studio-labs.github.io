/* "Put a reminder in your phone's calendar" (remind.html, remind-ko.html).
   Everything happens in the visitor's browser: nothing is sent to us, stored or counted.
   The time is kept after '#' in the address, which browsers do not send to the web server. */
(function () {
  var ko = document.documentElement.lang === 'ko';
  var HUB = 'https://hub.evenrealities.com/catalogue/com.enstudio.';
  var SLOTS = ['morning', 'noon', 'evening'];
  // The title is what shows on the glasses, so it stays short. No health words, no scolding, no streaks.
  var APPS = {
    yoga: {
      name: ['Yoga Glance', '요가 글랜스'], title: ['Yoga Glance: 5 minutes', '요가 글랜스: 5분'],
      how: ['On your glasses, open Yoga Glance and pick Standing 5 minutes.', '안경에서 요가 글랜스를 열고 ‘서서 5분’을 고르세요.'],
      id: 'yogaglance', times: ['08:00', '12:30', '19:00'], slot: 'morning', repeat: 'week'
    },
    pilates: {
      name: ['Pilates Glance', '필라테스 글랜스'], title: ['Pilates Glance: 5 minutes', '필라테스 글랜스: 5분'],
      how: ['On your glasses, open Pilates Glance and pick Standing 5.', '안경에서 필라테스 글랜스를 열고 ‘서서 5분’을 고르세요.'],
      id: 'pilatesglance', times: ['08:00', '12:30', '19:00'], slot: 'morning', repeat: 'week'
    },
    // <bodyweight>
    bodyweight: {
      name: ['Bodyweight Glance', '맨몸 운동 글랜스'], title: ['Bodyweight Glance: 5 minutes', '맨몸 운동 글랜스: 5분'],
      how: ['On your glasses, open Bodyweight Glance and pick One Wall 5.', '안경에서 맨몸 운동 글랜스를 열고 ‘벽 하나로 5분’을 고르세요.'],
      id: 'bodyweightglance', times: ['08:00', '12:30', '19:00'], slot: 'morning', repeat: 'week'
    },
    // </bodyweight>
    eyerest: {
      name: ['Eye Rest Timer', '눈 휴식 타이머'], title: ['Eye Rest Timer: open it', '눈 휴식 타이머 켜기'],
      how: ['Open Eye Rest Timer on your glasses and leave it open. Its reminders come only while it is open.',
            '안경에서 눈 휴식 타이머를 열고 켜 두세요. 열려 있는 동안에만 알려 드려요.'],
      id: 'eyeresttimer', times: ['09:00', '13:00', '18:00'], slot: 'morning', repeat: 'work'
    },
    hushlight: {
      name: ['Hushlight Tales', '불 끄고 이야기'], title: ['Hushlight Tales: story time', '불 끄고 이야기: 한 편'],
      how: ['On your glasses, open Hushlight Tales and read a story aloud.', '안경에서 불 끄고 이야기를 열고 소리 내어 읽어 주세요.'],
      id: 'hushlight', times: ['08:00', '13:00', '21:00'], slot: 'evening', repeat: 'week'
    }
  };
  var i = ko ? 1 : 0;
  var $ = function (id) { return document.getElementById(id); };

  var key = new URLSearchParams(location.search).get('app');
  var app = APPS.hasOwnProperty(key) ? APPS[key] : null;
  Array.prototype.forEach.call(document.querySelectorAll('[data-app]'), function (a) {
    if (a.getAttribute('data-app') === key && app) { a.setAttribute('aria-current', 'true'); a.className = 'btn'; }
  });
  // the other language keeps the choice
  var other = document.querySelector('.lang a:not([aria-current])');
  if (app) other.href = other.getAttribute('href') + '?app=' + key;
  if (!app) return;
  $('pick').hidden = false;

  var time = $('time');
  var fromHash = /^#t=([01]\d|2[0-3]):([0-5]\d)$/.exec(location.hash);
  time.value = fromHash ? fromHash[1] + ':' + fromHash[2] : app.times[SLOTS.indexOf(app.slot)];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function day(d) { return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); }
  function at(d) { return day(d) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; }

  /* From tomorrow, and it always ends: 7 days, or for work days the weekdays of 4 weeks. */
  function plan() {
    var hm = time.value.split(':'), now = new Date(), work = app.repeat === 'work';
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, +hm[0], +hm[1]);
    while (work && (start.getDay() === 0 || start.getDay() === 6)) start.setDate(start.getDate() + 1);
    var count = work ? 20 : 7, last = new Date(start), left = count - 1;
    while (left > 0) {
      last.setDate(last.getDate() + 1);
      if (!work || (last.getDay() !== 0 && last.getDay() !== 6)) left--;
    }
    return {
      start: start, end: new Date(start.getTime() + 5 * 60000), last: last, count: count, work: work,
      rule: work ? 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;COUNT=20' : 'FREQ=DAILY;COUNT=7'
    };
  }

  function details() { return app.how[i] + '\n' + HUB + app.id; }

  function esc(s) { return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  /* Lines of an .ics file are at most 75 bytes; a longer one goes on after a space, never inside a character. */
  function fold(line) {
    var out = '', bytes = 0;
    Array.from(line).forEach(function (c) {
      var n = new Blob([c]).size;
      if (bytes + n > 75) { out += '\r\n '; bytes = 1; }
      out += c; bytes += n;
    });
    return out;
  }
  function ics(p) {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    // No time zone on purpose: "8:00" is 8:00 on the phone that reads it.
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EN Studio//Reminder//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:remind-' + key + '-' + at(p.start) + '@en-studio-labs.github.io', 'DTSTAMP:' + stamp,
      'DTSTART:' + at(p.start), 'DTEND:' + at(p.end), 'RRULE:' + p.rule,
      'SUMMARY:' + esc(app.title[i]), 'DESCRIPTION:' + esc(details()), 'URL:' + HUB + app.id,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(app.title[i]), 'TRIGGER:PT0S', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
  }

  function google(p) {
    var q = new URLSearchParams({
      action: 'TEMPLATE', text: app.title[i], dates: at(p.start) + '/' + at(p.end), details: details(), recur: 'RRULE:' + p.rule
    });
    var zone = window.Intl && Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) q.set('ctz', zone);
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  function nice(d) { return d.toLocaleDateString(ko ? 'ko-KR' : 'en-US', { month: 'short', day: 'numeric', weekday: 'short' }); }
  function clock(d) { return d.toLocaleTimeString(ko ? 'ko-KR' : 'en-US', { hour: 'numeric', minute: '2-digit' }); }

  /* On iPhone only Safari (and Safari View Controller) opens a calendar file made in the page. Chrome saves it as a file
     (it hands over http(s) files only), and a plain web view inside an app does nothing. There the button opens this page in Safari. */
  var agent = navigator.userAgent;
  var needSafari = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\//.test(agent) || (/iPhone|iPad|iPod/.test(agent) && !/Safari\//.test(agent));
  if (needSafari) {
    $('ics').textContent = ko ? '사파리에서 열어 달력에 넣기' : 'Open in Safari to add it';
    $('safari').hidden = false;
  }

  var file = '';
  function draw() {
    if (!/^\d\d:\d\d/.test(time.value)) return;   // an emptied time box: keep what was there
    var p = plan();
    Array.prototype.forEach.call(document.querySelectorAll('[data-slot]'), function (b) {
      var on = app.times[SLOTS.indexOf(b.getAttribute('data-slot'))] === time.value;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.className = on ? 'btn' : 'btn ghost';
    });
    var when = ko
      ? (p.work ? '4주 동안 평일마다' : '7일 동안 날마다') + ' ' + clock(p.start) + ', ' + nice(p.start) + '부터 ' + nice(p.last) + '까지예요. 그 뒤에는 저절로 끝나요.'
      : (p.work ? 'Weekdays for 4 weeks' : 'Every day for 7 days') + ' at ' + clock(p.start) + ', from ' + nice(p.start) + ' to ' + nice(p.last) + '. Then it stops by itself.';
    $('when').textContent = when;
    $('title').textContent = app.title[i];
    $('how').textContent = app.how[i];
    // A link to a file made here. Tested in iOS Safari: a blob link without "download" opens the Add to Calendar sheet.
    if (file) URL.revokeObjectURL(file);
    file = URL.createObjectURL(new Blob([ics(p)], { type: 'text/calendar;charset=utf-8' }));
    $('ics').href = file;
    // iPhone opens it in the sheet; other browsers save it, and need a name with .ics to know what it is
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) $('ics').removeAttribute('download');
    else $('ics').setAttribute('download', key + '-reminder.ics');
    $('google').href = google(p);
    var hm = time.value.slice(0, 5);
    history.replaceState(null, '', '?app=' + key + '#t=' + hm);
    $('address').value = location.href;
    if (needSafari) { $('ics').removeAttribute('download'); $('ics').href = 'x-safari-' + location.href; }
    $('byhand').textContent = ko
      ? '새 일정: ‘' + app.title[1] + '’, ' + nice(p.start) + ' ' + clock(p.start) + ', ' + (p.work ? '평일마다 반복' : '매일 반복') + ', ' + nice(p.last) + '에 반복 끝, 알림은 시작할 때'
      : 'New event: “' + app.title[0] + '”, ' + nice(p.start) + ' at ' + clock(p.start) + ', repeat ' + (p.work ? 'every weekday' : 'daily') + ', end repeat ' + nice(p.last) + ', alert at time of event';
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-slot]'), function (b) {
    b.addEventListener('click', function () { time.value = app.times[SLOTS.indexOf(b.getAttribute('data-slot'))]; draw(); });
  });
  time.addEventListener('input', draw);
  time.addEventListener('change', draw);
  // a page left open overnight must not offer yesterday's "tomorrow"
  document.addEventListener('visibilitychange', function () { if (!document.hidden) draw(); });

  function copy(said) {
    var box = $('address'), done = function (ok) {
      said.textContent = ok ? (ko ? '복사했어요. iPhone은 사파리, 안드로이드는 크롬에 붙여 넣으세요.' : 'Copied. Paste it into Safari on iPhone, or Chrome on Android.')
                                   : (ko ? '복사가 안 되면 위 주소를 길게 눌러 복사하세요.' : 'If it did not copy, press and hold the address above.');
    };
    var old = function () { box.focus(); box.select(); box.setSelectionRange(0, 999); done(document.execCommand('copy')); };
    if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(function () { done(true); }, old);
    else old();
  }
  $('copy').addEventListener('click', function () { copy($('copied')); });
  $('inapp-copy').addEventListener('click', function () { copy($('inapp-copied')); });

  /* A browser inside another app (a plain web view) does nothing with a calendar file, however it is made.
     On iPhone it has no "Safari/" in its name; on Android it says "wv". Safari View Controller looks like Safari and works. */
  var ua = navigator.userAgent;
  $('inapp').hidden = !((/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua)) || /; wv\)|FBAN|FBAV|Instagram|KAKAOTALK| Line\//.test(ua));

  // Apple phones get the iPhone button first and filled; others get Google first.
  if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
    $('google').className = 'btn'; $('ics').className = 'btn ghost';
    $('ics').textContent = ko ? '다른 달력: 파일 받기(.ics)' : 'Another calendar: get the file (.ics)';
    $('ics').parentNode.insertBefore($('google'), $('ics'));
  }
  draw();
})();
