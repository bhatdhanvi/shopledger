'use strict';

var test = require('node:test');
var assert = require('node:assert');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('CURRENT BEHAVIOUR: check permits buying the last sellable unit', function () {
  var products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];

  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects quantities above sellable stock and accepts zero', function () {
  var products = [
    { id: 1, name: 'Widget', stock: 1, reserved: 0 },
    { id: 2, name: 'Reserved widget', stock: 4, reserved: 3 }
  ];

  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Widget is out of stock (1 sellable available)'
  });
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
  assert.deepStrictEqual(inventory.check(products, [{ id: 2, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores stock once and preserves reserved inventory', function () {
  var product = { id: 7, sku: 'SKU-7', name: 'Widget', hsn: '1234', price: 10, stock: 5, reserved: 1 };
  var db = {
    products: [product],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 2 }]
    }]
  };
  var before = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, db.orders[0].items);
  var afterReserve = { stock: product.stock, reserved: product.reserved };
  var result = orders.cancel(db, 1001, 'Test cancellation');
  var afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepStrictEqual(before, { stock: 5, reserved: 1 });
  assert.deepStrictEqual(afterReserve, { stock: 3, reserved: 1 });
  assert.strictEqual(result.ok, true);
  assert.deepStrictEqual(afterCancel, before);
  assert.strictEqual(db.orders[0].status, 'cancelled');
  assert.strictEqual(orders.cancel(db, 1001, 'Second cancellation').ok, false);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, before);
});

test('a customer can buy exactly the remaining sellable quantity, but never more', function () {
  var products = [{ id: 1, name: 'Widget', stock: 4, reserved: 3 }];

  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.strictEqual(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
});

test('cancelling a pending order restores stock exactly once and preserves reservations', function () {
  var product = { id: 7, sku: 'SKU-7', name: 'Widget', hsn: '1234', price: 10, stock: 5, reserved: 1 };
  var item = { id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 2 };
  var db = {
    products: [product],
    orders: [{ id: 1001, status: 'pending', paymentMode: 'cash', items: [item] }]
  };

  inventory.reserve(db.products, [item]);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 3, reserved: 1 });
  assert.strictEqual(orders.cancel(db, 1001, 'Test cancellation').ok, true);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 1 });
  assert.strictEqual(orders.cancel(db, 1001, 'Test cancellation').ok, false);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 1 });
});
