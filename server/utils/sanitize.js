const PAGES = require('../config/pages');

// Cleans permission data sent by the admin UI:
// - keeps only real pages
// - turns values into true/false
// - if add/edit/delete is allowed, view is turned on too (can't edit what you can't see)
function sanitizePermissions(list = []) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((p) => p && PAGES.includes(p.page))
    .map((p) => {
      const add = !!p.add, edit = !!p.edit, del = !!p.delete;
      return { page: p.page, view: !!p.view || add || edit || del, add, edit, delete: del };
    });
}

module.exports = { sanitizePermissions };