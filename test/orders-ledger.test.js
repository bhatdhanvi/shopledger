'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022', customer: 'March' },
      { id: 2, date: '30/01/2022', customer: 'January' },
      { id: 3, date: '28/12/2021', customer: 'December' }
    ]
  };
}

function settlementDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200
    }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts ISO dates and otherwise preserves trimmed input', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022-3-5'), '5/3/2022');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey('not-a-date'), 'date/a/not');
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera arithmetic totals', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 7, 500, 'cash');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlement amounts are rejected', function () {
  [0, -500].forEach(function (amount) {
    var db = settlementDb();
    var result = ledger.recordSettlement(db, 7, amount, 'cash');
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  });
});

test('orders.list sorts and filters mixed-format dates by real calendar date', function () {
  var db = orderDb();
  assert.deepEqual(orders.list(db).map(function (order) { return order.id; }), [1, 2, 3]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01' }).map(function (order) { return order.id; }), [1, 2]);
  assert.deepEqual(orders.list(db, { to: '2022-01-31' }).map(function (order) { return order.id; }), [2, 3]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-03-15' }).map(function (order) { return order.id; }), [1, 2]);
});

test('ledger.recordSettlement treats JSON string amounts as numbers', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 7, '500', 'cash');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('ledger.recordSettlement rejects zero, negative, and non-numeric amounts', function () {
  [0, -500, 'not-a-number'].forEach(function (amount) {
    var db = settlementDb();
    var result = ledger.recordSettlement(db, 7, amount, 'cash');
    assert.equal(result.ok, false);
    assert.equal(result.error, 'Settlement amount must be greater than zero');
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  });
});
