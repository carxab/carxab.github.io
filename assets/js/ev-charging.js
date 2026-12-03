/* EV Charging Cost & Gas Savings Calculator --------------------------------- */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#evForm');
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
    $('#efficiencyLabel').textContent = u === 'us' ? 'EV efficiency (mi per kWh)' : 'EV efficiency (km per kWh)';
    $('#efficiencyUnit').textContent = u === 'us' ? 'mi/kWh' : 'km/kWh';
    $('#gasMpgLabel').textContent = u === 'us' ? 'Gas car fuel economy (MPG)' : 'Gas car fuel economy (L/100 km)';
    $('#gasMpgUnit').textContent = u === 'us' ? 'MPG' : 'L/100';
    $('#gasPriceLabel').textContent = u === 'us' ? 'Gasoline price ($ per gallon)' : 'Gasoline price ($ per liter)';
    $('#gasPriceUnit').textContent = u === 'us' ? '$/gal' : '$/L';
  }

  function toMetric() {
    var miles = AC.num($('#miles').value);
    var efficiency = AC.num($('#efficiency').value);
    var mpg = AC.num($('#gasMpg').value);
    var gasPrice = AC.num($('#gasPrice').value);
    $('#miles').value = r(miles * 1.609344, 0);
    $('#efficiency').value = r(efficiency * 1.609344, 2);
    $('#gasMpg').value = mpg > 0 ? r(235.215 / mpg, 2) : 8.4;
    $('#gasPrice').value = r(gasPrice / 3.785412, 3);
  }

  function toUS() {
    var miles = AC.num($('#miles').value);
    var efficiency = AC.num($('#efficiency').value);
    var l100 = AC.num($('#gasMpg').value);
    var gasPrice = AC.num($('#gasPrice').value);
    $('#miles').value = r(miles / 1.609344, 0);
    $('#efficiency').value = r(efficiency / 1.609344, 2);
    $('#gasMpg').value = l100 > 0 ? r(235.215 / l100, 2) : 28;
    $('#gasPrice').value = r(gasPrice * 3.785412, 3);
  }

  var shareData = null;

  function compute() {
    var distance = Math.max(0, AC.num($('#miles').value));
    var efficiency = Math.max(0.01, AC.num($('#efficiency').value));
    var homeRate = Math.max(0, AC.num($('#homeRate').value));
    var publicRate = Math.max(0, AC.num($('#publicRate').value));
    var homeShare = Math.min(100, Math.max(0, AC.num($('#homeShare').value)));
    var gasEconomy = Math.max(0.01, AC.num($('#gasMpg').value));
    var gasPrice = Math.max(0, AC.num($('#gasPrice').value));

    var kwh = distance / efficiency;
    var homeKwh = kwh * homeShare / 100;
    var publicKwh = kwh - homeKwh;
    var evCost = homeKwh * homeRate + publicKwh * publicRate;

    var gasCost;
    if (unit === 'us') {
      gasCost = (distance / gasEconomy) * gasPrice;
    } else {
      gasCost = distance * (gasEconomy / 100) * gasPrice;
    }

    var savings = gasCost - evCost;
    var evPerUnit = distance > 0 ? evCost / distance : 0;
    var gasPerUnit = distance > 0 ? gasCost / distance : 0;
    var perUnitLabel = unit === 'us' ? 'mile' : 'km';

    AC.setText('annualSavings', (savings < 0 ? '−' : '') + AC.money(Math.abs(savings)));
    AC.setText('evAnnual', AC.money(evCost));
    AC.setText('gasAnnual', AC.money(gasCost));
    AC.setText('evPerMile', AC.money(evPerUnit, 3) + ' / ' + perUnitLabel);
    AC.setText('gasPerMile', AC.money(gasPerUnit, 3) + ' / ' + perUnitLabel);
    AC.setText('kwhUsed', AC.fmt(kwh, 0) + ' kWh');
    AC.setText('savings5', AC.money(savings * 5));
    AC.setText('homeSplit', AC.fmt(homeKwh, 0) + ' kWh at home · ' + AC.fmt(publicKwh, 0) + ' kWh on the road');
    AC.setText('evSummary', AC.fmt(distance, 0) + ' ' + (unit === 'us' ? 'miles' : 'km') +
      ' per year at ' + AC.fmt(efficiency, 2) + ' ' + (unit === 'us' ? 'mi/kWh' : 'km/kWh') + '.');

    var verdict = $('#evVerdict');
    if (gasCost <= 0) {
      verdict.className = 'verdict is-warn';
      verdict.innerHTML = '<strong>Add a gas price to compare.</strong> The gasoline cost is currently zero, so a savings figure would be misleading.';
    } else if (savings > 0) {
      verdict.className = 'verdict';
      verdict.innerHTML = '<strong>Charging is cheaper for this driving pattern.</strong> You save about ' +
        AC.money(Math.abs(savings)) + ' per year, or ' + AC.money(Math.abs(savings) / 12) + ' per month, before maintenance and insurance differences.';
    } else {
      verdict.className = 'verdict is-warn';
      verdict.innerHTML = '<strong>This EV costs more to fuel at these inputs.</strong> Higher public-charging prices, lower efficiency or cheap gasoline can erase the savings. Try a higher home-charging share.';
    }

    shareData = {
      miles: $('#miles').value,
      efficiency: $('#efficiency').value,
      homeRate: $('#homeRate').value,
      publicRate: $('#publicRate').value,
      homeShare: $('#homeShare').value,
      gasMpg: $('#gasMpg').value,
      gasPrice: $('#gasPrice').value,
      units: unit
    };

    return { ev: evCost, gas: gasCost, savings: savings };
  }

  function resultText() {
    var data = compute();
    return 'EV charging vs gasoline\nEV fuel cost per year: ' + AC.money(data.ev) +
      '\nGasoline cost per year: ' + AC.money(data.gas) +
      '\nEstimated annual savings: ' + AC.money(data.savings) +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({
    miles: 'miles', efficiency: 'efficiency', homeRate: 'homeRate',
    publicRate: 'publicRate', homeShare: 'homeShare', gasMpg: 'gasMpg', gasPrice: 'gasPrice'
  });
  var hasQueryValues = ['miles', 'efficiency', 'gasPrice'].some(function (key) {
    return params.get(key) !== null;
  });
  if (!hasQueryValues && unit === 'metric') { toMetric(); }

  applyLabels(unit);
  AC.bind('evForm', compute);

  AC.onUnitChange(function (next) {
    if (next === unit) { return; }
    if (next === 'metric') { toMetric(); } else { toUS(); }
    unit = next;
    applyLabels(next);
    compute();
  });

  $('#copyEv').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareEv').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
