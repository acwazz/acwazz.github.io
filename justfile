# Prints this message
default:
    just -l

# Installs dependencies
install:
    bun install

# Builds the terminal UI into dist/
build-terminal:
    bun run build:terminal

# Builds the classic site into dist/classic/ (run after build-terminal, which clears dist/)
build-classic:
    bun run build:classic

# Builds both UIs into dist/
build: build-terminal build-classic
    cp CNAME dist/CNAME

# Serves the built site locally on http://localhost:8000
rundev: build
    python3 -m http.server 8000 -d dist
