pragma circom 2.0.0;

// Include standard comparators from circomlib
include "../node_modules/circomlib/circuits/comparators.circom";

// Age Verification Circuit
// Proves that (currentYear - birthYear) >= minAge
// WITHOUT revealing birthYear.
template AgeProof() {
    // Private Input: User's confidential birth year
    signal input birthYear;

    // Public Inputs: Context for verification (known by verifier)
    signal input currentYear;
    signal input minAge;

    // Output: 1 if valid, 0 if invalid
    signal output isValid;

    // 1. Calculate Age
    // Constraint: age = currentYear - birthYear
    signal age;
    age <== currentYear - birthYear;

    // 2. Verify Age >= minAge
    // We use GreaterEqThan(bits). 7 bits covers ages up to 127.
    component ge = GreaterEqThan(7);
    ge.in[0] <== age;
    ge.in[1] <== minAge;

    // 3. Set Output
    isValid <== ge.out;

    // 4. Force valid to be 1 (Constraint)
    // This ensures the proof cannot be generated if the condition is false.
    isValid === 1;
}

// Main component with public inputs
component main {public [currentYear, minAge]} = AgeProof();
