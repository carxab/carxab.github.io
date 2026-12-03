/* Engine Displacement & Compression Ratio Calculator ------------------------ */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#engineForm');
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
    $('#boreLabel').textContent = u === 'us' ? 'Cylinder bore (inches)' : 'Cylinder bore (millimeters)';
    $('#boreUnit').textContent = u === 'us' ? 'in' : 'mm';
    $('#strokeLabel').textContent = u === 'us' ? 'Piston stroke (inches)' : 'Piston stroke (millimeters)';
    $('#strokeUnit').textContent = u === 'us' ? 'in' : 'mm';
  }

  function toMetric() {
    $('#bore').value = r(AC.num($('#bore').value) * 25.4, 2);
    $('#stroke').value = r(AC.num($('#stroke').value) * 25.4, 2);
  }

  function toUS() {
    $('#bore').value = r(AC.num($('#bore').value) / 25.4, 3);
    $('#stroke').value = r(AC.num($('#stroke').value) / 25.4, 3);
  }

  var shareData = null;

  function compute() {
    var boreInput = Math.max(0, AC.num($('#bore').value));
    var strokeInput = Math.max(0, AC.num($('#stroke').value));
    var cylinders = Math.min(16, Math.max(1, Math.round(AC.num($('#cylinders').value))));
    var chamber = Math.max(0, AC.num($('#chamber').value));

    var boreInches = unit === 'metric' ? boreInput / 25.4 : boreInput;
    var strokeInches = unit === 'metric' ? strokeInput / 25.4 : strokeInput;
    var sweptCi = (Math.PI / 4) * boreInches * boreInches * strokeInches;
    var totalCi = sweptCi * cylinders;
    var totalCc = totalCi * 16.387064;
    var sweptCc = sweptCi * 16.387064;
    var liters = totalCc / 1000;

    AC.setText('displacementCc', AC.fmt(totalCc, 0) + ' cc');
    AC.setText('displacementLiters', AC.fmt(liters, 2) + ' L');
    AC.setText('displacementCi', AC.fmt(totalCi, 1) + ' cu in');
    AC.setText('sweptVolume', AC.fmt(sweptCc, 1) + ' cc');
    AC.setText('boreStroke', AC.fmt(boreInches, 3) + ' × ' + AC.fmt(strokeInches, 3) + ' in (bore × stroke)');
    AC.setText('engineSummary', cylinders + '-cylinder engine with a ' + AC.fmt(boreInches * 25.4, 1) +
      ' mm bore and ' + AC.fmt(strokeInches * 25.4, 1) + ' mm stroke.');

    if (chamber > 0 && sweptCc > 0) {
      var ratio = (sweptCc + chamber) / chamber;
      AC.setText('compressionRatio', AC.fmt(ratio, 2) + ':1');
      AC.setText('chamberVolume', AC.fmt(chamber, 1) + ' cc');
    } else {
      AC.setText('compressionRatio', '—');
      AC.setText('chamberVolume', '—');
    }

    var verdict = $('#engineVerdict');
    verdict.className = 'verdict';
    if (sweptCc <= 0) {
      verdict.innerHTML = '<strong>Enter a bore and stroke.</strong> Displacement needs both dimensions, plus the cylinder count.';
    } else {
      verdict.innerHTML = '<strong>' + AC.fmt(totalCc, 0) + ' cc (' + AC.fmt(liters, 2) + ' L).</strong> ' +
        'Each cylinder sweeps ' + AC.fmt(sweptCc, 1) + ' cc. ' +
        (chamber > 0
          ? 'With a ' + AC.fmt(chamber, 1) + ' cc clearance volume, the static compression ratio is ' +
            AC.fmt((sweptCc + chamber) / chamber, 2) + ':1.'
          : 'Add the combustion chamber volume to calculate the compression ratio.');
    }

    shareData = {
      bore: $('#bore').value,
      stroke: $('#stroke').value,
      cylinders: String(cylinders),
      chamber: $('#chamber').value,
      units: unit
    };

    return { cc: totalCc, liters: liters, ci: totalCi };
  }

  function resultText() {
    var data = compute();
    return 'Engine displacement estimate\nDisplacement: ' + AC.fmt(data.cc, 0) + ' cc (' + AC.fmt(data.liters, 2) + ' L / ' + AC.fmt(data.ci, 1) + ' cu in)' +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({ bore: 'bore', stroke: 'stroke', cylinders: 'cylinders', chamber: 'chamber' });
  var hasQueryValues = ['bore', 'stroke'].some(function (key) {
    return params.get(key) !== null;
  });
  if (!hasQueryValues && unit === 'metric') { toMetric(); }

  applyLabels(unit);
  AC.bind('engineForm', compute);

  AC.onUnitChange(function (next) {
    if (next === unit) { return; }
    if (next === 'metric') { toMetric(); } else { toUS(); }
    unit = next;
    applyLabels(next);
    compute();
  });

  $('#copyEngine').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareEngine').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
