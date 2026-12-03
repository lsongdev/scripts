import { h, useEffect, useRef } from '../react.js';
import { toast as showToast } from '../../dom/toast.js';

let notify = () => {};

/** Show a message using the mounted Toaster; accepts a variant or options. */
export function toast(message, options = 'info') {
  return notify(message, typeof options === 'string' ? { variant: options } : options);
}

/** Mount one per application. The DOM layer owns messages and timers. */
export function Toaster({ duration = 3500, dangerDuration = 8000, closeLabel = 'Close' }) {
  const ref = useRef(null);
  const defaults = useRef({});
  defaults.current = { duration, dangerDuration, closeLabel };
  useEffect(() => {
    const controller = new AbortController();
    const container = ref.current;
    const listener = (message, options) => {
      const { duration, dangerDuration, closeLabel } = defaults.current;
      const signal = options.signal
        ? AbortSignal.any([controller.signal, options.signal])
        : controller.signal;
      return showToast(message, {
        duration: options.variant === 'danger' ? dangerDuration : duration,
        closeLabel, ...options, container, signal,
      });
    };
    notify = listener;
    return () => {
      if (notify === listener) notify = () => {};
      controller.abort();
    };
  }, []);
  return h('div', { ref, className: 'toasts', popover: 'manual' });
}
