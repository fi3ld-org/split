# Split

[![@fi3ld-org/split on npm](https://img.shields.io/npm/v/@fi3ld-org/split)](https://www.npmjs.com/package/@fi3ld-org/split)

A controlled React component for **one to four resizable panes**, with a standalone TypeScript state model. Open the same document twice, scroll each copy independently, then close a neighbor without remounting the surviving editor.

[Try resizing the panes in your browser](https://diciminuti.github.io/#split)

[![Split showing an editable manuscript beside a lighthouse illustration and a review checklist, with one divider between columns and another between the two right panes.](https://raw.githubusercontent.com/fi3ld-org/split/main/docs/preview.png)](https://diciminuti.github.io/#split)

<details>
<summary>Watch the dividers resize the illustration and close the notes pane</summary>

![A drag widens the illustration. A second drag reaches the lower edge and closes the notes. Reset restores the three panes.](https://raw.githubusercontent.com/fi3ld-org/split/main/docs/resize.gif)

</details>

## Install

```sh
pnpm add @fi3ld-org/split
```

With npm, run `npm install @fi3ld-org/split`. Use Node.js 22.14 or newer. The React component requires React 18.2 or 19. The layout helpers in `@fi3ld-org/split/state` work without React.

## Use it in your app

Import the stylesheet once and give the parent a height. The component fills its parent.

```tsx
import { useState } from 'react'
import { createSplit, Split } from '@fi3ld-org/split'
import '@fi3ld-org/split/style.css'

export function Workspace() {
  const [text, setText] = useState('A first draft')
  const [layout, setLayout] = useState(() => createSplit({
    slots: { 'left-top': 'Draft', 'right-top': 'Preview' },
    focus: 'left-top',
  }))

  return (
    <div style={{ height: 360 }}>
      <Split state={layout} onChange={setLayout}>
        {({ view }) => view === 'Draft'
          ? <textarea aria-label="Draft" value={text} onChange={e => setText(e.target.value)} />
          : <p>{text}</p>}
      </Split>
    </div>
  )
}
```

The render function receives `{ view, slot, focused }`. A **view** is your nonblank string ID. A **slot** is the position of one mounted instance. Two slots can share a view ID. Keep shared edits in your own model, as the example does with `text`.

## Manage the layout without React

The `/state` entry has no runtime dependencies. The helpers return new state when something changes. You can also pass their results to React's state setter.

```ts
import { closePane, createSplit, movePane, openPane, resizeSplit } from '@fi3ld-org/split/state'

let layout = createSplit({ slots: { 'left-top': 'draft' } })
layout = openPane(layout, 'right-top', 'draft')
layout = openPane(layout, 'right-bottom', 'notes')
layout = resizeSplit(layout, 'vertical', 0.6)
layout = movePane(layout, 'right-bottom', 'left-bottom')
layout = closePane(layout, 'left-top')
// Notes now fill the left column. Their slot is still 'left-bottom'.
```

| Operation | Behavior |
| --- | --- |
| `createSplit({ slots, focus?, ratios? })` | Starts with at least one valid view. Focus defaults to the first occupied slot on the right, then the left. |
| `openPane(state, slot, view)` | Opens or replaces a single slot and focuses it. |
| `focusPane(state, slot)` | Activates an occupied slot, even if another shows the same view. |
| `movePane(state, from, to)` | Moves into an empty slot or swaps with its occupant. Focus follows the source. |
| `closePane(state, slot)`, `closeColumn(state, side)` | Expands the survivors in place. Closing the last view does nothing. |
| `resizeSplit(state, axis, ratio)` | Changes a visible divider. `vertical` sets the left width. `left` and `right` set the top height in each column. |
| `occupiedSlots(state)`, `hasDivider(state, axis)` | Lists visible slots or checks whether a divider exists. |
| `restoreSplit(parsedJSON)` | Restores a saved state, repairs stale focus and clamps ratios. Returns `null` for invalid slots, blank IDs or an empty layout. |

## Interaction and accessibility

- Drag a divider with a mouse, pen or touch. Release to commit the last previewed size once. A quick drag without a move event uses the release position. **Escape**, loss of capture or window blur cancels the drag.
- Tab to a divider. The arrow keys along its axis adjust the ratio by five percentage points. **Home** and **End** select the 10% and 90% limits. Each separator exposes its name, orientation, current value and controlled region.
- To enable edge closing, add `collapseOnDrag` to `<Split>`. Release below 8% or above 92% to close a column or one stacked pane. The pure equivalent is `resizeSplit(state, axis, rawRatio, { collapse: true })`. Supply a close button for keyboard users, as the demo does.
- Pass `label`, `getPaneLabel(pane)` and `getDividerLabel(axis)` to customize the accessible names. Use `className` to set `--split-gap`, `--split-handle` and `--split-active` on the root.

## When to use it

Choose Split when you want up to four positions with a shared document model and independent views. The state helpers also work on the server. For an arbitrary number of adjacent resizable panels, see [react-resizable-panels](https://github.com/bvaughn/react-resizable-panels). For tabs, floating panels and a dockable IDE layout, see [Dockview](https://dockview.dev/docs/core/overview/).

## Run the demo locally

Use Node.js 22.14 or newer and pnpm 10.24.0.

```sh
git clone https://github.com/fi3ld-org/split.git
cd split
pnpm install
pnpm demo
```

Open the local address printed by Vite. Choose **Grid**, edit the manuscript in one pane and scroll the other copy. Use the four-arrow button to move a pane or swap two views. **Reset layout** keeps your edits. Reloading the page clears them.

The [demo source](https://github.com/fi3ld-org/split/blob/main/demo/main.tsx) shows how to share document content across views, restore keyboard focus after closing a pane and start with [stacked panes on small screens](https://raw.githubusercontent.com/fi3ld-org/split/main/docs/mobile.png).

<details>
<summary>Install a local build in another project</summary>

After installing dependencies in the clone, run `pnpm pack`. In a project next to `split/`, install the archive with either package manager.

```sh
pnpm add ../split/fi3ld-org-split-0.1.0.tgz
# or
npm install ../split/fi3ld-org-split-0.1.0.tgz
```

</details>

## Scope and verification

Split uses two columns with independent top and bottom slots. A surviving view keeps its mounted identity through resize, focus and neighboring closes. Moving to a different slot or replacing the view can remount its content. Your app handles persistence, document synchronization and where keyboard focus goes after a removal.

```sh
pnpm check                         # Strict TypeScript checks for source and demo
pnpm build                         # ESM and declarations
pnpm test                          # State transitions and server rendering
pnpm exec playwright install chromium
pnpm test:browser                  # Desktop, touch and automated accessibility checks
pnpm screenshot                    # Refresh the desktop and phone screenshots
pnpm motion                        # Refresh docs/resize.gif
```

The [state tests](https://github.com/fi3ld-org/split/blob/main/test/state.test.mjs) exercise all 15 nonempty slot combinations, duplicate IDs, malformed snapshots and collapse boundaries. The [Chromium tests](https://github.com/fi3ld-org/split/blob/main/test/browser.mjs) cover drag cancellation, keyboard limits, retained DOM identity, independent scrolling, touch and axe checks. Automated checks cover part of accessibility testing.

Adapted from FI3LD’s split view. [MIT license](https://github.com/fi3ld-org/split/blob/main/LICENSE).
