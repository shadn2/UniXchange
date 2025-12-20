# Backend Testing Documentation

## Test Structure

Tests are organized by feature area into separate files for better maintainability:

- `health.test.ts` - API health check endpoint tests
- `auth.test.ts` - Authentication and authorization tests (registration, login, OTP, tokens)
- `user.test.ts` - User profile management tests
- `listing.test.ts` - Listing CRUD and filtering tests  
- `message.test.ts` - Messaging system tests (conversations, chats, messages)
- `integration.test.ts` - API response structure and validation tests

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## Test Coverage

Current coverage as of latest test run:

- **Statement Coverage**: 49.74%
- **Branch Coverage**: 22.22%
- **Function Coverage**: 41.48%
- **Line Coverage**: 46.74%

### Coverage Report Location

After running `npm run test:coverage`, detailed coverage reports are generated in:
- HTML report: `coverage/lcov-report/index.html`
- Summary report: `coverage/coverage-summary.json`

## Test Categories

### Unit Tests

Each file contains unit tests for specific API endpoints:

- **Authentication Tests (12 tests)**: Domain validation, registration validation, login validation, OTP verification, token authentication
- **User Tests (9 tests)**: Profile retrieval, profile updates, public profile access, validation
- **Listing Tests (16 tests)**: CRUD operations, filtering, searching, pagination, validation
- **Message Tests (14 tests)**: Conversations, chat creation, message sending, read status, access control
- **Health/Route Tests (2 tests)**: Health check, 404 handling

### Integration Tests (20 tests)

The `integration.test.ts` file contains comprehensive tests that verify:

- API response structures across all endpoints
- Pagination behavior and consistency
- Error handling and validation
- Authentication flow
- Public vs protected route behavior
- Categories API structure

These tests focus on ensuring the API contract is maintained and responses have the expected structure.

## Test Conventions

### Test Structure

Tests follow the Arrange-Act-Assert pattern:

```typescript
it('should reject invalid email format', async () => {
  // Arrange
  const invalidData = { email: 'not-an-email', password: 'Password123' };
  
  // Act
  const response = await request(app)
    .post('/api/v1/auth/login')
    .send(invalidData);
  
  // Assert
  expect(response.status).toBe(400);
  expect(response.body).toHaveProperty('message', 'Validation error');
});
```

### Naming Conventions

- Test files: `<feature>.test.ts`
- Test descriptions: Start with "should" for clarity
- Grouped by feature using `describe()` blocks

### Test Data

- Use unique data per test run (e.g., `Date.now()` in email addresses)
- Avoid hardcoded UUIDs that may not exist
- Test validation with invalid data, not just happy paths

## CI/CD Integration

Tests run automatically on GitLab CI/CD:

```yaml
backend:test:
  stage: test
  script:
    - npm run test:coverage
  coverage: '/All files[^|]*\|[^|]*\s+([\d\.]+)/'
  artifacts:
    reports:
      coverage_report:
        coverage_format: cobertura
        path: coverage/cobertura-coverage.xml
```

Coverage reports are uploaded as artifacts and displayed in merge requests.

## Future Improvements

Potential areas for enhanced testing:

1. **Increase Coverage**: Add positive test cases for authenticated endpoints
2. **Mobile Tests**: Add React Native component and integration tests
3. **E2E Tests**: Add end-to-end tests for critical user journeys
4. **Performance Tests**: Add load testing for high-traffic endpoints
5. **Security Tests**: Add specific security vulnerability tests

## Troubleshooting

### Database Connection Issues

If tests fail with database errors:

```bash
# Ensure PostgreSQL is running
npx prisma migrate deploy
npx prisma generate
```

### Test Isolation

Tests use the same database. If tests interfere with each other:
- Use unique identifiers (timestamps, UUIDs)
- Clean up test data in `afterAll()` hooks if needed

### Timeout Issues

For slow tests, increase timeout:

```typescript
jest.setTimeout(30000); // 30 seconds
```

## Contributing

When adding new features:

1. Create tests in the appropriate file (or new file if needed)
2. Include both validation tests (negative cases) and success tests (positive cases)
3. Update this README if adding new test categories
4. Ensure tests pass locally before committing
5. Check coverage doesn't decrease significantly
