import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { ErrorMessages } from './error-messages.ui';

describe('ErrorMessages', () => {
  it('renders field errors and strips the body prefix', () => {
    render(
      <ErrorMessages
        errors={{
          email: ['is invalid'],
          body: ['Invalid credentials'],
        }}
      />,
    );

    expect(screen.getByText('email is invalid')).toBeInTheDocument();
    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('renders nothing when there are no errors', () => {
    const { container } = render(<ErrorMessages errors={{}} />);

    expect(container).toBeEmptyDOMElement();
  });
});
