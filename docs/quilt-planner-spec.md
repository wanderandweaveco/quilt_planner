# Quilt Planner --- Product Specification

**Status:** Updated product specification\
**Version:** 1.2\
**Date:** 2026-12-26\
**Change note:** Clarifies grid-cell geometry reflow and alignment when construction-grid dimensions change.\
**Project type:** Standalone, browser-based quilt design application

## 1. Product vision

Quilt Planner is a free, standalone application for designing individual
quilt blocks and assembling them into complete quilt layouts. It should
run locally in a modern web browser without requiring an account,
subscription, server, or ongoing internet connection.

The application should help quilters: - Choose and customize classic
quilt blocks. - Create original geometric blocks. - Arrange blocks into
a quilt. - Customize colors and block orientation. - Configure block
dimensions and seam allowances. - Calculate finished and unfinished
quilt-top dimensions. - Save projects locally and export designs as
images.

The initial release prioritizes accurate, editable two-dimensional
designs and dependable measurement calculations over photorealistic
fabric rendering or automated cutting plans.

## 2. Product principles

1.  **Free and local-first:** No account, subscription, cloud service,
    or server is required.
2.  **Quilter-oriented measurements:** Users enter finished block
    dimensions; the application calculates unfinished dimensions using
    the configured seam allowance.
3.  **Editable geometry:** A block is made of individually selectable
    geometric pieces, not merely a flat image.
4.  **Simple visual design:** Use a clean, flat, overhead 2D view with
    solid colors.
5.  **Expandable architecture:** Keep block geometry and project data
    structured so future features can be added without replacing the
    core model.
6.  **Safe project ownership:** Support browser autosave and portable
    project files.

## 3. Application structure and navigation

The primary workspace is the Quilt Designer. Users can open a block
editor from a block position without losing their place in the quilt.

The Block Designer must also be available independently, so users can
create and save reusable blocks without first creating a quilt.

Primary areas: - **Quilt workspace:** The quilt layout and its
settings. - **Block editor:** Geometry, subdivisions, colors, and block
dimensions. - **Block library:** Built-in classic blocks and
user-created blocks. - **Measurements panel:** Quilt dimensions, block
counts, and construction settings. - **Project actions:** New, open,
save/download, and PNG export.

## 4. Block Designer

### 4.1 Construction model

Use an adjustable snapping grid. Users can choose the number of grid
rows and columns independently for each block (for example, 3×5, 6×6, or
8×12).

The grid is a construction aid, not a permanent restriction on the
geometry. The initial release should support grid-aligned geometric
construction, including: - Squares. - Rectangles. - Diagonal divisions
that create triangles. - Half-square-triangle and
quarter-square-triangle arrangements. - Diamonds and other grid-aligned
geometric pieces.

Users should be able to subdivide individual grid cells or regions.
Support unequal section dimensions where practical. The block's width and
height are independent dimensions: blocks are not required to be square.
The grid row and column counts are independent, and the design surface
must preserve the block's actual aspect ratio.

#### 4.1.1 Changing the construction grid

Changing the row or column count must preserve the top-left origin and
apply grid-size changes from the bottom and right edges. Store geometry
in grid-cell coordinates and reflow it against the new grid dimensions so
existing pieces and later edits use the same grid spacing:

- Increasing the row count adds grid space at the bottom.
- Decreasing the row count removes grid space from the bottom.
- Increasing the column count adds grid space at the right.
- Decreasing the column count removes grid space from the right.
- Existing geometry retains its grid-cell coordinates and is resized to
  align with the updated grid lines; do not recenter it.
- Geometry extending beyond a reduced boundary is clipped to the new
  boundary; pieces with no remaining area are deleted.
- The change must be previewed or otherwise clearly communicated before
  destructive clipping/deletion is committed, with undo available.

The implementation must use one consistent coordinate system for the
piece geometry, grid lines, hit testing, and rendering. Resizing the grid
must not leave pieces visually misaligned with grid lines.

### 4.2 Editing pieces

Each geometric piece should be individually selectable and recolorable.
Preserve the identity and geometry of pieces in the project data rather
than flattening a block into a single image.

Support: - Adding and editing supported geometric subdivisions. -
Assigning a color to an individual piece. - Rotating and mirroring a
block. - Resizing a block while retaining its design proportions where
appropriate. - Undo and redo. - Copy and paste. - Duplicate. - Clear an
individual block. - Reset a customized library block to its original
design.

The initial release does not require freeform drawing, curves, or
appliqué. Keep the data model extensible enough to support custom shapes
and appliqué in a future version.

#### 4.2.1 Drawing-tool feedback

For tools that create a shape by defining two points (including the
rectangle tool), use a two-click interaction:

1. The first click establishes the starting corner/point.
2. While the pointer moves, show a live outline/preview snapped to the
   construction grid and following the pointer.
3. The second click commits the shape and removes the temporary preview.
4. Escape or tool change cancels the in-progress shape without adding it.

The preview must be visually distinct from committed pieces, remain
visible while drawing, and not obstruct pointer interaction.

#### 4.2.2 Selecting, copying, pasting, and moving pieces

A copied piece must preserve its shape, size, orientation, and color.
Pasting creates a separate selectable piece, offset enough to make the
duplicate visible. The pasted piece must be draggable to a new position
using pointer interaction, with movement snapped to the grid. It must
remain independently selectable, editable, and undoable. Keyboard
shortcuts must work on the selected piece and must not be intercepted
while the user is typing in a text or numeric input.

### 4.3 Classic block library

Include approximately 15--20 editable starter blocks. Each library block
should be represented by reusable geometric data, not a hardcoded,
uneditable picture.

Suggested starter collection:

  Category      Blocks
  ------------- ---------------------------------------------------------
  Simple        Four Patch, Nine Patch, Rail Fence, Checkerboard
  Stars         Ohio Star, Sawtooth Star, Friendship Star, Lemoyne Star
  Triangles     Flying Geese, Pinwheel, Hourglass, Half-Square Triangle
  Traditional   Churn Dash, Bear's Paw, Basket, Card Trick
  Strip-based   Log Cabin, Courthouse Steps, Pineapple, String Quilt

The exact final selection may be adjusted during implementation to
ensure every included block is correctly constructed and editable.

Before release, audit every built-in block against a reliable,
recognizable reference construction. Validate its name, piece layout,
proportions, symmetry/orientation, and intended aspect ratio. Do not
assume every traditional block is square; record width-to-height
proportions where the traditional design calls for a rectangle. Correct
incorrect patterns rather than preserving them for consistency with an
earlier prototype. If a block name has multiple established variants or
the intended construction cannot be determined confidently, pause and
ask the user to choose/clarify the intended version before finalizing it.
The library must be tested as editable geometry, not just judged by its
thumbnail.

Users must be able to customize a library block without changing the
original library definition. They should also be able to save their own
blocks for reuse.

## 5. Color selection

Provide a straightforward color picker rather than a dedicated
palette-management system.

The color selector must include: 1. **Color picker:** Select any custom
color. 2. **Colors in this design:** Automatically show distinct colors
currently used in the active block or quilt. 3. **Recently used:**
Retain recently selected colors for quick reuse, including colors no
longer present in the current design.

Color swatches should be clickable. Make the HEX value available for a
color when useful.

The color selector should be consistent in the block and quilt
workspaces. Quilt colors remain fully customizable and are not
restricted by the application's interface theme.

## 6. Quilt Designer

### 6.1 Quilt layout

Users define: - Number of block rows. - Number of block columns. -
Finished block width and height (initially use a uniform square block
size unless rectangular finished blocks are explicitly supported by the
implementation).

All block positions in a quilt use the same finished dimensions in the
initial release. Variable-sized blocks and more flexible layouts are
future enhancements.

Users place blocks individually: - Choose a block from the library or
personal block collection. - Place it in a selected quilt position. -
Rotate or mirror each placed block independently. - Customize a placed
block without unintentionally changing other instances. - Replace or
remove blocks. - Leave positions empty while designing. - Copy and paste
or duplicate blocks between positions.

The project model should distinguish a reusable block definition from a
placed instance. A placed instance can have its own orientation and
customized colors/geometry.

When a placed block is selected, show its distinct colors as swatches in
the Quilt Designer toolbar. Choosing a swatch opens a color picker; the
selected color replaces that color throughout the selected placed
instance only. This must not change the source block library definition
or any other placed instance, and the recoloring action must be undoable.

### 6.2 Solid-color blocks and apply to all

Provide a solid-block color picker and hex input alongside the quilt
block library. The selected color is immediately active: clicking a quilt
position places a solid-color block there, replacing any existing block.
Keep the selected color active for successive placements; do not require
a separate "use this color" action.

Provide an **Apply to all positions** action that replaces every quilt
position, including occupied positions, with a solid-color block using
the selected color. Each position remains an independent placed instance.
This action is undoable. There is no separate background quick-fill
operation.

### 6.3 Optional construction features

The following features are opt-in and disabled by default. Each should
have configurable dimensions and color.

**Sashing** - Enable or disable sashing. - Set finished sashing strip
width. - Choose its color. - Apply strips between block positions.

**Cornerstones** - Enable or disable cornerstones. - Set their finished
dimensions. - Choose their color. - Place them at appropriate sashing
intersections.

**Borders** - Enable or disable borders. - Set finished border width. -
Choose their color. - Plan for multiple border bands in a future
iteration; the initial release may support a single border band if that
keeps implementation manageable.

When enabled, these features must be reflected in the quilt preview and
measurement calculations. Cornerstones should be associated with the
sashing layout rather than treated as unrelated decorative squares.

Binding is not part of the initial release.

## 7. Measurements and seam allowances

### 7.1 Units and input

The initial release is inches-only.

Accept both fractional and decimal inch input, including examples such
as: - `12.5` - `12 1/2` - `12½`

Display measurements in a readable fractional-inch format where
practical, and make decimal values available. Use precise internal
numeric values for calculations; do not repeatedly calculate from
rounded display strings.

### 7.2 Finished dimensions are the primary input

Users enter the desired finished block dimensions. The default seam
allowance is **1/4 inch**, and users can change it.

For a square block: - Finished size: 12 × 12 inches. - Seam allowance:
1/4 inch on each edge. - Unfinished size: 12 1/2 × 12 1/2 inches.

General rule:

`unfinished block dimension = finished block dimension + (2 × seam allowance)`

The application must clearly distinguish: - Finished block size. -
Unfinished block size. - Finished quilt-top size. - Unfinished quilt-top
size, including the outer perimeter seam allowance.

Finished block width, height, and seam allowance may also be adjusted
from the Quilt Designer settings panel; the measurements in both
workspaces stay synchronized.

### 7.3 Quilt size reporting

Display: - Overall finished quilt-top width and height. - Overall
unfinished quilt-top width and height. - Number of block positions. -
Number of populated block positions. - Finished dimensions of an
individual block. - The contribution of optional sashing, cornerstones,
and borders to the overall dimensions.

Recalculate measurements whenever the layout, block size, seam
allowance, sashing, cornerstones, or borders change.

Avoid double-counting seam allowances. Internal block and joining seam
allowances are already accounted for by finished dimensions and
construction layout. The unfinished quilt-top dimension should account
for the outer perimeter seam allowance.

For a simple layout without sashing, borders, or cornerstones: -
Finished width = number of columns × finished block width. - Finished
height = number of rows × finished block height.

For layouts with optional construction features, calculate the finished
dimensions from the actual layout geometry. Add the outer seam allowance
only when reporting the unfinished top dimensions.

The UI should explain what each reported dimension means. Do not label
an unfinished top dimension as the finished quilt size.

### 7.4 Future cutting calculations

Automated cutting lists are not part of the initial release. However,
retain each block's piece-level geometry and construction information so
a later release can calculate piece cutting dimensions.

## 8. Saving, project files, and export

### 8.0 Saving named custom blocks

Each saved custom block must have a stable unique internal identifier
that is separate from its display name. Reopening a saved block and
saving edits must update the existing block record and preserve the
latest geometry, colors, dimensions, and metadata; it must not silently
create or restore a stale copy.

When the user saves a block using a name that already exists in their
collection, show a clear confirmation dialog with two explicit choices:

- **Overwrite existing block:** replace the saved block with the current
  design while retaining its identity.
- **Save as a new block:** keep the existing block and save a separate
  copy, prompting for a distinct name if needed.

Also provide Cancel. Never silently overwrite or silently create a
second same-named block. The dialog must identify the existing block by
name. Saving must complete only after the user's choice, and the
collection should refresh to show the saved version.

### 8.1 Automatic browser saving

Automatically save work in browser-local storage as the user works. The
application must: - Restore the most recent project when reopened, where
possible. - Provide clear feedback that the project is saved. - Warn
users if local storage is unavailable or cannot accept further data. -
Avoid implying that browser storage is a permanent backup.

### 8.2 Portable project files

Support downloading a project file and opening/importing a previously
downloaded project file.

Use a documented, versioned JSON-based project format. Include: -
Project metadata and format version. - Quilt settings and dimensions. -
Block definitions used by the project. - Placed block instances,
including orientation and overrides. - Colors. - Optional sashing,
cornerstone, and border settings.

Validate imported project data before loading it. Handle unsupported
format versions gracefully.

### 8.3 PNG export

Allow the user to export the current flat quilt design as a PNG image.

Printing is not required in the initial release. Cloud storage and
accounts are not required.

### 8.4 Portable block files

Allow users to export the current block and import a previously exported
block definition as JSON. Block files use the `quilt-planner-block`
format with a numeric `version` field; version 1 contains a `block`
object with its dimensions, piece geometry, colors, and block settings.
Reject malformed files and unsupported versions without replacing the
current design.

## 9. Editing history and convenience tools

Include in the initial release: - Undo. - Redo. - Copy. - Paste. -
Duplicate. - Clear individual block positions. - Reset a customized
block to its original library design.

The Quilt Designer's **Clear all** action clears all placed blocks and
disables sashing, cornerstones, and borders.

Provide common keyboard shortcuts where appropriate, including: -
Ctrl/Cmd+Z: Undo. - Ctrl/Cmd+Shift+Z (and, where conventional,
Ctrl/Cmd+Y): Redo. - Ctrl/Cmd+C: Copy. - Ctrl/Cmd+V: Paste.

Shortcuts must not interfere with normal text entry in inputs.

### 9.1 Block editor workspace layout

Keep the block design canvas/editor visible and stationary within the
available application workspace while the surrounding tool/settings
panels scroll independently. The left and right sidebars must each be
independently scrollable as needed; scrolling controls must not move the
canvas out of view. On shorter browser windows, the editor should remain
usable without requiring the user to repeatedly scroll the entire page
between controls and the design. Avoid overlapping or hiding essential
canvas controls at supported desktop sizes.

## 10. Visual design and interface theme

Use a clean, flat, overhead two-dimensional design view: - Solid
colors. - Clear boundaries between geometric pieces. - Accurate
proportions. - No fabric textures, simulated stitching, shadows, or
photorealistic effects.

The interface should use the supplied Tally form as a color and mood
reference: https://tally.so/r/GxDRKp

Target a warm, vintage, textile-inspired light interface. Approximate
direction: - Warm cream backgrounds. - Muted olive and navy for
structural elements. - Terracotta and burgundy accents. - Clear,
readable typography. - A neutral canvas that keeps the quilt design
visually prominent.

These are approximate design directions, not mandated exact brand color
values. The application does not need a dark mode.

## 11. Technical architecture

Recommended implementation: - HTML, CSS, and JavaScript. - SVG for the
quilt and block drawing surface, selectable geometric pieces, and crisp
scaling. - JSON for block definitions and project files. - Browser local
storage for autosave. - Client-side PNG export.

The initial deliverable should be a self-contained HTML file that can be
saved locally and opened in a modern browser. Avoid runtime dependencies
on external services. If any libraries are bundled, the application
should remain usable offline.

Keep the core model separated into: - Block definitions and piece
geometry. - Placed block instances and instance-specific overrides. -
Quilt layout and construction settings. - Measurement/calculation
logic. - Rendering and interaction. - Persistence and import/export.

This separation is important for future enhancements.

## 12. Explicitly deferred features

Do not let these features delay the initial release: - Freeform shapes,
curves, and appliqué. - Variable-sized blocks in one quilt. - Cutting
lists and piece-level cutting dimensions. - Fabric quantity estimates
and waste allowances. - Cutting diagrams. - Binding calculations. -
Metric units. - Realistic fabric rendering. - Printing. - Cloud accounts
or synchronization. - Automatic fill of every position with a selected
block.

The underlying data model should remain extensible where practical.

## 13. Suggested implementation phases

### Phase 1 --- Core design foundation

-   Create the standalone application shell and light interface theme.
-   Implement the SVG-based design workspace.
-   Implement adjustable snapping grids and supported geometric
    subdivisions, including bottom/right anchored grid resizing.
-   Implement editable block geometry.
-   Implement the starter block library.
-   Implement color selection, colors in design, and recently used
    colors.
-   Implement block save/reuse, overwrite-versus-save-as-new confirmation, and independent block editing.
-   Implement independently scrollable side panels with a fixed, visible design canvas.
-   Implement live shape previews and draggable copy/paste pieces.
-   Audit and correct all built-in block constructions, including non-square blocks.

### Phase 2 --- Quilt assembly

-   Implement quilt row and column settings.
-   Implement individual block placement, rotation, mirroring, copy,
    paste, duplicate, and clear.
-   Implement solid-color block placement and apply-to-all replacement.
-   Implement optional sashing, cornerstones, and borders.

### Phase 3 --- Measurements and project handling

-   Implement fractional and decimal inch input/display.
-   Implement configurable seam allowance with a 1/4-inch default.
-   Implement finished and unfinished block/quilt measurements.
-   Test calculations for plain layouts and all optional construction
    features.
-   Implement autosave, project import/export, and versioned JSON.
-   Implement PNG export.
-   Implement undo/redo across meaningful editing operations.

### Phase 4 --- Validation and polish

-   Test block geometry and transformations.
-   Test measurement calculations against hand-worked examples.
-   Test project round-tripping (save, close, reopen, and compare).
-   Test browser storage failure and import validation.
-   Test offline operation.
-   Improve usability and accessibility.

## 14. Initial acceptance criteria

The initial release is ready for practical use when a user can:

1.  Open the HTML application locally without creating an account.
2.  Create a block using an adjustable grid.
3.  Subdivide grid regions into supported geometric pieces.
4.  Select and recolor individual pieces.
5.  Rotate and mirror blocks.
6.  Choose and customize a classic library block.
7.  Save a custom block for reuse.
8.  Create a quilt with a chosen number of rows and columns.
9.  Place different blocks in individual positions.
10. Rotate, mirror, copy, duplicate, replace, and clear placed blocks
    independently.
11. Place solid-color blocks in selected positions and apply the selected
    color to every position, replacing existing blocks.
12. Enable and configure sashing, cornerstones, and borders.
13. Enter a finished block size and configure seam allowance.
14. See correct finished and unfinished block and quilt-top dimensions.
15. Use the 1/4-inch default seam allowance and change it.
16. Enter and read dimensions as fractions or decimals.
17. Undo and redo supported edits.
18. Have work autosaved locally.
19. Download and reopen a project file.
20. Export a PNG of the quilt design.
21. Keep the block canvas visible while either side panel scrolls independently.
22. See a live grid-snapped outline while drawing a rectangle and commit/cancel it as specified.
23. Copy and paste a piece, then drag the pasted copy to a new grid-aligned position.
24. Change grid dimensions while preserving top-left anchored geometry and keeping all remaining pieces aligned to the grid; confirm clipping/deletion at reduced edges and undo it.
25. Reopen a saved custom block, edit it, save it, and reopen it with all latest edits intact.
26. Receive an explicit overwrite/save-as-new/cancel choice when saving under an existing name.
27. Use built-in blocks whose geometry and proportions have been reviewed and validated, including rectangular designs where appropriate.

## 15. Open implementation details

The following remain implementation decisions: - Exact grid limits and
supported subdivision operations. - Exact starter-block references and
any variant choices that require user clarification. - Detailed rules
for sashing/cornerstone placement and border measurement. -
Undo-history persistence across browser sessions. - Project-file
extension and schema details. - Browser compatibility targets.

The following decisions are now settled and must not be treated as open
questions: - Blocks may be rectangular; width and height are independent.
- Grid resizing is anchored at the top-left, adding/removing space at
the bottom and right and clipping/deleting geometry outside reduced
bounds. - The canvas remains visible while side panels scroll
independently. - Rectangle drawing uses a live two-click preview. -
Pasted pieces can be dragged. - Saving an existing block name prompts
the user to overwrite, save as new, or cancel.

If a built-in block's traditional construction or variant is ambiguous,
ask the user rather than guessing. Document any other decision that
materially changes the user experience or measurement results before
proceeding.

------------------------------------------------------------------------

## 16. Revision history

- **Version 1.2 (2026-12-26):** Clarified that existing block geometry
  reflows in grid-cell coordinates when row or column counts change, so
  resized pieces and subsequent edits remain aligned with the new grid.
- **Version 1.1 (2026-12-26):** Added fixed-canvas/independent-sidebar
  scrolling; reliable custom-block update behavior and duplicate-name
  confirmation; live rectangle preview; draggable pasted pieces; a
  built-in block accuracy audit with user clarification for ambiguous
  variants; explicit support for non-square block proportions; and
  top-left anchored grid resizing with bottom/right clipping and undo.

------------------------------------------------------------------------

**End of specification.**
