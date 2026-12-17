/*
 * Capa de almacenamiento.
 * Hoy usa localStorage (datos solo en este navegador).
 * Para pasar a una base de datos compartida, basta con reemplazar
 * el contenido de load() y save() (ver README.md).
 */
const Store = (() => {
  const KEY = 'encuentralo-u:registros:v1';

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function save(items) {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      return true;
    } catch {
      return false; // almacenamiento lleno o bloqueado por el navegador
    }
  }

  return { load, save };
})();
