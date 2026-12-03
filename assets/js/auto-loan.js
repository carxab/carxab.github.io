/* Auto Loan & Monthly Car Payment Calculator ------------------------------ */
(function () {
  'use strict';
  var AC = window.AutoCalc;
  if (!AC) { return; }
  var $ = AC.$;
  var form = $('#loanForm');
  if (!form) { return; }

  var shareData = null;

  function compute() {
    var price = Math.max(0, AC.num($('#price').value));
    var down = Math.max(0, AC.num($('#down').value));
    var trade = Math.max(0, AC.num($('#trade').value));
    var taxRate = Math.max(0, AC.num($('#taxRate').value));
    var fees = Math.max(0, AC.num($('#fees').value));
    var apr = Math.max(0, AC.num($('#apr').value));
    var months = Math.max(1, Math.round(AC.num($('#term').value)));

    var tax = Math.max(0, price - trade) * (taxRate / 100);
    var financed = Math.max(0, price + tax + fees - down - trade);
    var rate = apr / 1200;
    var payment = financed <= 0 ? 0 :
      (rate > 0 ? financed * rate / (1 - Math.pow(1 + rate, -months)) : financed / months);
    var totalPayments = payment * months;
    var interest = Math.max(0, totalPayments - financed);
    var outOfPocket = down + totalPayments;

    AC.setText('monthlyPayment', financed > 0 ? AC.money(payment) : '—');
    AC.setText('financedAmount', AC.money(financed));
    AC.setText('salesTaxAmount', AC.money(tax));
    AC.setText('totalInterest', AC.money(interest));
    AC.setText('totalPayments', AC.money(totalPayments));
    AC.setText('totalOutOfPocket', AC.money(outOfPocket));
    AC.setText('loanTermLabel', months + ' months at ' + AC.fmt(apr, 2) + '% APR');

    if (financed <= 0) {
      AC.setText('loanSummary', 'No amount is financed with these figures — the down payment and trade-in cover the price, tax and fees.');
    } else {
      AC.setText('loanSummary', months + ' payments of ' + AC.money(payment) +
        ' at ' + AC.fmt(apr, 2) + '% APR. Total interest: ' + AC.money(interest) + '.');
    }

    shareData = {
      price: $('#price').value,
      down: $('#down').value,
      trade: $('#trade').value,
      taxRate: $('#taxRate').value,
      fees: $('#fees').value,
      apr: $('#apr').value,
      term: String(months)
    };

    return {
      payment: financed > 0 ? AC.money(payment) : '—',
      financed: AC.money(financed),
      interest: AC.money(interest),
      months: months
    };
  }

  function resultText() {
    var data = compute();
    return 'Auto loan estimate\nMonthly payment: ' + data.payment +
      '\nAmount financed: ' + data.financed +
      '\nTotal interest: ' + data.interest +
      '\nTerm: ' + data.months + ' months' +
      '\nCalculated with AutoCalc Hub (https://carxab.github.io/1/)';
  }

  AC.numbersFromQuery({
    price: 'price', down: 'down', trade: 'trade', taxRate: 'taxRate',
    fees: 'fees', apr: 'apr', term: 'term'
  });
  AC.bind('loanForm', compute);

  $('#copyLoan').addEventListener('click', function () { AC.copyText(resultText()); });
  $('#shareLoan').addEventListener('click', function () { AC.shareLink(shareData || {}); });

  compute();
})();
