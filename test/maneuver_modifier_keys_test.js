/* eslint max-lines: "off" */
var tape = require('tape');

var compiler = require('../index');
var languages = require('../languages');
var instructions = languages.instructions;

// #240: these five maneuvers used to fall back to the `default` modifier, so a
// bare `left` or `right` printed the wrong instruction. They now carry explicit
// `left` and `right` keys in the English source; these tests fail if a key goes
// missing there or if the compiler stops reading it.
//
// Translations arrive through Transifex, so the other languages only carry the
// new keys once their file has been synchronized. Until then they fall back to
// `default`, which is what they did before this change, and the compiler tests
// below pick each language up as soon as it has the keys.
var MANEUVERS = ['continue', 'end of road', 'fork', 'merge', 'new name'];
var MODIFIERS = ['left', 'right'];

function hasExplicit(code) {
    return MANEUVERS.every(function(maneuver) {
        var byModifier = instructions[code].v5[maneuver];

        return MODIFIERS.every(function(modifier) {
            return byModifier && byModifier[modifier] && byModifier[modifier].default;
        });
    });
}

tape.test('v5 the English source has explicit left and right instructions', function(assert) {
    assert.ok(instructions.en, 'en is loaded');
    MANEUVERS.forEach(function(maneuver) {
        MODIFIERS.forEach(function(modifier) {
            var byModifier = instructions.en.v5[maneuver];
            assert.ok(byModifier, 'en: ' + maneuver + ' is a maneuver type');
            assert.ok(
                byModifier[modifier] && byModifier[modifier].default,
                'en: ' + maneuver + ' has a ' + modifier + ' instruction'
            );
        });
    });
    assert.end();
});

tape.test('v5 compiles a bare left or right from the explicit instruction', function(assert) {
    var v5 = compiler('v5');
    var codes = Object.keys(instructions).filter(hasExplicit);
    assert.ok(codes.indexOf('en') !== -1, 'en is one of the languages with the keys');
    codes.forEach(function(code) {
        MANEUVERS.forEach(function(maneuver) {
            MODIFIERS.forEach(function(modifier) {
                var step = {maneuver: {type: maneuver,
                    modifier: modifier}};
                var entry = instructions[code].v5[maneuver][modifier];
                var original = entry.default;
                // Most phrases carry a token the compiler fills in, so comparing
                // the text as written would skip them all. Put a distinct marker
                // in the explicit instruction instead: the compiler has to
                // return that marker, which fails if it falls back to `default`.
                var marker = 'marker ' + code + ' ' + maneuver + ' ' + modifier;
                try {
                    entry.default = marker;
                    var actual = v5.compile(code, step, {});
                    assert.equal(
                        actual.toLocaleLowerCase(code),
                        marker.toLocaleLowerCase(code),
                        code + ': ' + maneuver + ' ' + modifier + ' uses its own instruction'
                    );
                } finally {
                    entry.default = original;
                }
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
    var codes = Object.keys(instructions).filter(hasExplicit);
    codes.forEach(function(code) {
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
