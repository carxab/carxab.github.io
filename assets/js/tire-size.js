/* Tire Size Comparison & Speedometer Error Calculator ---------------------- */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#tireForm');
  if (!form) { return; }

  function dims(width, aspect, rim) {
    var sidewall = width * aspect / 100;                 // mm
    var diameter = rim * 25.4 + sidewall * 2;             // mm
    return {
      width: width,
      aspect: aspect,
      rim: rim,
      sidewall: sidewall,
      diameter: diameter,
      radius: diameter / 2,
      circumference: Math.PI * diameter,
      revs: diameter > 0 ? 1609344 / (Math.PI * diameter) : 0 // revs per mile
    };
  }

  function wheelName(d) {
    return d.width + '/' + d.aspect + 'R' + d.rim;
  }

  function diagram(current, next) {
    var holder = $('#wheelDiagram');
    if (!holder) { return; }

    // Side-by-side wheels on wide screens, stacked wheels on phones so the
    // labels stay legible instead of shrinking below 5px. The viewport width
    // is used instead of reading the element width, which would force a
    // synchronous layout on first paint.
    var wide = window.innerWidth >= 1050;
    var width = wide ? 640 : 320;
    var height = wide ? 260 : 420;
    var maxR = wide ? 86 : 66;
    var maxDiameter = Math.max(current.diameter, next.diameter, 1);
    var unitScale = maxR / (maxDiameter / 2);

    function wheel(cx, cy, tire, fresh) {
      var radius = (tire.diameter / 2) * unitScale;
      var rim = (tire.rim * 25.4 / 2) * unitScale;
      return '<g class="' + (fresh ? 'wheel-new' : 'wheel-old') + '" transform="translate(' + cx + ' ' + cy + ')">' +
        '<circle class="wheel-tire" cx="0" cy="0" r="' + ((radius + rim) / 2).toFixed(1) +
        '" stroke-width="' + Math.max(radius - rim, 1.5).toFixed(1) + '"></circle>' +
        '<circle class="wheel-rim" cx="0" cy="0" r="' + rim.toFixed(1) + '"></circle>' +
        '<circle cx="0" cy="0" r="' + (rim * 0.28).toFixed(1) + '" fill="var(--surface-3)"></circle>' +
        '<line x1="0" y1="0" x2="' + (radius * 0.7).toFixed(1) + '" y2="0" stroke="var(--border-strong)" stroke-width="2"></line>' +
        '</g>';
    }

    function label(x, y, text, cls) {
      return '<text class="' + cls + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + text + '</text>';
    }

    var svg = '<svg viewBox="0 0 ' + width + ' ' + height +
      '" role="img" aria-label="Tire diameter comparison for ' +
      wheelName(current) + ' and ' + wheelName(next) + '">';

    if (wide) {
      svg += label(160, 22, 'Current ' + wheelName(current), 'wheel-label');
      svg += label(160, 244, AC.fmt(current.diameter / 25.4, 2) + ' in dia.', 'wheel-sub');
      svg += wheel(160, 130, current, false);
      svg += label(480, 22, 'New ' + wheelName(next), 'wheel-label');
      svg += label(480, 244, AC.fmt(next.diameter / 25.4, 2) + ' in dia.', 'wheel-sub');
      svg += wheel(480, 130, next, true);
      svg += label(320, 138, next.diameter >= current.diameter ? '▲' : '▼', 'wheel-caption');
    } else {
      svg += label(160, 20, 'Current ' + wheelName(current), 'wheel-label');
      svg += wheel(160, 104, current, false);
      svg += label(160, 194, AC.fmt(current.diameter / 25.4, 2) + ' in dia.', 'wheel-sub');
      svg += label(160, 232, 'New ' + wheelName(next), 'wheel-label');
      svg += wheel(160, 316, next, true);
      svg += label(160, 406, AC.fmt(next.diameter / 25.4, 2) + ' in dia.', 'wheel-sub');
    }

    svg += '</svg>';
    holder.innerHTML = svg;
  }

  var shareData = null;

  function compute() {
    var current = dims(
      Math.max(0, AC.num($('#cw').value)),
      Math.max(0, AC.num($('#ca').value)),
      Math.max(0, AC.num($('#cr').value))
    );
    var next = dims(
      Math.max(0, AC.num($('#nw').value)),
      Math.max(0, AC.num($('#na').value)),
      Math.max(0, AC.num($('#nr').value))
    );

    if (!current.diameter || !next.diameter) {
      AC.setText('speedoError', '—');
      AC.setText('speedoSub', 'Enter both tire sizes to compare.');
      return null;
    }

    var ratio = next.diameter / current.diameter;
    var diameterDiffPct = (ratio - 1) * 100;
    var speedoAt60 = 60 * ratio;
    var speedoError = speedoAt60 - 60;
    var radiusDiff = next.radius - current.radius;

    var sign = speedoError >= 0 ? '+' : '−';
    AC.setText('speedoError', sign + AC.fmt(Math.abs(speedoError), 1) + ' mph');
    AC.setText('speedoSub', 'When your speedometer reads 60 mph, you are actually traveling ' +
      AC.fmt(speedoAt60, 1) + ' mph (' + AC.fmt(speedoAt60 * 1.609344, 1) + ' km/h).');

    AC.setText('oldDiameter', AC.fmt(current.diameter / 25.4, 2) + ' in');
    AC.setText('newDiameter', AC.fmt(next.diameter / 25.4, 2) + ' in');
    AC.setText('diameterDiff', (diameterDiffPct >= 0 ? '+' : '−') +
      AC.fmt(Math.abs(diameterDiffPct), 1) + '% (' +
      AC.fmt(Math.abs(next.diameter - current.diameter), 1) + ' mm)');
    AC.setText('clearanceDiff', (radiusDiff >= 0 ? '+' : '−') +
      AC.fmt(Math.abs(radiusDiff) / 25.4, 2) + ' in (' +
      AC.fmt(Math.abs(radiusDiff), 1) + ' mm)');
    AC.setText('revsPerMile', AC.fmt(current.revs, 0) + ' → ' + AC.fmt(next.revs, 0));
    AC.setText('widthDiff', (next.width - current.width >= 0 ? '+' : '−') +
      Math.abs(next.width - current.width) + ' mm');

    var verdict = $('#tireVerdict');
    if (Math.abs(diameterDiffPct) <= 2) {
      verdict.className = 'verdict';
      verdict.innerHTML = '<strong>Within the 2% guideline.</strong> Overall diameter changed by ' +
        AC.fmt(Math.abs(diameterDiffPct), 1) + '%, so ABS, traction control and gearing should behave normally. ' +
        'Check fender and suspension clearance anyway.';
    } else if (Math.abs(diameterDiffPct) <= 3) {
      verdict.className = 'verdict is-warn';
      verdict.innerHTML = '<strong>Borderline fitment.</strong> The new diameter is ' +
        AC.fmt(Math.abs(diameterDiffPct), 1) + '% different. Many shops accept up to 3%, but expect a small speedometer error and verify clearance at full lock.';
    } else {
      verdict.className = 'verdict is-warn';
      verdict.innerHTML = '<strong>Avoid this size on most vehicles.</strong> A ' +
        AC.fmt(Math.abs(diameterDiffPct), 1) + '% diameter change can trigger ABS or stability-control faults and may rub. Recalculate with a closer size.';
    }

    diagram(current, next);

    shareData = {
      cw: $('#cw').value, ca: $('#ca').value, cr: $('#cr').value,
      nw: $('#nw').value, na: $('#na').value, nr: $('#nr').value
    };

    return {
      current: wheelName(current),
      next: wheelName(next),
      diameter: AC.fmt(next.diameter / 25.4, 2) + ' in',
      error: sign + AC.fmt(Math.abs(speedoError), 1) + ' mph'
    };
  }

  function resultText() {
    var data = compute();
    if (!data) { return 'Enter both tire sizes to compare.'; }
    return 'Tire size comparison\nCurrent: ' + data.current + '\nNew: ' + data.next +
      '\nNew overall diameter: ' + data.diameter +
      '\nSpeedometer error at 60 mph: ' + data.error +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({ cw: 'cw', ca: 'ca', cr: 'cr', nw: 'nw', na: 'na', nr: 'nr' });
  AC.bind('tireForm', compute);

  var resizeTimer;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(compute, 150);
  });

  $('#copyTire').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareTire').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
