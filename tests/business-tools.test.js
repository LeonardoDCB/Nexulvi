'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateHourly } = require('../business-tools');

test('preço-hora aplica custo, remuneração, horas e margem explicitamente', () => {
  assert.equal(calculateHourly({ costs: 2500, pay: 5000, hours: 80, margin: 20 }), 117.1875);
  assert.equal(calculateHourly({ costs: 0, pay: 100, hours: 10, margin: 0 }), 10);
});

test('preço-hora recusa zeros, negativos, limites e valores não numéricos', () => {
  for (const values of [
    { costs: -1, pay: 0, hours: 10, margin: 0 },
    { costs: 0, pay: 0, hours: 0, margin: 0 },
    { costs: 0, pay: 0, hours: 745, margin: 0 },
    { costs: 0, pay: 0, hours: 10, margin: 100 },
    { costs: 1e9 + 1, pay: 0, hours: 10, margin: 0 },
    { costs: '', pay: 0, hours: 10, margin: 0 }
  ]) assert.throws(() => calculateHourly(values), Error);
});
