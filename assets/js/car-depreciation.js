/* Car Depreciation Calculator --------------------------------------------- */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#depreciationForm');
  if (!form) { return; }

  var unit = AC.getUnits();
  var params = new URLSearchParams(window.location.search);
  var paramUnit = params.get('units');
  if (paramUnit === 'metric' || paramUnit === 'us') { unit = paramUnit; AC.setUnits(unit); }
  AC.paintUnits(unit);

  function r(value, digits) {
    var factor = Math.pow(10, digits || 0);
    return Math.round(value * factor) / factor;
  }

  function applyLabels(u) {
    $('#milesLabel').textContent = u === 'us' ? 'Miles driven per year' : 'Kilometers driven per year';
    $('#milesUnit').textContent = u === 'us' ? 'mi' : 'km';
    $('#expectedLabel').textContent = u === 'us' ? 'Average annual miles' : 'Average annual kilometers';
    $('#expectedUnit').textContent = u === 'us' ? 'mi' : 'km';
    $('#penaltyLabel').textContent = u === 'us' ? 'Value lost per excess mile ($)' : 'Value lost per excess km ($)';
  }

  function toMetric() {
    $('#milesPerYear').value = r(AC.num($('#milesPerYear').value) * 1.609344, 0);
    $('#expectedMiles').value = r(AC.num($('#expectedMiles').value) * 1.609344, 0);
    $('#penalty').value = r(AC.num($('#penalty').value) / 1.609344, 2);
  }

  function toUS() {
    $('#milesPerYear').value = r(AC.num($('#milesPerYear').value) / 1.609344, 0);
    $('#expectedMiles').value = r(AC.num($('#expectedMiles').value) / 1.609344, 0);
    $('#penalty').value = r(AC.num($('#penalty').value) * 1.609344, 2);
  }

  function series(price, firstYear, annualRate, years, miles, expected, penalty) {
    var points = [{ year: 0, value: price, base: price, penalty: 0 }];
    var year;
    for (year = 1; year <= years; year += 1) {
      var base = price * (1 - firstYear / 100) * Math.pow(1 - annualRate / 100, year - 1);
      var excess = Math.max(0, (miles - expected) * year);
      points.push({
        year: year,
        base: base,
        penalty: excess * penalty,
        value: Math.max(0, base - excess * penalty)
      });
    }
    return points;
  }

  function compactMoney(value) {
    if (value >= 1000) { return '$' + Math.round(value / 1000) + 'k'; }
    return '$' + Math.round(value);
  }

  function chart(points, price) {
    var holder = $('#depChart');
    if (!holder) { return; }
    // A narrower plot on phones keeps the axis text readable instead of
    // shrinking it to a few pixels. The viewport width is used instead of
    // reading the element width, which would force a synchronous layout on
    // first paint.
    var narrow = window.innerWidth < 1000;
    var years = points.length - 1;
    var width = narrow ? 340 : 640;
    var height = narrow ? 280 : 310;
    var left = narrow ? 56 : 62;
    var right = 14;
    var top = 16;
    var bottom = 46;
    var plotW = width - left - right;
    var plotH = height - top - bottom;
    var maxValue = Math.max(price, 1);

    function px(index) {
      return left + (years === 0 ? plotW : (index / years) * plotW);
    }
    function py(value) {
      return top + plotH - (value / maxValue) * plotH;
    }

    var svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Estimated car value by year">';
    var step;
    for (step = 0; step <= 4; step += 1) {
      var gridValue = maxValue * step / 4;
      var gridY = py(gridValue).toFixed(1);
      svg += '<line class="chart-grid" x1="' + left + '" y1="' + gridY + '" x2="' + (width - right) + '" y2="' + gridY + '"></line>';
      svg += '<text class="chart-axis" x="' + (left - 8) + '" y="' + (parseFloat(gridY) + 4) + '" text-anchor="end">' + compactMoney(gridValue) + '</text>';
    }

    var linePath = '';
    var areaPath = 'M' + px(0).toFixed(1) + ',' + py(points[0].value).toFixed(1);
    points.forEach(function (point, index) {
      linePath += (index === 0 ? 'M' : 'L') + px(index).toFixed(1) + ',' + py(point.value).toFixed(1) + ' ';
      if (index > 0) { areaPath += 'L' + px(index).toFixed(1) + ',' + py(point.value).toFixed(1); }
    });
    areaPath += 'L' + px(years).toFixed(1) + ',' + py(0) + ' L' + px(0).toFixed(1) + ',' + py(0) + ' Z';

    svg += '<path class="chart-area" d="' + areaPath + '"></path>';
    svg += '<path class="chart-line" d="' + linePath.trim() + '"></path>';

    var labelStep = Math.max(1, Math.ceil(years / (narrow ? 4 : 7)));
    points.forEach(function (point, index) {
      svg += '<circle class="chart-dot" cx="' + px(index).toFixed(1) + '" cy="' + py(point.value).toFixed(1) + '" r="4"><title>Year ' + index + ': ' + AC.money(point.value) + '</title></circle>';
      if (index % labelStep === 0 || index === years) {
        svg += '<text class="chart-axis" x="' + px(index).toFixed(1) + '" y="' + (height - 14) + '" text-anchor="middle">Yr ' + index + '</text>';
      }
    });

    svg += '</svg><div class="chart-legend"><span>Estimated resale value</span></div>';
    holder.innerHTML = svg;
  }

  function table(points, price) {
    var body = $('#depTableBody');
    if (!body) { return; }
    var rows = '';
    points.forEach(function (point, index) {
      if (index === 0) { return; }
      var lost = price - point.value;
      var retained = price > 0 ? (point.value / price) * 100 : 0;
      rows += '<tr><td>' + index + '</td><td>' + AC.money(point.value, 0) + '</td>' +
        '<td>' + AC.money(lost, 0) + '</td><td>' + AC.fmt(retained, 1) + '%</td></tr>';
    });
    body.innerHTML = rows;
  }

  var shareData = null;

  function compute() {
    var price = Math.max(0, AC.num($('#price').value));
    var years = Math.min(20, Math.max(1, Math.round(AC.num($('#years').value))));
    var firstYear = Math.min(100, Math.max(0, AC.num($('#firstYear').value)));
    var annualRate = Math.min(100, Math.max(0, AC.num($('#annualRate').value)));
    var miles = Math.max(0, AC.num($('#milesPerYear').value));
    var expected = Math.max(0, AC.num($('#expectedMiles').value));
    var penalty = Math.max(0, AC.num($('#penalty').value));

    var points = series(price, firstYear, annualRate, years, miles, expected, penalty);
    var finalPoint = points[points.length - 1];
    var value = finalPoint.value;
    var baseValue = finalPoint.base;
    var totalDepreciation = Math.max(0, price - value);
    var depreciationPct = price > 0 ? (totalDepreciation / price) * 100 : 0;
    var averageYearly = totalDepreciation / years;
    var mileageLoss = Math.max(0, baseValue - value);

    AC.setText('currentValue', AC.money(value, 0));
    AC.setText('totalDepreciation', AC.money(totalDepreciation, 0));
    AC.setText('depreciationPct', AC.fmt(depreciationPct, 1) + '%');
    AC.setText('averageYearly', AC.money(averageYearly, 0));
    AC.setText('mileagePenalty', AC.money(mileageLoss, 0));
    AC.setText('baseValue', AC.money(baseValue, 0));
    AC.setText('depSummary', 'After ' + years + (years === 1 ? ' year' : ' years') +
      ' you keep ' + AC.fmt(price > 0 ? (value / price) * 100 : 0, 0) + '% of the original value.');

    var verdict = $('#depVerdict');
    verdict.className = 'verdict';
    verdict.innerHTML = '<strong>Estimated value: ' + AC.money(value, 0) + '.</strong> ' +
      'That is ' + AC.money(totalDepreciation, 0) + ' of depreciation (' + AC.fmt(depreciationPct, 1) + '% of the purchase price), ' +
      'or about ' + AC.money(averageYearly, 0) + ' per year. Mileage above the average accounts for ' +
      AC.money(mileageLoss, 0) + ' of that loss.';

    chart(points, price);
    table(points, price);

    shareData = {
      price: $('#price').value,
      years: String(years),
      firstYear: $('#firstYear').value,
      annualRate: $('#annualRate').value,
      milesPerYear: $('#milesPerYear').value,
      expectedMiles: $('#expectedMiles').value,
      penalty: $('#penalty').value,
      units: unit
    };

    return { value: value, total: totalDepreciation, years: years };
  }

  function resultText() {
    var data = compute();
    return 'Car depreciation estimate\nEstimated value after ' + data.years + ' years: ' + AC.money(data.value, 0) +
      '\nTotal depreciation: ' + AC.money(data.total, 0) +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({
    price: 'price', years: 'years', firstYear: 'firstYear', annualRate: 'annualRate',
    milesPerYear: 'milesPerYear', expectedMiles: 'expectedMiles', penalty: 'penalty'
  });
  var hasQueryValues = ['price', 'years', 'firstYear'].some(function (key) {
    return params.get(key) !== null;
  });
  if (!hasQueryValues && unit === 'metric') { toMetric(); }

  applyLabels(unit);
  AC.bind('depreciationForm', compute);

  var resizeTimer;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(compute, 150);
  });

  AC.onUnitChange(function (next) {
    if (next === unit) { return; }
    if (next === 'metric') { toMetric(); } else { toUS(); }
    unit = next;
    applyLabels(next);
    compute();
  });

  $('#copyDepreciation').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareDepreciation').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
