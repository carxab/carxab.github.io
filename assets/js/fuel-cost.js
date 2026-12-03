/* Fuel Cost & Trip Calculator -------------------------------------------- */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#fuelForm');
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
    $('#distanceLabel').textContent = u === 'us' ? 'Trip distance (miles)' : 'Trip distance (kilometers)';
    $('#distanceUnit').textContent = u === 'us' ? 'mi' : 'km';
    $('#economyLabel').textContent = u === 'us' ? 'Fuel economy (MPG)' : 'Fuel economy (L/100 km)';
    $('#economyUnit').textContent = u === 'us' ? 'MPG' : 'L/100';
    $('#priceLabel').textContent = u === 'us' ? 'Fuel price ($ per gallon)' : 'Fuel price ($ per liter)';
    $('#priceUnit').textContent = u === 'us' ? '$/gal' : '$/L';
  }

  function toMetric() {
    var distance = AC.num($('#distance').value);
    var economy = AC.num($('#economy').value);
    var price = AC.num($('#price').value);
    $('#distance').value = r(distance * 1.609344, 1);
    $('#economy').value = economy > 0 ? r(235.215 / economy, 2) : 8.4;
    $('#price').value = r(price / 3.785412, 3);
  }

  function toUS() {
    var distance = AC.num($('#distance').value);
    var economy = AC.num($('#economy').value);
    var price = AC.num($('#price').value);
    $('#distance').value = r(distance / 1.609344, 1);
    $('#economy').value = economy > 0 ? r(235.215 / economy, 2) : 28;
    $('#price').value = r(price * 3.785412, 3);
  }

  var shareData = null;

  function compute() {
    var distance = AC.num($('#distance').value);
    if ($('#roundtrip').checked) { distance *= 2; }
    var economy = AC.num($('#economy').value);
    var price = AC.num($('#price').value);
    var passengers = Math.max(1, Math.round(AC.num($('#pax').value) || 1));

    var fuel = 0;
    var cost = 0;
    var perUnit = 0;

    if (unit === 'us') {
      fuel = economy > 0 ? distance / economy : 0;
      cost = fuel * price;
      perUnit = distance > 0 ? cost / distance : 0;
    } else {
      fuel = distance * (economy / 100);
      cost = fuel * price;
      perUnit = distance > 0 ? cost / distance : 0;
    }

    var distanceText = AC.fmt(distance, 1) + ' ' + (unit === 'us' ? 'mi' : 'km');
    var fuelText = AC.fmt(fuel, 2) + ' ' + (unit === 'us' ? 'gal' : 'L');
    var perUnitText = AC.money(perUnit, 3) + ' / ' + (unit === 'us' ? 'mile' : 'km');
    var per100Text = distance > 0 ? AC.money((cost / distance) * 100) : '—';

    AC.setText('fuelCost', distance > 0 ? AC.money(cost) : '—');
    AC.setText('fuelNeeded', fuelText);
    AC.setText('fuelPerUnit', perUnitText);
    AC.setText('fuelPerPax', distance > 0 ? AC.money(cost / passengers) : '—');
    AC.setText('fuelPer100', per100Text);
    AC.setText('fuelSummary', distanceText + ' at ' + AC.fmt(economy, 2) +
      (unit === 'us' ? ' MPG' : ' L/100 km') + ' and ' +
      AC.money(price, unit === 'us' ? 2 : 3) + (unit === 'us' ? '/gal' : '/L') + '.');

    shareData = {
      distance: $('#distance').value,
      economy: $('#economy').value,
      price: $('#price').value,
      pax: String(passengers),
      roundtrip: $('#roundtrip').checked ? '1' : '0',
      units: unit
    };

    return {
      distance: distanceText,
      fuel: fuelText,
      cost: AC.money(cost),
      perUnit: perUnitText,
      passengers: String(passengers)
    };
  }

  function resultText() {
    var data = compute();
    return 'Fuel cost estimate: ' + data.cost +
      '\nFuel needed: ' + data.fuel +
      '\nDistance: ' + data.distance +
      '\nCost per unit: ' + data.perUnit +
      '\nPassengers: ' + data.passengers +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  // Load shared values, then convert defaults if the visitor prefers metric.
  AC.numbersFromQuery({ distance: 'distance', economy: 'economy', price: 'price', pax: 'pax' });
  var hasQueryValues = ['distance', 'economy', 'price', 'pax'].some(function (key) {
    return params.get(key) !== null;
  });
  if (params.get('roundtrip') === '1') { $('#roundtrip').checked = true; }
  if (!hasQueryValues && unit === 'metric') { toMetric(); }

  applyLabels(unit);
  AC.bind('fuelForm', compute);

  AC.onUnitChange(function (next) {
    if (next === unit) { return; }
    if (next === 'metric') { toMetric(); } else { toUS(); }
    unit = next;
    applyLabels(next);
    compute();
  });

  $('#copyFuel').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareFuel').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
