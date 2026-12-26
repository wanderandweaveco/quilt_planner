# Quilt Planner --- Product Specification

**Status:** Initial product specification\
**Version:** 1.0\
**Date:** 2026-12-26\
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
Support unequal section dimensions where practical.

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

### 6.2 Quick fill

Provide a quick-fill command that fills the entire quilt layout with one
selected solid color. Users can change the fill color or clear the fill.

Quick fill is a solid-color fill, not a command to populate every
position with a block. Filling all positions with a selected block may
be considered later.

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

## 9. Editing history and convenience tools

Include in the initial release: - Undo. - Redo. - Copy. - Paste. -
Duplicate. - Clear individual block positions. - Reset a customized
block to its original library design.

Provide common keyboard shortcuts where appropriate, including: -
Ctrl/Cmd+Z: Undo. - Ctrl/Cmd+Shift+Z (and, where conventional,
Ctrl/Cmd+Y): Redo. - Ctrl/Cmd+C: Copy. - Ctrl/Cmd+V: Paste.

Shortcuts must not interfere with normal text entry in inputs.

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
    subdivisions.
-   Implement editable block geometry.
-   Implement the starter block library.
-   Implement color selection, colors in design, and recently used
    colors.
-   Implement block save/reuse and independent block editing.

### Phase 2 --- Quilt assembly

-   Implement quilt row and column settings.
-   Implement individual block placement, rotation, mirroring, copy,
    paste, duplicate, and clear.
-   Implement quick solid-color fill.
-   Implement optional sashing, cornerstones, and borders.
-   Implement the integrated block editor workflow.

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
11. Fill the quilt with a solid color using quick fill.
12. Enable and configure sashing, cornerstones, and borders.
13. Enter a finished block size and configure seam allowance.
14. See correct finished and unfinished block and quilt-top dimensions.
15. Use the 1/4-inch default seam allowance and change it.
16. Enter and read dimensions as fractions or decimals.
17. Undo and redo supported edits.
18. Have work autosaved locally.
19. Download and reopen a project file.
20. Export a PNG of the quilt design.

## 15. Open implementation details

These are intentionally left for implementation planning rather than
treated as settled product requirements: - Exact grid limits and
supported subdivision operations. - Exact behavior when changing a grid
after pieces have been created. - Whether rectangular finished blocks
are included in the first release. - Exact starter-block geometry and
final library selection. - Detailed rules for sashing/cornerstone
placement and border measurement. - Undo-history persistence across
browser sessions. - Project-file extension and schema details. - Browser
compatibility targets.

Resolve these details while implementing, preserving the product
decisions above. If a choice materially changes the user experience or
measurement results, document it before proceeding.

------------------------------------------------------------------------

**End of specification.**
