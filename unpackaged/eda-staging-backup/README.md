# EDA-Staging Alumni site backup (taken 2026-12-15)

Snapshot of the **Alumni** Experience Cloud site (`site/Alumni1`, URL prefix `alumni`) on `eda-staging`, taken before the sandbox is refreshed from production. **Production has no Alumni network, no `content/Alumni` CMS workspace, and none of the `UST_Portal_*` objects**, so after the refresh everything here has to be put back from the repo plus this folder.

The folder holds only what the refresh would lose and `force-app` does not already have. `force-app` stays the source of truth for the widget system (objects, Apex, LWC, permission sets). For almost every file the two share, the repo is newer than staging.

## Contents

| Folder | What it is | Format |
|---|---|---|
| `site/` | The site itself: `DigitalExperienceBundle` `site/Alumni1` (18 routes, 18 views, 3 theme layouts) and `content/Alumni`, `Network` Alumni, `CustomSite` Alumni, `DigitalExperienceConfig` Alumni1, `NavigationMenu` SFDC_Default_Navigation_Alumni, `Audience` Default_Alumni. `package.xml` included. | SFDX source |
| `dependencies/` | Staging-only metadata the site uses that is **not** in `force-app`. `package.xml` included. Details below. | SFDX source (flat, no `main/default`) |
| `staging-versions-of-repo-files/` | Staging's copy of repo-tracked files whose content differs from the repo, ignoring end-of-file newlines and `&apos;` encoding. Paths mirror `force-app/main/default/`. Reference only (see below). | SFDX source |
| `data/` | `UST_Portal_Widget__c` (40 records) and `UST_Portal_Zone_Placement__c` (29 records), plus the one `summit__Summit_Events_Email__c` record the event flows depend on (see restore step 7), exported with `sf data export tree`. | JSON for `sf data import tree` |
| `cms/` | The single content item in the Alumni CMS workspace: `Login Background` image (JPEG, 2047x1370), plus its title and alt text. Metadata retrieve does not return CMS images. | binary + JSON |

### `dependencies/` detail

- **Event pages (Yen):** LWCs `alumniEventListings`, `alumniMyEventRegistrations`, `alumniMyUpcomingEvents`; Apex `AlumniMyEventRegistrationsController`, `AlumniMyUpcomingEventsController` (no test classes exist on staging for these two).
- **Flows used by site pages:** `SF_Alumni_Registration` (Home and Register; newer than prod), `SF_Community_Event_Creation_Alumni_Event_in_a_Box_App` (Event Creation; staging only), `SF_Community_Event_Creation` (old version of that page), `SF_Summit_Events_Review_by_Owner` (subflow; newer than prod), `SF_Business_Directory`, `SF_LawyersearchFiltered` (both also in prod, included so the set is complete).
- **Summit Events audience fields (staging only):** `summit__Summit_Events__c` `Academic_Major_s__c`, `Athletic_Affiliation_s__c`, `Class_Year__c`, `College__c`, `Content_Sender_Keys__c`, `Degree_Level_s__c`, `Event_Location_Type_s__c`, `Geo_Locations__c`, `St_Thomas_Connection__c`, `Volunteer_Status__c`; `summit__Summit_Events_Instance__c.Days_Until_Event_Instance__c`; record type `summit__Summit_Events__c.Community_Created`; FlexiPage `Summit_Events_Record_Page1`. The fields use the global value sets in `force-app`.
- **Access:** permission sets `Alumni_Portal_Guest_User`, `Alumni_Account_Claim_Guest`, `Alumni_Community_User`, `Summit_Events_Registrant_Custom`; profiles `Alumni Profile` (the site guest profile) and `Alumni Community User` (the self-registration profile set on the Network). Profiles were retrieved with only the listed classes and objects, so they hold FLS for those alone.
- **Admin UI:** layouts for `Alumni_Favorite__c`, `UST_Portal_Widget_Item__c`, `UST_Portal_Zone_Placement__c`, `Alumni_Directory__c`, `Professional_Directory__c`; sharing rules for `Alumni_Favorite__c` and `UST_Portal_Zone_Placement__c`.
- **Login components created with the site:** Aura `loginForm`, `forgotPassword`, `selfRegister`, `setExpId`, `setStartUrl` with their `Lightning*Controller` classes and tests. Creating the site again generates them, so deploy these only if they are missing.
- **CSP trusted sites:** `UST_AWS_S3`, `UST_Qualtricx` (staging only), `CapriocornTempateAssets`, `USTTemplateTypeKit`, `USTTemplateTypeKit2` (also in prod).

### Using `staging-versions-of-repo-files/`

Do not deploy this folder wholesale. `PortalPageRegistry.cls`, `ustPageContextPicker`, and the widget objects are **older** on staging than in the repo. The parts worth taking from here are the configuration made in the org:

- `globalValueSets/Geo_Locations` and `St_Thomas_Connection`: the full value lists. The repo copies are trimmed.
- `objects/Professional_Directory__c/recordTypes/*`: the full picklist restrictions. The repo strips them on purpose; see `docs/AI-TOOLS-CONFIG.md`, item 5.
- List view columns (`UST_Portal_Widget__c.All`, `Professional_Directory__c.All1` and `All_Alumni_Business`), plus two list views that exist only on staging: `UST_Portal_Widgets_Created_by_Me` and `Alumni_News__c.Alumni_Relations_Alumni_News`.
- `sharingRules/UST_Portal_Widget__c`: staging lacks the repo's portal-user rule. Keep the repo version.

## Restore order (after the refresh)

1. **Repo metadata:** deploy `force-app` to the refreshed sandbox.
2. **Dependencies, minus the guest profile:** deploy `dependencies/`, leaving out `profiles/Alumni Profile.profile-meta.xml`. That profile does not exist until the site does. Summit Events and EDA are already installed in prod.
3. **Create the site:** `Alumni`, Build Your Own (LWR), prefix `alumni` (`cci task run create_community` uses these exact values).
4. **Site metadata:** deploy `site/`. Before deploying, fix the nav menu binding: `sfdc_cms__themeLayout/scopedHeaderAndFooter/content.json` holds staging's `Default_Navigation3`. Replace it with the new org's `NavigationLinkSet.DeveloperName`, or run `tasks/sync_navigation_menu.py` with `content_path` pointed at this folder.
5. **Guest profile:** deploy `dependencies/profiles/Alumni Profile.profile-meta.xml`.
6. **CMS image:** upload `cms/login-background.jpg` to the Alumni workspace as `Login Background`, then reselect it on the Login page background in Builder. The content key changes, so the old one in `sfdc_cms__view/login/content.json` will not resolve.
7. **Data:** `sf data import tree --files unpackaged/eda-staging-backup/data/UST_Portal_Widget__c.json --target-org <alias>` (and the same for the zone placement file).
   **Hard-coded Id in the event flows.** `SF_Community_Event_Creation` and `SF_Community_Event_Creation_Alumni_Event_in_a_Box_App` look up `summit__Summit_Events_Email__c` `a0odi000002gEILAA2` ("Thank you for registering", Registered). That record was created on staging under the event "Test" and is gone after the refresh. `data/summit__Summit_Events_Email__c.json` holds its fields; its `summit__Event__c` parent is not included. Recreate it under an event, then replace the Id in both flows before deploying them. The flows' other hard-coded Ids (record types, queues, profile, account) date from production and should survive the refresh, but check them.
8. **Manual settings no deploy carries over:**
   - Assign the guest user's permission sets: `Alumni_Account_Claim_Guest`, `Alumni_Portal_Guest_User`, `Summit_Events_Registrant` (managed), `Summit_Events_Registrant_Custom`. Staging does **not** assign the repo's `Alumni_Community_Guest`; add that too if the widget zones should work for guests.
   - The reCAPTCHA secret key was **removed** from `networks/Alumni.network-meta.xml`. Re-enter it in Setup if it is used.
   - After the refresh, the Network's `emailSenderAddress` will end in `.invalid` again. Verify it.
   - Publish the site.

## How this was produced

Listed metadata in `eda-staging` and production (`my-hub-org`), kept the components that exist only on staging (or that are newer there), narrowed them to what the Alumni site references (component, flow, Apex, and field references, traced two levels deep), and compared the rest against `force-app`. Working files and the full comparison are in `ai-logs/eda-staging-backup/` (gitignored, local only): `staging-delta.tsv` lists every staging-only or staging-newer component in the org, alumni-related or not.
