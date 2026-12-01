import { DEFAULT_CATEGORIES, categoryKey, cleanCategory } from './domain.js';

// Demo explícita, solo en memoria. Nunca se mezcla con una planilla real.
export function createDemoStore() {
  const categories = [...DEFAULT_CATEGORIES];
  const movements = [];
  return {
    async read() { return { title: 'Planilla de prueba', categories: [...categories], movements: [...movements] }; },
    async saveMovement(pending) {
      await new Promise(resolve => setTimeout(resolve, 450));
      const alreadySaved = movements.some(item => item.id === pending.movement.id);
      if (!alreadySaved) movements.push({ ...pending.movement });
      return { alreadySaved };
    },
    async addCategory(raw) {
      const name = cleanCategory(raw);
      if (!name || name.length > 80) throw new Error('Ingresá una categoría de entre 1 y 80 caracteres.');
      const existing = categories.find(item => categoryKey(item) === categoryKey(name));
      if (!existing) categories.push(name);
      return { name: existing || name, existed: Boolean(existing) };
    },
  };
}
