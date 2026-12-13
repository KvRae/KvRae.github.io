/**
 * Every text of the BeadsLeads mock. Menu labels, headings, placeholders and messages are the Unity scenes' own
 * (Login, Menu, Game1, Game2) and the PlayFab error texts from PlayFabLogin.cs, capitals and spacing included.
 * The turn hints, the demo notes and the how-to-play page are new copy for the mock.
 */
export const S = {
    appName: "BeadsLeads",
    studio: "KVR Lab",
    // Splash (mock addition: the app showed the logo alone)
    presents: "PRESENTS",
    skipIntro: "Skip the intro",
    logoAlt: "BeadsLeads",

    // Login scene
    welcome: "WELCOME",
    loginRegister: "LOGIN / REGISTER",
    guest: "PLAY AS A GUEST",
    signInScreen: "SIGN IN SCREEN",
    username: "Username...",
    mail: "Mail...",
    password: "Password... (6 Characters min)",
    login: "LOGIN",
    register: "REGISTER",
    resetPassword: "RESET PASSWORD",
    back: "BACK",
    verifyScreen: "VERIFY SCREEN",
    demoLogin: "Demo: nothing is sent. Any username with a 6+ character password signs in.",

    // PlayFab results and errors (PlayFabLogin.cs)
    accountCreated: "Account Created! ",
    resetSent: "Password Reset Mail Sent! ",
    invalidUsername: "Your Username Is Invalid! ",
    invalidEmail: "Your Email Is Invalid! ",
    invalidPassword: "Your Password Is Invalid! ",
    invalidParams: "One Of The Required Field Is Empty Or Invalid",

    // Menu scene
    playGame: "PLAY GAME",
    settings: "SETTINGS",
    account: "ACCOUNT",
    quitGame: "QUIT GAME",
    feedbackIcon: "Feedback",
    howToIcon: "How to play",
    rateIcon: "Rate on itch.io",
    gameModes: "GAME MODES",
    vsCpu: "VS. CPU",
    vsPlayer: "VS. PLAYER",
    // CPU level (mock addition: the app had one CPU)
    cpuLevel: "CPU LEVEL",
    levels: {
        easy: { name: "EASY", text: "Finishes its lines, sometimes forgets to block yours" },
        normal: { name: "NORMAL", text: "Plays well, slips now and then" },
        hard: { name: "HARD", text: "Knows every position. Only a perfect game beats it." },
    },
    gameSettings: "GAME SETTINGS",
    sounds: "SOUNDS:",
    beadColors: "BEAD COLORS:",
    background: "BACKGROUND:",
    beadOptions: ["DEFAULT", "LEMON"],
    bgOptions: ["Default", "Classic"],
    // Move timer (mock addition)
    moveTimer: "MOVE TIMER:",
    timerOptions: ["OFF", "10 S", "20 S"],
    timerNote: "Out of time? A random move is played for you.",
    timeUp: "Time's up! A random move was played",
    user: "USER:",
    guestName: "N/A",
    guestChip: "Guest",
    trophies: "Games won",
    gamesPlayed: "GAMES PLAYED:",
    gamesWon: "GAMES WON:",
    resetStats: "RESET\nSTATS",
    signOut: "Sign\nOut",
    feedbacks: "FEEDBACKS",
    feedbackHere: "FEEDBACK HERE...",
    send: "SEND",
    userFeedback: "USER FEEDBACK",
    feedbackShort: "Feedback Too short or empty",
    feedbackSent: "Feedback Sent",
    feedbackDemo: "(This demo keeps it in your browser.)",

    // How to play (the app opened a video instead)
    howToPlay: "HOW TO PLAY",
    rules: [
        "Each player has 3 beads.",
        "Take turns: drag a bead from your tray onto any free point of the board.",
        "Once your 3 beads are on the board, slide one along a line to the next point, if it is free. Beads can't jump over each other.",
        "Line up your 3 beads in a row, a column or a diagonal to win. A player who can't move loses.",
    ],
    tapHint: "Tip: tap a bead, then tap a point.",
    watchVideo: "WATCH THE VIDEO",
    videoUrl: "https://vimeo.com/552382966",
    rateUrl: "https://kvrae.itch.io/beads-leads",

    // Game scenes
    pause: "Pause",
    pauseMenu: "PAUSE MENU",
    resume: "RESUME",
    restart: "RESTART",
    mainMenu: "MAIN MENU",
    gameOver: "GAME OVER",
    replay: "REPLAY",
    wins: (player: number) => `PLAYER ${player} WINS`,
    // Mock additions to the end of a game
    drawTitle: "IT'S A DRAW",
    drawWhy: "The same position came back three times.",
    blockedWhy: (player: string) => `${player} had no move left.`,
    youBeat: (level: string) => `You beat the CPU on ${level}!`,
    cpuBeat: "The CPU got you this time.",
    series: "Score",

    // Turn hints (mock addition)
    yourTurn: "YOUR TURN",
    cpuTurn: "THINKING",
    waiting: "WAITING",
    vs: "VS",
    playerTurn: (player: number) => `PLAYER ${player}`,
    anyoneStarts: "WHO STARTS?",
    dragHint: "Drag a bead onto the board",
    slideHint: "Slide a bead to a free point next to it",
    stuckHint: "That bead is boxed in: try another one",
    placeFirst: "Place the beads from your tray first",
    player1: "Player 1",
    player2: "Player 2",
    cpu: "CPU",

    // After QUIT GAME
    closed: "Tap to open",
} as const;
