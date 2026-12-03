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

    var maxDiameter = Math.max(current.diameter, next.diameter, 1);
    var unitScale = 100 / maxDiameter; // max tire radius = 100px
    var oldR = current.diameter * unitScale;
    var newR = next.diameter * unitScale;
    var oldRim = (current.rim * 25.4) * unitScale;
    var newRim = (next.rim * 25.4) * unitScale;
    var oldThickness = oldR - oldRim;
    var newThickness = newR - newRim;

    var svg = '<svg viewBox="0 0 640 250" role="img" aria-label="Side-by-side tire diameter comparison for ' +
      wheelName(current) + ' and ' + wheelName(next) + '">' +
      '<g class="wheel-old" transform="translate(160,120)">' +
      '<circle class="wheel-tire" cx="0" cy="0" r="' + ((oldR + oldRim) / 2).toFixed(1) +
      '" stroke-width="' + Math.max(oldThickness, 1).toFixed(1) + '"></circle>' +
      '<circle class="wheel-rim" cx="0" cy="0" r="' + oldRim.toFixed(1) + '"></circle>' +
      '<circle cx="0" cy="0" r="' + (oldRim * 0.28).toFixed(1) + '" fill="var(--surface-3)"></circle>' +
      '<line x1="0" y1="0" x2="' + (oldR * 0.7).toFixed(1) + '" y2="0" stroke="var(--border-strong)" stroke-width="2"></line>' +
      '</g>' +
      '<g class="wheel-new" transform="translate(480,120)">' +
      '<circle class="wheel-tire" cx="0" cy="0" r="' + ((newR + newRim) / 2).toFixed(1) +
      '" stroke-width="' + Math.max(newThickness, 1).toFixed(1) + '"></circle>' +
      '<circle class="wheel-rim" cx="0" cy="0" r="' + newRim.toFixed(1) + '"></circle>' +
      '<circle cx="0" cy="0" r="' + (newRim * 0.28).toFixed(1) + '" fill="var(--surface-3)"></circle>' +
      '<line x1="0" y1="0" x2="' + (newR * 0.7).toFixed(1) + '" y2="0" stroke="var(--border-strong)" stroke-width="2"></line>' +
      '</g>' +
      '<text class="wheel-label" x="160" y="238" text-anchor="middle">Current ' + wheelName(current) + '</text>' +
      '<text class="wheel-sub" x="160" y="18" text-anchor="middle">' + AC.fmt(current.diameter / 25.4, 2) + ' in dia.</text>' +
      '<text class="wheel-label" x="480" y="238" text-anchor="middle">New ' + wheelName(next) + '</text>' +
      '<text class="wheel-sub" x="480" y="18" text-anchor="middle">' + AC.fmt(next.diameter / 25.4, 2) + ' in dia.</text>' +
      '<text class="wheel-caption" x="320" y="132" text-anchor="middle">' +
      (next.diameter >= current.diameter ? '▲' : '▼') + '</text>' +
      '</svg>';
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

  $('#copyTire').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareTire').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
