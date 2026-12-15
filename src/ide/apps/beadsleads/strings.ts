/**
 * Every text of the BeadsLeads mock, as in the app's English strings.xml. The rules page is the mock's own: the app
 * teaches them in a playable tutorial.
 */
export const S = {
    studio: "KVR Lab",
    presents: "PRESENTS",
    skipIntro: "Skip the intro",
    logoAlt: "BeadsLeads",

    // Menu
    continueGame: "CONTINUE",
    play: "PLAY",
    settings: "SETTINGS",
    stats: "STATS",
    howToPlay: "HOW TO PLAY",
    back: "BACK",
    gameModes: "GAME MODES",
    vsCpu: "VS. CPU",
    vsPlayer: "VS. PLAYER",
    cpuLevel: "CPU LEVEL",
    levels: {
        easy: { name: "EASY", text: "Finishes its lines, sometimes forgets to block yours" },
        normal: { name: "NORMAL", text: "Never gives a game away, but slips now and then" },
        hard: { name: "HARD", text: "Knows every position. Only a perfect game beats it." },
    },

    // Settings
    tabs: { general: "GENERAL", game: "GAME", look: "LOOK" },
    sound: "SOUND",
    language: "LANGUAGE",
    languageNote: "The app speaks English, French and Arabic. This demo is in English.",
    resetSettings: "RESET SETTINGS",
    resetConfirm: "TAP AGAIN TO RESET",
    moveTimer: "MOVE TIMER",
    timerOptions: ["OFF", "10 S", "20 S", "30 S"],
    starter: "WHO STARTS",
    starterOptions: ["YOU", "CPU", "IN TURNS"],
    hints: "A HINT EVERY",
    hintOptions: ["OFF", "3 TURNS", "5 TURNS"],
    allowUndo: "UNDO",
    beadColors: "BEAD COLORS",
    beadOptions: ["CLASSIC", "LEMON", "BERRY", "ROYAL"],
    board: "BOARD",
    boardOptions: ["HONEY", "WOOD", "ICE"],
    background: "BACKGROUND",
    backgroundOptions: ["SAND", "GARDEN", "OCEAN", "NIGHT"],

    // Stats
    againstCpu: "Your games against the CPU",
    played: "PLAYED",
    won: "WON",
    streak: "STREAK",
    best: "BEST",
    winsByLevel: "WINS BY LEVEL",
    resetStats: "RESET STATS",

    // How to play
    rules: [
        "Each player has 3 beads. Take turns to place them on any free point.",
        "Once your tray is empty, slide a bead along a line to a free point next to it, never over another bead.",
        "Three in a row, a column or a diagonal wins.",
        "Watch the counter on your bead: at zero, a random move is played for you.",
    ],
    tapHint: "You can also tap a bead, then tap a point.",

    // Game
    pause: "Pause",
    undo: "Take back the last move",
    undoWait: (turns: number) => `Next undo in ${turns} of your turns`,
    hint: "Show the best move",
    hintWait: (turns: number) => `Next hint in ${turns} of your turns`,
    pauseMenu: "PAUSED",
    resume: "RESUME",
    restart: "RESTART",
    mainMenu: "MAIN MENU",
    player1: "Player 1",
    player2: "Player 2",
    you: "You",
    cpu: "CPU",
    yourTurn: "YOUR TURN",
    thinking: "THINKING",
    waiting: "WAITING",
    whoStarts: "WHO STARTS?",
    dragHint: "Drag a bead onto the board",
    slideHint: "Slide a bead to a free point next to it",
    stuckHint: "That bead is boxed in: try another one",
    placeFirst: "Place the beads from your tray first",
    timeUp: "Time's up! A random move was played",

    // Result
    youWin: "YOU WIN!",
    youLose: "GAME OVER",
    playerWins: (player: string) => `${player} wins!`,
    draw: "IT'S A DRAW",
    drawWhy: "The same position came up three times.",
    blockedWhy: (player: string) => `${player} had no move left.`,
    beatCpu: (level: string) => `You beat the CPU on ${level}!`,
    cpuBeatYou: "The CPU got you this time.",
    streakNow: (wins: number) => `Wins in a row: ${wins}`,
    score: "Score",
    replay: "PLAY AGAIN",
} as const;
