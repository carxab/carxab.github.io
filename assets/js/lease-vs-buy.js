/* Lease vs. Buy Car Calculator ------------------------------------------- */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#leaseForm');
  if (!form) { return; }

  var shareData = null;

  function monthlyPayment(principal, apr, months) {
    if (principal <= 0 || months <= 0) { return 0; }
    var rate = apr / 1200;
    return rate > 0
      ? principal * rate / (1 - Math.pow(1 + rate, -months))
      : principal / months;
  }

  function remainingBalance(principal, apr, months, payment, paidMonths) {
    if (paidMonths >= months) { return 0; }
    if (principal <= 0) { return 0; }
    var rate = apr / 1200;
    if (rate <= 0) { return Math.max(0, principal - payment * paidMonths); }
    var growth = Math.pow(1 + rate, paidMonths);
    return Math.max(0, principal * growth - payment * (growth - 1) / rate);
  }

  function compute() {
    var price = Math.max(0, AC.num($('#price').value));
    var downBuy = Math.max(0, AC.num($('#downBuy').value));
    var apr = Math.max(0, AC.num($('#apr').value));
    var term = Math.max(1, Math.round(AC.num($('#term').value)));
    var leaseMonthly = Math.max(0, AC.num($('#leasePayment').value));
    var leaseDue = Math.max(0, AC.num($('#leaseDue').value));
    var leaseTerm = Math.max(1, Math.round(AC.num($('#leaseTerm').value)));
    var resale = Math.max(0, AC.num($('#resale').value));
    var period = Math.max(1, Math.round(AC.num($('#period').value)));

    var financed = Math.max(0, price - downBuy);
    var loanPayment = monthlyPayment(financed, apr, term);
    var paidMonths = Math.min(period, term);
    var loanPaid = loanPayment * paidMonths;
    var balance = remainingBalance(financed, apr, term, loanPayment, paidMonths);
    var equity = Math.max(0, resale - balance);
    var buyCost = downBuy + loanPaid - equity;

    var leasedMonths = Math.min(period, leaseTerm);
    var leaseCost = leaseDue + leaseMonthly * leasedMonths;

    var difference = buyCost - leaseCost;
    var monthBuy = buyCost / period;
    var monthLease = leaseCost / period;

    AC.setText('buyNet', AC.money(buyCost));
    AC.setText('leaseNet', AC.money(leaseCost));
    AC.setText('monthlyBuy', AC.money(monthBuy));
    AC.setText('monthlyLease', AC.money(monthLease));
    AC.setText('loanPayment', AC.money(loanPayment));
    AC.setText('balanceRemaining', AC.money(balance));
    AC.setText('equityAmount', AC.money(equity));
    AC.setText('leaseTotal', AC.money(leaseCost));
    AC.setText('buyTotalLabel', AC.money(downBuy + loanPaid));
    AC.setText('leaseMonthsLabel', leasedMonths + ' months');
    AC.setText('buyMonthsLabel', paidMonths + ' months');

    var verdict = $('#leaseVerdict');
    var amount = AC.money(Math.abs(difference));
    if (difference > 0) {
      verdict.className = 'verdict';
      verdict.innerHTML = '<strong>Leasing costs less here.</strong> Over ' + period +
        ' months, leasing saves about ' + amount + ' versus buying and selling at your estimated resale value.';
    } else if (difference < 0) {
      verdict.className = 'verdict';
      verdict.innerHTML = '<strong>Buying costs less here.</strong> Over ' + period +
        ' months, buying and selling at your estimated resale value saves about ' + amount + ' versus leasing.';
    } else {
      verdict.className = 'verdict';
      verdict.innerHTML = '<strong>The two options break even.</strong> Adjust the resale value, APR or lease payment to see how the balance shifts.';
    }

    if (period > term) {
      verdict.innerHTML += '<br><small class="muted">Your comparison period is longer than the loan term, so the loan is fully paid off within the period.</small>';
    }

    shareData = {
      price: $('#price').value,
      downBuy: $('#downBuy').value,
      apr: $('#apr').value,
      term: $('#term').value,
      leasePayment: $('#leasePayment').value,
      leaseDue: $('#leaseDue').value,
      leaseTerm: $('#leaseTerm').value,
      resale: $('#resale').value,
      period: $('#period').value
    };

    return { buy: buyCost, lease: leaseCost, months: period };
  }

  function resultText() {
    var data = compute();
    return 'Lease vs. buy estimate (' + data.months + ' months)' +
      '\nNet cost to buy: ' + AC.money(data.buy) +
      '\nNet cost to lease: ' + AC.money(data.lease) +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({
    price: 'price', downBuy: 'downBuy', apr: 'apr', term: 'term',
    leasePayment: 'leasePayment', leaseDue: 'leaseDue',
    leaseTerm: 'leaseTerm', resale: 'resale', period: 'period'
  });
  AC.bind('leaseForm', compute);

  $('#copyLease').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareLease').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
