import { showError } from '../notifications';
import { checkScannedLink, type HalfHandlers } from './scannedLink';

function useLink(form: HTMLFormElement, handlers: HalfHandlers): void {
  const input = form.elements.namedItem('link') as HTMLInputElement;
  const result = checkScannedLink(input.value.trim(), handlers.current());
  if ('problem' in result) return showError(result.problem);
  input.value = '';
  handlers.receive(result.halves);
}

export function initLinkInput(handlers: HalfHandlers): void {
  document.querySelectorAll<HTMLFormElement>('[data-link-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      useLink(form, handlers);
    });
  });
}
