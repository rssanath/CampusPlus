# Campus+ for NHCE

A student concept for Swiggy Food for Thought 2.0. Students order different meals, pay separately and collect labelled bags at the same campus gate. Compatible kitchens share a trip only if both groups benefit or break even.

## Run it in one minute

1. Extract the ZIP. Open **dist/index.html** in Brave, Chrome or Edge. All fonts, artwork, scripts and styles are included. No installation or account is needed.
2. Click **Demo → Play guided demo**. Use the pause and arrow buttons to control the ten scenes. Click the × in the walkthrough bar to resume manual control.
3. Use **Demo → Reset to ₹79 example** before a recording. This resets the batch, saved dishes, menu imports and settings. The profile and orders are simulated. A refresh can restore the last state where browser storage is available.
4. For a recording plan and voiceover, open **DEMO.md**.

If a managed browser blocks local scripts, open a terminal in the extracted project and run `python -m http.server 4173 --bind 127.0.0.1 --directory dist` or use `py` on Windows. Visit [the local app](http://127.0.0.1:4173/). Stop with Ctrl+C.

## Deploy privately

Use a static host with access controls. Configure restricted access before uploading. Keep the repository private. The competition brief requires Swiggy approval before any public showcase. A noindex tag alone does not restrict access.

| Setting | Value |
| --- | --- |
| Framework | Static HTML or Other |
| Install and build commands | Leave blank |
| Publish directory | `dist` |
| Entry | `index.html` |
| Environment variables | None |

For a manual upload, put the **contents of dist** at the web root, keeping the subfolders intact. For a private repository import, use the project root and select `dist` as the output directory. Do not upload tests, tools or any local menu export to the published directory.

Check that the permitted reviewer can open the app and that an unauthorised visitor is blocked. Verify **Demo → Try the ₹82 delay case → Join batch & run cutoff** displays **₹0 charged**. Reset to the ₹79 example.

The supplied competition brief asks for a business case PDF of up to five slides and an accessible video link. Record your own walkthrough, test the link with a separate authorised viewer, and use the [submission form](https://tally.so/r/o9RLeO). Keep contest materials private.

## Try the app manually

- **Student** — Switch the NHCE profile between verified and unverified. Choose a lunch or dinner slot, search dishes, save favourites, filter veg meals or browse a kitchen. Use the price slider or click the ₹ amount to edit the exact limit. Click **Shared delivery** to inspect the split. On a phone, use **View order** for the basket.
- **Restaurant** — Select any of the three kitchens. Change preparation time, available meals for the slot or a discount at four or more orders. Each change affects the same batch. Capacity cannot be reduced below reserved meals. Remove a dish from the cart first to test a completely full kitchen.
- **Dispatch** — Adjust vehicle capacity or delay Roll Republic. The route map, fees and reason for splitting change together. After a declined order, the dispatch view drops the student and recalculates the remaining group.
- **Pickup** — In Student, review the batch, run cutoff and simulate payment. Pack in Restaurant or fast-forward in Student. Dispatch, simulate arrival, then open **Verify pickup**. Enter the four digits from the pass or simulate scanning the QR. A wrong number leaves the pass active. A successful handover marks it used.

## Explain the numbers

Every number is illustrative. The 1 PM example starts with 13 existing students. Shiv's biryani adds one more. The other students are simulated with one order each and no spending limit. Only Shiv's cart and price lock are editable.

| Default route | Before combining | After combining |
| --- | --- | --- |
| Biryani House, 4 orders | ₹48 | Shared with Roll Republic |
| Roll Republic, 6 orders | ₹60 | ₹90 for both shops |
| Campus Café, 4 orders | ₹48 | ₹48 on a separate route |
| Transport total | ₹156 | ₹138 |

The ₹65 meal plus ₹5 in example taxes and packaging costs ₹70 before delivery. Shared pickup adds ₹90 ÷ 10 = ₹9. The total of ₹79 is within the ₹80 cap. A kitchen delay means the two shops need separate trips. The biryani delivery share becomes ₹48 ÷ 4 = ₹12. The ₹82 total exceeds the cap. Shiv pays ₹0, leaving three biryani orders at ₹16 delivery each.

The ₹18 difference is projected transport savings across the batch. Shiv saves ₹3. Neither figure establishes profit. A pilot must measure actual rider compensation, packaging, counter staffing, discounts, cancellations and incremental orders.

The two nearby kitchens can share if preparation times differ by at most ten minutes, both are ready with at least 18 minutes left, the combined load fits, the combined trip costs less and an equal split does not raise either group's share. The café is on a separate route. The model charges once per person per route used, even for multiple items. Extra paise go to earlier participants. Kitchen discounts apply per item when at least four distinct orders use that kitchen.

## Optional Swiggy Food MCP menu input

The web app runs offline. Live order placement, payments, student verification, kitchen operations, routing, rider tracking and QR scanning are simulations. The QR image encodes the displayed demo pickup identifier. There is no multi-device sync or real identity check.

**Try a snapshot first.** Open `tools/sample-menu.json` in a text editor, copy all the JSON and choose **Demo → Import Swiggy MCP menu**. Select a sample route, select rupees, paste the JSON and click **Add dishes to menu**. Expect two available dishes from a fictional kitchen. The import replaces the current demo session. You can clear the search to view the original dishes alongside the imported menu.

**Optional read-only helper.** From the extracted project root, use Node 20+ and an internet connection. Replace LAT and LON with the public campus gate coordinates in decimal degrees. The helper sends the search text or restaurant ID and those coordinates to Swiggy's Food MCP endpoint. Use only a public location. No credentials are stored in the web app.

```sh
node tools/swiggy-menu.mjs search "biryani" LAT LON
node tools/swiggy-menu.mjs menu RESTAURANT_ID LAT LON
```

Use an ID from the first command in the second. On success the second command writes a local `menu-*.json` file containing the first page of menu data. Confirm the price units against a known item. Import the text as above. The importer keeps up to 30 priced dishes and skips items marked out of stock. The selected sample kitchen supplies simulated fulfilment. Menu variants, live totals and add-ons are outside this demonstration.

The helper was tested with mock JSON and event-stream responses. Live guest access was not verified. If access is unavailable, use an authorised MCP client to run `search_restaurants` and `get_restaurant_menu`, then import only the menu's `structuredContent`. Omit addresses, credentials and session data. If using only the fixture, describe it as a sample. Only claim live usage if you actually record a successful call.

Reference links from Swiggy Builders Club include [developer setup](https://mcp.swiggy.com/builders/docs/start/developer/), [restaurant search](https://mcp.swiggy.com/builders/docs/reference/food/search_restaurants/) and [restaurant menus](https://mcp.swiggy.com/builders/docs/reference/food/get_restaurant_menu/).

## Edit and test

- `dist/model.js` contains the menus, mock students, slots, route prices, capacity checks, discounts, price lock and menu parser. Money is in paise except the cap and merchant offer settings, which are whole rupees.
- `dist/app.js` contains the screens, controls, pickup workflow and guided scenes. Update the scenes, reset buttons and script if you change the example numbers.
- `dist/style.css` controls the responsive layouts. Artwork and food images are generated illustrations of sample items. Fonts and QR/icon libraries have licence notices under `dist/fonts` and `dist/lib`.
- Run `node --test` from the project root with Node 20+ to run the tests offline. No dependency installation is needed.
- Optionally run `python tools/standalone.py` with Python 3.9+ to rebuild the one-file HTML from the editable version.

The main-gate counter is a proposal. No restaurant, institute or platform partnership is implied. Use real campus feedback and quotes for the business case.
