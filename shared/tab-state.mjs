// A tab may disallow storage. The running game must still be usable.
export function tabState(key) {
  return {
    read() {
      try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
    },
    write(value) {
      try {
        if (value == null) sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, JSON.stringify(value));
      } catch { /* Storage unavailable or full. */ }
    },
  };
}
