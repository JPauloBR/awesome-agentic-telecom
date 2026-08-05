Output examples/cell-site-degradation/runtime/demo.gif

Set Shell "bash"
Set FontSize 18
Set Width 1200
Set Height 700
Set Padding 24
Set MarginFill "#11111b"
Set WindowBar Colorful
Set TypingSpeed 18ms
Set PlaybackSpeed 1
Set Theme { "name": "Telecom", "black": "#1e1e2e", "red": "#f38ba8", "green": "#a6e3a1", "yellow": "#f9e2af", "blue": "#89b4fa", "magenta": "#cba6f7", "cyan": "#94e2d5", "white": "#cdd6f4", "brightBlack": "#585b70", "brightRed": "#f38ba8", "brightGreen": "#a6e3a1", "brightYellow": "#f9e2af", "brightBlue": "#89b4fa", "brightMagenta": "#cba6f7", "brightCyan": "#94e2d5", "brightWhite": "#ffffff", "background": "#1e1e2e", "foreground": "#cdd6f4", "selectionBackground": "#45475a", "cursorAccent": "#1e1e2e", "cursor": "#f5e0dc" }

Type "npm --silent run demo -- --output demo-output/success"
Enter
Sleep 2s

Type "npm --silent run demo:rollback"
Enter
Sleep 2s

Type "npm --silent run replay:rollback"
Enter
Sleep 3s
