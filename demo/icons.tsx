const icons = {
  compare: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></>,
  review: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16m0-8h9"/></>,
  grid: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16m-9-8h18"/></>,
  reset: <><path d="M3 11a9 9 0 1 1 2.8 7.6"/><path d="M3 5v6h6"/></>,
  story: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z"/><path d="M14 3v6h6M8 13h8M8 17h6"/></>,
  cover: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m5 20 9-9 7 7"/></>,
  notes: <><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m6 9 1.5 1.5L10 8m-4 7 1.5 1.5L10 14m3-5h5m-5 6h5"/></>,
  copy: <><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1"/></>,
  move: <path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  check: <path d="m5 12 5 5L19 7" strokeWidth="2.8"/>,
  plus: <path d="M5 12h14M12 5v14"/>,
  drag: <path d="M9 3v18m6-18v18M6 12H2l3-3m-3 3 3 3m13-3h4l-3-3m3 3-3 3"/>,
}

export type IconName = keyof typeof icons

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
      {icons[name]}
    </svg>
  )
}
