/**
 * Every text of the MINE demo mock. The system dialogs and the demo's own labels ("Find Location", "No time",
 * "Your route", "Destinations", "Estimated Time", "Steps count", "Next Location") follow its screenshots; the
 * venue and everything else is new copy for the mock.
 */
export const S = {
    appName: "MachInNav Engine Demo",
    splashTitle: "Indoor Navigation Engine",
    splashBy: "machinestalk",
    splashFooter: "Rendered with Filament · Routed with A*",

    back: "Back",
    next: "Next",
    skip: "Skip",
    getStarted: "Get started",
    onboarding: [
        {
            title: "Find your way indoors",
            text: "GPS stops at the door. This demo of the Machinestalk Indoor Navigation Engine shows a building's map, inside, floor by floor.",
        },
        {
            title: "Every floor, in 3D",
            text: "Pinch or use + and − to zoom, twist or Shift-drag to turn and tilt, and switch to 2D anytime. The floor picker moves between levels.",
        },
        {
            title: "The shortest way, across floors",
            text: "Search a place and tap Directions: the engine finds the shortest path with A*, through the elevator if it has to, with the time and steps.",
        },
        {
            title: "Turn-by-turn, as you walk",
            text: "Start a route and the map follows you, turning with you in 3D, and tells you the next turn. Location and Bluetooth help place you inside.",
        },
    ],
    demoNote: "A demo app: the venue and your position are made up.",
    themeLight: "Light theme",
    themeDark: "Dark theme",
    appearance: "Appearance",
    light: "Light",
    dark: "Dark",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    compass: (facing: string) => `Turn the map (facing ${facing})`,
    headings: ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"],
    floorPicker: "Floors",
    levelNames: ["Ground", "Shops", "Work & roof"],
    floorToast: (n: number) => `Level ${n}`,
    mapHint: "Drag to move · pinch or scroll to zoom · Shift-drag to turn",
    close: "Close",
    clear: "Clear",
    addStop: "Add a stop",
    removeStop: "Remove this stop",
    reorder: "Drag to reorder",
    levelChip: (n: number) => `L${n}`,

    // Search
    findLocation: "Find Location",
    noResults: "No location matches your search",
    level: (n: number) => `Level ${n}`,
    levelShort: "LEVEL",

    // Map controls
    mode3d: "3D",
    mode2d: "2D",
    locate: "My location",
    navBuilding: "Building",
    navMap: "Map",
    navSaved: "Saved",

    // POI sheet
    noTime: "No time",
    description: "Description",
    directions: "Directions",
    call: "Call",
    website: "Website",
    share: "Share",
    save: "Save",
    saved: "Saved",
    open: "Open",
    closed: "Closed",
    callToast: (name: string) => `Calling ${name} is turned off in the preview`,
    websiteToast: "Links are turned off in the preview",
    shareToast: "Location link copied",
    savedToast: (name: string) => `${name} saved`,
    removedToast: (name: string) => `${name} removed from saved`,

    // Building sheet
    selectFloor: "Select a floor to view POIs in this building",
    poisOn: (n: number) => `${n} places on this floor`,

    // Venue (map scene) sheet
    venueTitle: "About this map",
    venueAddress: "A made-up venue · 3 floors, drawn from a JSON map configuration",
    statFloors: "Floors",
    statPois: "Places",
    statArea: "Area",
    area: (m2: number) => `${m2.toLocaleString("en-US")} m²`,
    engineTitle: "What the engine does here",
    engineLines: [
        "Draws each floor in 3D or 2D, switched with the button on the map",
        "Finds the shortest path with A*, across floors through the elevator",
        "Follows your position while you walk and updates the next turn",
    ],
    previewNote: "This is a web preview: the map, places and your position are samples.",

    // Saved sheet
    savedTitle: "Saved locations",
    savedEmpty: "Places you save show up here",
    savedHint: "Tap the bookmark on a place to save it",

    // Permissions (system dialogs, as in the demo)
    allowLocation: (app: string) => `Allow ${app} to access this device's location?`,
    precise: "Precise",
    approximate: "Approximate",
    whileUsing: "While using the app",
    onlyThisTime: "Only this time",
    dontAllow: "Don't allow",
    btTitle: "Bluetooth Required",
    btText: "Bluetooth is not enabled. Please enable Bluetooth to proceed.",
    cancel: "Cancel",
    enableBt: "Enable Bluetooth",
    noLocation: "Location is off: allow it to see where you are",
    locating: "Finding your position…",
    located: "You are in the Atrium, Level 0",

    // Route planner
    yourRoute: "Your route",
    departure: "Departure",
    destination: "Destination",
    yourLocation: "Your location",
    chooseDestination: "Choose a destination",
    chooseDeparture: "Choose a departure",
    recents: "Recent",
    allPlaces: "All places",
    swap: "Swap",
    showRoute: "Show route",
    sameEnds: "Departure and destination are the same place",

    // Destinations sheet
    destinationsTitle: "Destinations",
    estimatedTime: "Estimated Time",
    stepsCount: "Steps count",
    minutes: (n: number) => (n === 1 ? "1 minute" : `${n} minutes`),
    steps: (n: number) => `${n} Steps`,
    start: "Start",
    nextLocation: "Next Location",
    viaElevator: (from: number, to: number) => `Level ${from} → Level ${to} by elevator`,

    // Live navigation
    turnLeft: "Turn left",
    turnRight: "Turn right",
    goStraight: "Go straight",
    takeElevator: (n: number) => `Take the elevator to Level ${n}`,
    arriveAt: (name: string) => `Arrive at ${name}`,
    inMeters: (m: number) => `in ${m} m`,
    remaining: (m: number, min: number) => `${m} m · ${min} min left`,
    end: "End",
    arrived: "You have arrived",
    arrivedAt: (name: string) => `${name} is right here.`,
    done: "Done",
} as const;
