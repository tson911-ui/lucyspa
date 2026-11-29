# English name of the group "Gội đầu": "Hari wash" is a typo in the catalog data

**Where it comes from.** The text is not in the code or in a dictionary (searched: web, API, packages, scripts). It is the English name of the service group `GOI_DAU` in the catalog table `service_categories` (`name_en`), imported with the Owner's catalog. The public site shows whatever that column holds: the footer's "Services" column, the services list's group tab, a group's page heading, the booking's group tabs, a service card's group line and the alt text built from the group name.

**Fix for the real catalog (the Owner or the shop, not applied by me).** Exact path, read from the code (`workforce/(app)/services/page.tsx`, `CategoryEdit` in `workforce/screens/services.tsx`, labels in `i18n/workforce.ts`):

1. Open the admin at `/{vi|en}/workforce/services` ("Dịch vụ" / "Services").
2. Tab **Nhóm dịch vụ** ("Service categories"); find the row with code `GOI_DAU`, Vietnamese name "Gội đầu", English name `Hari wash`.
3. Row menu > **Sửa nhóm dịch vụ** ("Edit category").
4. Field **Tên tiếng Anh** ("English name"): change `Hari wash` to **`Hair wash`**; leave the Vietnamese name, order and photo as they are; save.

This is the supported path: it checks the row version and writes the audit record. Nothing else changes (the Vietnamese name, the code `GOI_DAU`, the services, the pictures matched by service code). After the save, the public pages show "Hair wash" once they read the catalog again (cache time not measured; the footer's Services column, the services tab, the group page, the booking tab).

**Fix for the scratch database (done for local review only).**

```
node scripts/fix-category-name-local.mjs lucy_spa_uxaudit_20261001 status
node scripts/fix-category-name-local.mjs lucy_spa_uxaudit_20261001 apply
```

The script refuses any database that is not clearly throw-away on a local host, changes only a row whose English name is exactly `Hari wash` (a second run changes nothing) and raises the row version by one, as the admin does. It is not run against production.

**Not done on purpose.** No code-side replacement of the word (that would hide a data error and break the admin as the source). No change to the Vietnamese name or to other English names.
