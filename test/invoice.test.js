'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

var orders = {
  '1001': {
    items: [
      { id: 'rice', name: 'Rice', price: 100, qty: 2, hsn: '1006', gstRate: 5 },
      { id: 'ghee', name: 'Ghee', price: 500, qty: 1, hsn: '0405', gstRate: 12 }
    ], coupon: ''
  },
  '1002': {
    items: [
      { id: 'rice', name: 'Rice', price: 400, qty: 1, hsn: '1006', gstRate: 5 },
      { id: 'ghee', name: 'Ghee', price: 600, qty: 1, hsn: '0405', gstRate: 12 }
    ], coupon: 'SAVE10'
  },
  '1004': {
    items: [{ id: 'oil', name: 'Groundnut Oil', price: 1120, qty: 2, hsn: '1508' }],
    coupon: 'SAVE10'
  },
  '1008': {
    items: [
      { id: 'tea', name: 'Tea', price: 1000, qty: 1, hsn: '0902', gstRate: 18 },
      { id: 'coffee', name: 'Coffee', price: 500, qty: 1, hsn: '0901', gstRate: 18 }
    ], coupon: ''
  }
};

function invoiceSummary(order) {
  var figures = invoice.computeInvoiceFigures(order);
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rows: figures.rows.map(function (row) {
      return { gstPercent: row.gstPercent, lineTax: row.lineTax };
    })
  };
}

test('CURRENT BEHAVIOUR: order #1001 applies 5% and 12% GST without a coupon', function () {
  var order = orders['1001'];
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.deepEqual(invoiceSummary(order), {
    subtotal: 700, discount: 0, tax: 70, cgst: 35, sgst: 35, total: 770,
    rows: [{ gstPercent: 5, lineTax: 10 }, { gstPercent: 12, lineTax: 60 }]
  });
  assert.equal(checkout.total, 770);
});

test('Order #1002 applies SAVE10 to the subtotal before GST', function () {
  var order = orders['1002'];
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.deepEqual(invoiceSummary(order), {
    subtotal: 1000, discount: 100, tax: 82.8, cgst: 41.4, sgst: 41.4, total: 982.8,
    rows: [{ gstPercent: 5, lineTax: 18 }, { gstPercent: 12, lineTax: 64.8 }]
  });
  assert.deepEqual([checkout.discount, checkout.tax, checkout.total], [100, 82.8, 982.8]);
});

test('Order #1004 uses the HSN slab and applies the SAVE10 cap before GST', function () {
  var order = orders['1004'];
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.deepEqual(invoiceSummary(order), {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rows: [{ gstPercent: 5, lineTax: 104.5 }]
  });
  assert.deepEqual([checkout.discount, checkout.tax, checkout.total], [150, 104.5, 2194.5]);
});

test('CURRENT BEHAVIOUR: order #1008 applies 18% GST to every line without a coupon', function () {
  var order = orders['1008'];
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.deepEqual(invoiceSummary(order), {
    subtotal: 1500, discount: 0, tax: 270, cgst: 135, sgst: 135, total: 1770,
    rows: [{ gstPercent: 18, lineTax: 180 }, { gstPercent: 18, lineTax: 90 }]
  });
  assert.equal(checkout.total, 1770);
});

test('Invoice matches checkout for order #1004 including the HSN slab and SAVE10 cap', function () {
  var order = orders['1004'];
  var figures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.deepEqual({
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    lineTax: figures.rows[0].lineTax,
    gstPercent: figures.rows[0].gstPercent
  }, {
    subtotal: checkout.subtotal,
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    lineTax: checkout.lines[0].tax,
    gstPercent: checkout.lines[0].gstPercent
  });
});
