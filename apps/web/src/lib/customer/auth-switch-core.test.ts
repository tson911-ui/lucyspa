import assert from 'node:assert/strict';
import { test } from 'node:test';
import { consumeInPlaceNavigation, markInPlaceNavigation } from '../in-place-navigation';
import {
  authAxis,
  authModeFromPath,
  authModeHref,
  authMounted,
  authProgress,
  otherAuthMode,
  panelTravelPercent,
} from './auth-switch-core';

// New (Owner, 2026-10-30, third order): the sign-in / register card derives its mode from the address, writes the address of the other mode, and draws both forms only while it changes.

test('the mode is the address: /register is registration, /login (or anything else under the sign-in routes) is sign-in, a missing pathname is the route default', () => {
  assert.equal(authModeFromPath('/vi/account/register', 'login'), 'register');
  assert.equal(authModeFromPath('/en/account/register/', 'login'), 'register');
  assert.equal(authModeFromPath('/vi/account/login', 'register'), 'login');
  assert.equal(authModeFromPath(null, 'register'), 'register');
  assert.equal(authModeFromPath('/vi/account/forgot-password', 'login'), 'login');
  assert.equal(otherAuthMode('login'), 'register');
  assert.equal(otherAuthMode('register'), 'login');
});

test('the address of a mode carries only the page to return to; the notices of a sign-in visit are left', () => {
  assert.equal(
    authModeHref('/vi/account', 'register', '?next=%2Fvi%2Faccount%2Fbook&expired=1'),
    '/vi/account/register?next=%2Fvi%2Faccount%2Fbook',
  );
  assert.equal(authModeHref('/en/account', 'login', ''), '/en/account/login');
  assert.equal(authModeHref('/en/account', 'login', '?activated=1'), '/en/account/login');
});

test('at rest only the mode form is drawn; while the card changes both are, so the one that leaves stays until the motion has ended', () => {
  assert.deepEqual(authMounted('login', false), { login: true, register: false });
  assert.deepEqual(authMounted('register', false), { login: false, register: true });
  assert.deepEqual(authMounted('register', true), { login: true, register: true });
  assert.deepEqual(authMounted('login', true), { login: true, register: true });
});

test('the timeline ends are the two modes and the panel travels the share of the card the forms take, in its own widths', () => {
  assert.equal(authProgress('login'), 0);
  assert.equal(authProgress('register'), 1);
  // A panel of 38 % of the card moves (100 - 38) / 38 of its own width to go from the right side to the left.
  assert.ok(Math.abs(panelTravelPercent(38) - 163.1578947) < 0.001);
  assert.equal(panelTravelPercent(0), 0);
  assert.equal(panelTravelPercent(100), 0);
  assert.equal(authAxis(' x '), 'x');
  assert.equal(authAxis('y'), 'y');
  assert.equal(authAxis(''), 'y');
});

test('a change of address that is not a change of page is marked once, for the first reader only', () => {
  assert.equal(consumeInPlaceNavigation(), false);
  markInPlaceNavigation();
  assert.equal(consumeInPlaceNavigation(), true);
  assert.equal(consumeInPlaceNavigation(), false);
});
