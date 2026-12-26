/* eslint max-lines: "off" */
var tape = require('tape');

var compiler = require('../index');
var languages = require('../languages');
var instructions = languages.instructions;

// #240: these five maneuvers used to fall back to the `default` modifier, so a
// bare `left` or `right` printed the wrong instruction. They now carry explicit
// `left` and `right` keys in every language; these tests fail if a key goes
// missing or if the compiler stops reading it.
var MANEUVERS = ['continue', 'end of road', 'fork', 'merge', 'new name'];
var MODIFIERS = ['left', 'right'];

tape.test('v5 explicit left and right instructions exist for every language', function(assert) {
    var codes = Object.keys(instructions);
    assert.ok(codes.length > 0, 'languages are loaded');
    codes.forEach(function(code) {
        MANEUVERS.forEach(function(maneuver) {
            MODIFIERS.forEach(function(modifier) {
                var byModifier = instructions[code].v5[maneuver];
                assert.ok(byModifier, code + ': ' + maneuver + ' is a maneuver type');
                assert.ok(
                    byModifier[modifier] && byModifier[modifier].default,
                    code + ': ' + maneuver + ' has a ' + modifier + ' instruction'
                );
            });
        });
    });
    assert.end();
});

tape.test('v5 compiles a bare left or right from the explicit instruction', function(assert) {
    var v5 = compiler('v5');
    Object.keys(instructions).forEach(function(code) {
        MANEUVERS.forEach(function(maneuver) {
            MODIFIERS.forEach(function(modifier) {
                var step = {maneuver: {type: maneuver,
                    modifier: modifier}};
                var expected = instructions[code].v5[maneuver][modifier].default;
                // A phrase with a token is filled in by the compiler, so only
                // the plain ones can be compared as written.
                if (expected.indexOf('{') !== -1) return;
                var actual = v5.compile(code, step, {});
                assert.equal(
                    actual.toLocaleLowerCase(code),
                    expected.toLocaleLowerCase(code),
                    code + ': ' + maneuver + ' ' + modifier + ' uses its own instruction'
                );
            });
        });
    });
    assert.end();
});

tape.test('v5 keeps the direction word as a token for formatToken', function(assert) {
    var v5 = compiler('v5');
    var tag = function(name, value) {
        return name === 'modifier' ? '[' + value + ']' : value;
    };
    Object.keys(instructions).forEach(function(code) {
        MANEUVERS.forEach(function(maneuver) {
            MODIFIERS.forEach(function(modifier) {
                var step = {maneuver: {type: maneuver,
                    modifier: modifier}};
                assert.ok(
                    v5.compile(code, step, {formatToken: tag}).indexOf('[') !== -1,
                    code + ': ' + maneuver + ' ' + modifier + ' keeps its direction word formattable'
                );
            });
        });
    });
    assert.end();
});
