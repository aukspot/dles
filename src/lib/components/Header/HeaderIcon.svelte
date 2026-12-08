<script>
  export let name
  export let size = 20
  export let strokeWidth = 2

  const paths = {
    gear: [
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
      "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
    ],
    menu: ["M4 7h16M4 12h16M4 17h16"],
    list: ["M9 6h11M9 12h11M9 18h11", "M4.5 6h.01M4.5 12h.01M4.5 18h.01"],
    close: ["M6 6l12 12M18 6 6 18"],
    person: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4.5 20c.8-3.4 3.8-5.5 7.5-5.5s6.7 2.1 7.5 5.5"],
    search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "m20 20-3.5-3.5"],
    home: [
      "M4 10.2a2 2 0 0 1 .7-1.5l6-5.1a2 2 0 0 1 2.6 0l6 5.1a2 2 0 0 1 .7 1.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z",
      "M9.5 21v-4.5a2.5 2.5 0 0 1 5 0V21",
    ],
    info: [
      "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z",
      "M12 11v5",
      "M12 7.5h.01",
    ],
    heart: [
      "M2 9.137C2 14 6.02 16.591 8.962 18.911 10 19.729 11 20.5 12 20.5s2-.77 3.038-1.59C17.981 16.592 22 14 22 9.138c0-4.863-5.5-8.312-10-3.636C7.5.825 2 4.274 2 9.137Z",
    ],
    grid: [
      "M5 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
      "M16 3h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
      "M5 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z",
      "M16 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z",
    ],
    apps: [
      "M4 4h2.5v2.5H4zM10.75 4h2.5v2.5h-2.5zM17.5 4H20v2.5h-2.5z",
      "M4 10.75h2.5v2.5H4zM10.75 10.75h2.5v2.5h-2.5zM17.5 10.75H20v2.5h-2.5z",
      "M4 17.5h2.5V20H4zM10.75 17.5h2.5V20h-2.5zM17.5 17.5H20V20h-2.5z",
    ],
    archive: [
      "M4 4h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z",
      "M5 9v11h14V9",
      "M10 13h4",
    ],
    pencil: ["M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z", "M13.5 6.5l4 4"],
    dice: [
      "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z",
    ],
    clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7.5V12l3 2"],
    chevronDown: ["m6 9 6 6 6-6"],
    chevronRight: ["m9 6 6 6-6 6"],
    chevronLeft: ["m15 6-6 6 6 6"],
    calendar: [
      "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
      "M4 10h16M8 3v4M16 3v4",
    ],
    arrowRight: ["M5 12h14", "m13 6 6 6-6 6"],
    arrowUp: ["M12 19V5", "m6 11 6-6 6 6"],
    chevronsDown: ["m7 6 5 5 5-5", "m7 13 5 5 5-5"],
    play: ["M7 4.5v15l12-7.5z"],
    external: [
      "M14 4h6v6",
      "M20 4 10 14",
      "M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
    ],
  }

  // Pips are filled dots, so they're drawn separately from the stroked paths
  const dots = {
    dice: [
      [8.5, 8.5],
      [12, 12],
      [15.5, 15.5],
    ],
  }
</script>

<svg
  class="header-icon"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#each paths[name] ?? [] as d}<path {d} />{/each}
  {#each dots[name] ?? [] as [cx, cy]}<circle
      {cx}
      {cy}
      r="1.3"
      fill="currentColor"
      stroke="none"
    />{/each}
</svg>

<style>
  .header-icon {
    flex-shrink: 0;
  }
</style>
