# Testing Guide for Go Umrah Project

This document provides comprehensive information about the testing setup and how to write and run tests for the Go Umrah project.

## 🧪 Testing Setup

The project uses the following testing technologies:

- **Vitest**: Fast unit testing framework
- **React Testing Library**: Component testing utilities
- **Jest DOM**: Custom DOM element matchers
- **JS DOM**: DOM environment for testing

## 📦 Installation

The testing dependencies are already included in `package.json`. To install them:

```bash
npm install
```

## 🚀 Running Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests once (CI mode)
npm run test:run

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

### Test File Structure

```
src/
├── test/
│   ├── setup.js                 # Global test setup
│   ├── utils/
│   │   └── test-utils.jsx       # Custom test utilities
│   └── integration/
│       └── App.test.jsx         # Integration tests
├── components/
│   └── __tests__/               # Component tests
│       ├── Header.test.jsx
│       └── ProductCard.test.jsx
├── pages/
│   └── __tests__/               # Page tests
│       └── Home.test.jsx
├── context/
│   └── __tests__/               # Context tests
│       └── AuthContext.test.jsx
├── services/
│   └── __tests__/               # API service tests
│       └── hotelApi.test.js
└── utils/
    └── __tests__/               # Utility function tests
        └── userProfileUtils.test.js
```

## 📝 Writing Tests

### Component Testing

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '../test/utils/test-utils'
import MyComponent from '../MyComponent'

describe('MyComponent', () => {
  it('renders correctly', () => {
    render(<MyComponent />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('handles user interactions', () => {
    const mockHandler = vi.fn()
    render(<MyComponent onClick={mockHandler} />)

    fireEvent.click(screen.getByRole('button'))
    expect(mockHandler).toHaveBeenCalled()
  })
})
```

### Context Testing

```jsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MyContextProvider, useMyContext } from '../MyContext'

const TestComponent = () => {
  const { value, updateValue } = useMyContext()
  return (
    <div>
      <span data-testid="value">{value}</span>
      <button onClick={() => updateValue('new value')}>Update</button>
    </div>
  )
}

describe('MyContext', () => {
  it('provides context values', () => {
    render(
      <MyContextProvider>
        <TestComponent />
      </MyContextProvider>
    )

    expect(screen.getByTestId('value')).toHaveTextContent('initial value')
  })
})
```

### API Service Testing

```jsx
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockApi = {
  fetchData: vi.fn(),
  postData: vi.fn(),
}

vi.mock('../myApi', () => mockApi)

describe('My API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches data successfully', async () => {
    const mockData = { id: 1, name: 'Test' }
    mockApi.fetchData.mockResolvedValueOnce(mockData)

    const result = await mockApi.fetchData()
    expect(result).toEqual(mockData)
  })
})
```

### Utility Function Testing

```jsx
import { describe, it, expect } from 'vitest'
import { formatUserProfile, validateEmail } from '../userProfileUtils'

describe('User Profile Utils', () => {
  describe('formatUserProfile', () => {
    it('formats user data correctly', () => {
      const user = { name: 'John', email: 'john@example.com' }
      const formatted = formatUserProfile(user)

      expect(formatted.displayName).toBe('John')
      expect(formatted.email).toBe('john@example.com')
    })
  })

  describe('validateEmail', () => {
    it('validates correct emails', () => {
      expect(validateEmail('test@example.com')).toBe(true)
      expect(validateEmail('invalid-email')).toBe(false)
    })
  })
})
```

## 🎯 Test Categories

### 1. Unit Tests
- Test individual functions and components in isolation
- Fast execution
- High coverage of business logic

### 2. Integration Tests
- Test how components work together
- Test API integrations
- Test user workflows

### 3. E2E Tests (Future)
- Test complete user journeys
- Use tools like Playwright or Cypress
- Test in real browser environment

## 🔧 Test Utilities

### Custom Render Function

The project includes a custom render function that provides all necessary providers:

```jsx
import { render, screen } from '../test/utils/test-utils'

// This automatically includes Router, AuthProvider, and CartProvider
render(<MyComponent />)
```

### Mock Data

Common mock data is available in `test-utils.jsx`:

```jsx
import { mockUser, mockProduct, mockHotel, mockTrip } from '../test/utils/test-utils'
```

### Firebase Mocks

Firebase services are automatically mocked in the test setup:

- Firebase Auth
- Firestore
- Storage
- App initialization

## 📊 Coverage

To generate coverage reports:

```bash
npm run test:coverage
```

This will create:
- Console output with coverage summary
- HTML report in `coverage/` directory
- JSON report for CI integration

## 🚨 Common Testing Patterns

### Testing Async Operations

```jsx
it('handles async operations', async () => {
  const mockApi = vi.fn().mockResolvedValue({ data: 'success' })

  render(<Component apiCall={mockApi} />)

  fireEvent.click(screen.getByRole('button'))

  await waitFor(() => {
    expect(screen.getByText('success')).toBeInTheDocument()
  })
})
```

### Testing Error States

```jsx
it('handles errors gracefully', async () => {
  const mockApi = vi.fn().mockRejectedValue(new Error('API Error'))

  render(<Component apiCall={mockApi} />)

  fireEvent.click(screen.getByRole('button'))

  await waitFor(() => {
    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
  })
})
```

### Testing Form Submissions

```jsx
it('submits form with correct data', async () => {
  const mockSubmit = vi.fn()
  render(<Form onSubmit={mockSubmit} />)

  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'test@example.com' }
  })

  fireEvent.click(screen.getByRole('button', { name: /submit/i }))

  await waitFor(() => {
    expect(mockSubmit).toHaveBeenCalledWith({
      email: 'test@example.com'
    })
  })
})
```

## 🔍 Debugging Tests

### Using Test UI

```bash
npm run test:ui
```

This opens a browser interface where you can:
- See test results in real-time
- Debug failing tests
- View coverage information
- Filter and search tests

### Console Logging

```jsx
it('debug test', () => {
  render(<Component />)
  screen.debug() // Logs the current DOM
  screen.debug(screen.getByRole('button')) // Logs specific element
})
```

## 📋 Best Practices

1. **Test Behavior, Not Implementation**
   - Focus on what the user sees and does
   - Avoid testing internal implementation details

2. **Use Semantic Queries**
   - Prefer `getByRole`, `getByLabelText`, `getByText`
   - Avoid `getByTestId` unless necessary

3. **Write Descriptive Test Names**
   - Use "it should..." format
   - Be specific about the expected behavior

4. **Keep Tests Independent**
   - Each test should be able to run in isolation
   - Clean up state between tests

5. **Mock External Dependencies**
   - Mock API calls, Firebase, etc.
   - Use consistent mock data

6. **Test Error Cases**
   - Don't just test happy paths
   - Test error handling and edge cases

## 🚀 CI/CD Integration

Add this to your CI pipeline:

```yaml
- name: Run Tests
  run: npm run test:run

- name: Generate Coverage
  run: npm run test:coverage

- name: Upload Coverage
  uses: codecov/codecov-action@v3
  with:
    file: ./coverage/coverage-final.json
```

## 📚 Additional Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Jest DOM Matchers](https://github.com/testing-library/jest-dom)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)