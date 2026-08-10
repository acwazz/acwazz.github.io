# Supported Zola version
zola_version := "v0.22.1"
zola_image := "ghcr.io/getzola/zola"

# Prints this message
default:
    just -l

# Downloads the Zola SSG container image
install:
    docker pull {{ zola_image }}:{{ zola_version }}

# Builds the website into a `public` directory
build:
    docker run -v $PWD:/app --workdir /app {{ zola_image }}:{{ zola_version }} build

# Runs a local dev server
rundev:
    docker run -v $PWD:/app --workdir /app -p 8000:8000 {{ zola_image }}:{{ zola_version }} serve --interface 0.0.0.0 --port 8000 --base-url localhost
