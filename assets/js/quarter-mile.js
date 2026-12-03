/* 0-60 MPH & Quarter Mile Time Estimator ---------------------------------- */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#quarterForm');
  if (!form) { return; }

  var unit = AC.getUnits();
  var params = new URLSearchParams(window.location.search);
  var paramUnit = params.get('units');
  if (paramUnit === 'metric' || paramUnit === 'us') { unit = paramUnit; AC.setUnits(unit); }
  AC.paintUnits(unit);

  function applyLabels(u) {
    $('#weightLabel').textContent = u === 'us' ? 'Vehicle weight (lb)' : 'Vehicle weight (kg)';
    $('#weightUnit').textContent = u === 'us' ? 'lb' : 'kg';
  }

  function toMetric() {
    var weight = AC.num($('#weight').value);
    $('#weight').value = Math.round(weight / 2.2046226);
  }

  function toUS() {
    var weight = AC.num($('#weight').value);
    $('#weight').value = Math.round(weight * 2.2046226);
  }

  var shareData = null;

  function compute() {
    var weightInput = AC.num($('#weight').value);
    var horsepower = AC.num($('#horsepower').value);
    var drivetrain = $('#drivetrain').value;

    if (weightInput <= 0 || horsepower <= 0) {
      AC.setText('quarterET', '—');
      AC.setText('trapSpeed', '—');
      AC.setText('zeroSixty', '—');
      AC.setText('eighthET', '—');
      AC.setText('powerToWeight', '—');
      AC.setText('trapSub', 'Enter weight and horsepower to estimate a run.');
      return null;
    }

    var pounds = unit === 'metric' ? weightInput * 2.2046226 : weightInput;
    var ratio = pounds / horsepower;
    var driveAdjust = drivetrain === 'awd' ? 0.95 : drivetrain === 'fwd' ? 1.04 : 1.02;

    var quarter = 5.825 * Math.cbrt(ratio) * driveAdjust;
    var trapMph = 234 * Math.cbrt(1 / ratio);
    var eighth = quarter * 0.64;

    var massKg = pounds * 0.45359237;
    var powerWatts = horsepower * 745.7;
    var speed = 26.8224; // 60 mph in m/s
    var zeroDrive = drivetrain === 'awd' ? 1 : drivetrain === 'fwd' ? 1.08 : 1.05;
    var zeroSixty = (0.5 * massKg * speed * speed) / powerWatts * 2.25 * zeroDrive;

    AC.setText('quarterET', AC.fmt(quarter, 2) + ' s');
    AC.setText('trapSpeed', AC.fmt(trapMph, 1) + ' mph');
    AC.setText('trapSub', '≈ ' + AC.fmt(trapMph * 1.609344, 0) + ' km/h at the finish line');
    AC.setText('zeroSixty', AC.fmt(zeroSixty, 2) + ' s');
    AC.setText('eighthET', AC.fmt(eighth, 2) + ' s');
    AC.setText('powerToWeight', AC.fmt(pounds / horsepower, 1) + ' lb/hp');

    var verdict = $('#quarterVerdict');
    verdict.className = 'verdict';
    verdict.innerHTML = '<strong>Estimated ' + AC.fmt(quarter, 2) + '-second quarter mile.</strong> ' +
      'That works out to about ' + AC.fmt(trapMph, 0) + ' mph at the traps and a 0-60 mph time near ' +
      AC.fmt(zeroSixty, 1) + ' seconds. Real results depend on tires, gearing, launch, altitude and weather.';

    shareData = {
      weight: $('#weight').value,
      horsepower: $('#horsepower').value,
      drivetrain: drivetrain,
      units: unit
    };

    return { quarter: quarter, trap: trapMph, zero: zeroSixty };
  }

  function resultText() {
    var data = compute();
    if (!data) { return 'Enter weight and horsepower to estimate a run.'; }
    return 'Quarter mile estimate\n1/4 mile ET: ' + AC.fmt(data.quarter, 2) + ' s' +
      '\nTrap speed: ' + AC.fmt(data.trap, 1) + ' mph' +
      '\n0-60 mph: ' + AC.fmt(data.zero, 2) + ' s' +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({ weight: 'weight', horsepower: 'horsepower' });
  var hasQueryValues = params.get('weight') !== null || params.get('horsepower') !== null;
  if (!hasQueryValues && unit === 'metric') { toMetric(); }

  applyLabels(unit);
  AC.bind('quarterForm', compute);

  AC.onUnitChange(function (next) {
    if (next === unit) { return; }
    if (next === 'metric') { toMetric(); } else { toUS(); }
    unit = next;
    applyLabels(next);
    compute();
  });

  $('#copyQuarter').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareQuarter').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
