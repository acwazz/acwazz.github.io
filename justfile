# Supported Zola version
zola_version := "v0.22.1"
zola_image := "ghcr.io/getzola/zola"

# Prints this message
default:
    just -l

# Pulls the Zola image and installs terminal dependencies
install:
    docker pull {{ zola_image }}:{{ zola_version }}
    cd terminal && bun install

# Mirrors the shared content into the Zola project
sync-content:
    mkdir -p classic/content
    rsync -a --delete content/ classic/content/

# Builds the terminal UI into dist/
build-terminal:
    cd terminal && bun run build

# Builds the classic Zola site into dist/classic/
build-classic: sync-content
    docker run --rm -v $PWD:/app --workdir /app/classic {{ zola_image }}:{{ zola_version }} build --base-url /classic
    rm -rf dist/classic
    mkdir -p dist
    cp -R classic/public dist/classic

# Builds both UIs into dist/
build: build-terminal build-classic
    cp CNAME dist/CNAME

# Serves the built site locally on http://localhost:8000
rundev: build
    python3 -m http.server 8000 -d dist
