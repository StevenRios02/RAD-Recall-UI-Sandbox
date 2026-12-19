// Intake is deferred from the December Beta. Reopening the learner flow needs
// a separate approved release; QA configuration must not activate it implicitly.
export function isIntakeAvailableInBeta(): boolean {
  return false;
}
