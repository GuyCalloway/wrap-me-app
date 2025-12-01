# Testing Documentation

## Test Suite Overview

The WrapMeApp test suite (`test-suite.js`) provides comprehensive coverage of core functionality, rules, and edge cases.

## Running Tests

```bash
# Run the full test suite
npm test

# Or run directly
node test-suite.js
```

**Expected output**: All 53 tests should pass (100%)

---

## Test Coverage

### 1. Generation Rules (5 tests)
**Purpose**: Verify substitution-only items don't appear in generated combinations

- Tests all excluded items: `cardigan`, `hoodie`, `pyjama-bottoms`, `thick-shirt`, `double-socks`
- Validates across multiple temperatures: 15°C, 10°C, 5°C, 0°C, -5°C
- Ensures these items are only available through manual substitution

**Why it matters**: Prevents user confusion by hiding specialty items until needed

### 2. Ordering Rules (20 tests)
**Purpose**: Validate rule system enforcement

**2.1 Conflicts (5 tests)**
- Verifies no conflicting items appear together (e.g., jumper + thick-jumper)
- Tests across temperature range

**2.2 Companion Requirements (5 tests)**
- Ensures vest never appears alone
- Validates companion rules at all temperatures

**2.3 Position Constraints (5 tests)**
- Vest must be first base layer
- Fleece/thick-jumper must be last mid-layer
- Validates across temperature range

**2.4 Temperature Restrictions (3 tests)**
- Light jacket excluded at sub-zero temperatures (0°C, -5°C, -10°C)

**2.5 Sock Temperature Restrictions (6 tests)**
- No socks above 3°C (tests at 10°C, 5°C, 4°C)
- Socks available below 3°C (tests at 2°C, 0°C, -5°C)

**Why it matters**: Ensures medically appropriate and practical recommendations

### 3. Layering Gap Penalty (2 tests)
**Purpose**: Verify bottom-up layering preference

- Top recommendation has no gaps (no BASE + OUTER skipping MID)
- Gap combinations score worse than no-gap combinations
- Validates penalty system (gap penalty = 25 points)

**Why it matters**: Ensures logical, progressive layering

### 4. Temperature Interpolation (1 test)
**Purpose**: Validate smooth transitions between temperature bands

- Tests very elderly male from 9-15°C
- Ensures no sudden jumps in requirements
- Validates interpolation fix (no more 10°C → 11°C jump)

**Why it matters**: Prevents illogical recommendation changes at adjacent temperatures

### 5. Temperature-Dependent Penalties (2 tests)
**Purpose**: Verify cold weather layering allowance

- Cold temperatures (≤5°C) allow more items
- 4-layer combinations rank well at 2°C
- Validates 40% penalty reduction

**Why it matters**: Allows appropriate complexity in extreme cold

### 6. Substitution Rules (1 test)
**Purpose**: Verify data-driven substitution system

- Tests jumper substitutions match config
- Validates all substitutes are expected

**Why it matters**: Ensures substitution system follows configuration

### 7. Age Group Coverage (12 tests)
**Purpose**: Ensure all demographics get recommendations

- Tests 6 age groups: infant, child, teen, adult, elderly, very-elderly
- Tests both genders for each age group
- Validates recommendations exist for all combinations

**Why it matters**: Ensures inclusive, comprehensive coverage

### 8. Edge Cases (6 tests)
**Purpose**: Validate extreme conditions and adjustments

**8.1 Extreme Temperatures (5 tests)**
- Tests -15°C, -10°C, 0°C, 27°C, 35°C
- Ensures recommendations generated at all extremes

**8.2 Warmth Adjustment (1 test)**
- Validates adjustment slider affects recommendations
- Tests -2, 0, +2 adjustment values

**Why it matters**: Ensures robustness and user customization works

---

## Test Statistics

| Category | Tests | Description |
|----------|-------|-------------|
| Generation Rules | 5 | Substitution-only items |
| Ordering Rules | 20 | Conflicts, companions, positions, restrictions |
| Layering Gaps | 2 | Bottom-up layering preference |
| Interpolation | 1 | Smooth temperature transitions |
| Temperature Penalties | 2 | Cold weather layering |
| Substitutions | 1 | Data-driven substitutes |
| Age Coverage | 12 | All demographics |
| Edge Cases | 6 | Extremes and adjustments |
| **Total** | **53** | **100% coverage** |

---

## Key Assertions

### Critical Tests (must pass)

1. **No excluded items in generation** - Validates substitution-only system
2. **Top recommendation has no gaps** - Validates layering preference
3. **Smooth interpolation** - Validates temperature bug fix
4. **All age groups covered** - Validates inclusivity

### Quality Tests (should pass)

1. **No conflicting items** - Code quality
2. **Position constraints enforced** - Rule system working
3. **Temperature restrictions** - Medical accuracy
4. **Warmth adjustment works** - User customization

---

## Test Failures

### Common Failure Scenarios

**If Generation Rules fail:**
- Check `GENERATION_RULES.excludeFromGeneration` in config.js
- Verify item generation logic in engine.js

**If Ordering Rules fail:**
- Check `ORDERING_RULES` in config.js
- Verify validation logic in validationRules.js

**If Layering Gap tests fail:**
- Check `PRACTICALITY_WEIGHTS.layeringGap` value (should be 25)
- Verify `calculateLayeringGapPenalty()` in scoringUtils.js

**If Interpolation test fails:**
- Check `getTemperatureBand()` in temperatureUtils.js
- Verify band finding logic (find/findLast usage)

**If Temperature Penalty tests fail:**
- Check temperature-dependent logic in scoringUtils.js
- Verify 5°C threshold and 40% reduction

---

## Adding New Tests

### Test Structure

```javascript
section('NEW TEST CATEGORY');

console.log('Test: Description\n');

// Your test logic here
const result = someFunction();

test(
    'Test name',
    result === expectedValue,
    `Optional details: ${result}`
);
```

### Helper Function

```javascript
function test(name, condition, message = '') {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  ✅ ${name}`);
        if (message) console.log(`     ${message}`);
    } else {
        failedTests++;
        console.log(`  ❌ ${name}`);
        if (message) console.log(`     ${message}`);
    }
}
```

---

## Continuous Integration

### Pre-commit Hook (recommended)

```bash
#!/bin/sh
# .git/hooks/pre-commit

npm test

if [ $? -ne 0 ]; then
  echo "Tests failed. Commit aborted."
  exit 1
fi
```

### GitHub Actions (future)

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test
```

---

## Test Maintenance

### When to Update Tests

1. **After config changes** - Update assertions to match new values
2. **After algorithm changes** - Verify behavior still correct
3. **New features** - Add tests for new functionality
4. **Bug fixes** - Add regression tests

### Test Hygiene

- Keep tests focused and isolated
- Use descriptive test names
- Group related tests in sections
- Update test counts in documentation

---

## Performance

**Test suite runtime**: ~2-3 seconds

**Breakdown:**
- Generation rules: 0.5s
- Ordering rules: 0.8s
- Other tests: 0.7-1s

**Optimization opportunities:**
- Cache recommendations for repeated scenarios
- Parallel test execution (future)

---

## Related Files

- `test-suite.js` - Main test suite
- `generate-analysis-data.js` - Data generation utility (not a test)
- `eslint.config.js` - Linting configuration
- `package.json` - Test scripts

---

## Support

### If tests fail unexpectedly:

1. Check recent code changes
2. Review error messages
3. Run tests individually:
   ```bash
   node test-suite.js | grep "❌"
   ```
4. Check related configuration in config.js
5. Verify no breaking changes in dependencies

### If tests pass but behavior seems wrong:

1. Add new test case for the scenario
2. Run `npm test` to verify it fails
3. Fix the code
4. Verify test now passes

---

## Version History

### v1.0 (Current)
- 53 comprehensive tests
- 100% pass rate
- Covers all core functionality
- Validates recent fixes (interpolation, layering gaps)

---

## Summary

✅ **53 tests covering 8 categories**
✅ **100% pass rate**
✅ **Validates critical functionality**
✅ **Catches regressions**
✅ **Fast execution (~2-3s)**

Run `npm test` before every commit to ensure code quality!
