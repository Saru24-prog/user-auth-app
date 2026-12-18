const PAGES = require('../config/pages');

// Works out what a user can actually do on each page.
// Order: admin gets everything -> group permissions -> custom permissions override.
function getEffectivePermissions(user) {
  const result = {};
  PAGES.forEach((p) => (result[p] = { view: false, add: false, edit: false, delete: false }));

  if (user.role === 'admin') {
    PAGES.forEach((p) => (result[p] = { view: true, add: true, edit: true, delete: true }));
    return result;
  }

  const apply = (list = []) =>
    list.forEach((perm) => {
      result[perm.page] = { view: perm.view, add: perm.add, edit: perm.edit, delete: perm.delete };
    });

  apply(user.group?.permissions);   // from the permission group
  apply(user.customPermissions);    // user-specific overrides

  return result;
}

module.exports = { getEffectivePermissions };