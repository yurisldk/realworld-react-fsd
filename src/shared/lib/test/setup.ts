import { afterEach, jest } from '@jest/globals';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/jest-globals';

// jest-fixed-jsdom exposes undici's FormData so MSW works, which cannot read a jsdom HTMLFormElement.
// Bridge HTMLFormElement construction so React Router <Form> submissions work in Jest.
const UndiciFormData = globalThis.FormData;

class JsdomCompatibleFormData extends UndiciFormData {
  constructor(form?: HTMLFormElement, submitter?: HTMLElement | null) {
    if (form instanceof HTMLFormElement) {
      super();

      Array.from(form.elements).forEach((control) => {
        if (!(
          control instanceof HTMLInputElement ||
          control instanceof HTMLTextAreaElement ||
          control instanceof HTMLSelectElement
        )) {
          return;
        }

        if (!control.name || control.disabled) {
          return;
        }

        if (control instanceof HTMLInputElement && (control.type === 'checkbox' || control.type === 'radio')) {
          if (control.checked) {
            this.append(control.name, control.value);
          }
          return;
        }

        if (control instanceof HTMLInputElement && (control.type === 'submit' || control.type === 'button')) {
          if (control === submitter) {
            this.append(control.name, control.value);
          }
          return;
        }

        this.append(control.name, control.value);
      });

      return;
    }

    super();
  }
}

globalThis.FormData = JsdomCompatibleFormData as typeof FormData;

afterEach(() => {
  jest.clearAllMocks();
  cleanup();
});
