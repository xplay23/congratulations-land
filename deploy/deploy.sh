#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ $# -ne 1 || ! $1 =~ ^(main|[0-9a-f]{7,40})$ ]]; then
  echo "Usage: bash deploy.sh <main|commit>" >&2
  exit 2
fi

root=${VIDEOVITANNYA_ROOT:-/opt/videovitannya}
repository=https://github.com/xplay23/congratulations-land.git
public_url=${VIDEOVITANNYA_PUBLIC_URL:-https://videovitannya.com.ua}
cd "$root/platform-config"
exec 9>.deploy.lock
flock -n 9 || { echo "A deployment is already running." >&2; exit 1; }

compose() {
  local release_env=$1
  shift
  docker compose --env-file .env.production --env-file "$release_env" -f compose.yaml "$@"
}

previous_image=$(sed -n 's/^APP_IMAGE=//p' release.env)
previous_id=$(docker image inspect "$previous_image" --format '{{.Id}}')
container=$(compose release.env ps -q web)
[[ -n $container && $(docker inspect "$container" --format '{{.Image}}') == "$previous_id" ]]

repo="$root/deploy-git"
if [[ ! -d $repo ]]; then
  git init --bare "$repo"
fi
git -C "$repo" fetch --no-tags "$repository" refs/heads/main:refs/heads/main
sha=$(git -C "$repo" rev-parse --verify "$1^{commit}")
git -C "$repo" merge-base --is-ancestor "$sha" refs/heads/main
image="videovitannya-platform:$sha"

release_dir="$root/releases/$sha"
mkdir -p "$release_dir"
if ! docker image inspect "$image" >/dev/null 2>&1; then
  git -C "$repo" archive "$sha" | docker build --progress=plain \
    --label "org.opencontainers.image.revision=$sha" -t "$image" - 2>&1 | tee "$release_dir/build.log"
fi
[[ $(docker image inspect "$image" --format '{{index .Config.Labels "org.opencontainers.image.revision"}}') == "$sha" ]]

candidate=$(mktemp .release.env.XXXXXX)
revision_file=$(mktemp .source-commit.XXXXXX)
switch_started=0
draining=0
query_db() {
  compose release.env exec -T db sh -c 'psql -X -v ON_ERROR_STOP=1 -At -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
}
previous_worker=$(compose release.env ps -q video-worker 2>/dev/null || true)
finish() {
  local status=$?
  if (( switch_started )); then
    echo "Deployment interrupted or verification failed. Restoring $previous_image." >&2
    if [[ -n $previous_worker ]]; then
      compose release.env up -d --no-deps --pull never --wait --wait-timeout 110 web video-worker album-worker || status=1
    else
      compose "$candidate" stop video-worker || status=1
      compose release.env up -d --no-deps --pull never --wait --wait-timeout 110 web || status=1
    fi
  fi
  if (( draining )); then
    query_db <<< "DELETE FROM app.runtime_state WHERE key='deploy:drain'" || status=1
  fi
  rm -f -- "$candidate" "$revision_file"
  exit "$status"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

sed "s|^APP_IMAGE=.*|APP_IMAGE=$image|" release.env > "$candidate"
printf '%s\n' "$sha" > "$revision_file"
compose "$candidate" config -q
compose "$candidate" config --services | grep -Fxq video-worker || {
  echo "Install the release's production Compose configuration before deploying the video queue." >&2
  exit 1
}
compose "$candidate" config --images web | grep -Fxq "$image"
cp -p release.env "$release_dir/release.env.previous"

http_status() {
  curl -sS --max-time 12 -o /dev/null -w '%{http_code}' "$public_url$1"
}

smoke() {
  local path expected actual
  for path in / /ru /svyatyj-mykolaj /kazka /ozhyvyty-foto /create/video /create/storybook \
    /create/photo-animation /ru/create/video /ru/create/storybook /ru/create/photo-animation \
    /my-orders /tsiny /blog /404 /samples/photo_animation_cover.webp /samples/nicholas_hero_bg.mp4; do
    expected=200
    [[ $path != /404 ]] || expected=404
    if [[ $path == /samples/* ]]; then
      actual=$(curl -sS -I --max-time 12 -o /dev/null -w '%{http_code}' "$public_url$path") || return 1
    else
      actual=$(http_status "$path") || return 1
    fi
    printf '%s %s\n' "$actual" "$path"
    [[ $actual == "$expected" ]] || return 1
  done
}

# Stop new claims. Orders arriving during the switch remain durable in PostgreSQL.
draining=1
query_db <<< "INSERT INTO app.runtime_state(key,value) VALUES ('deploy:drain','1') ON CONFLICT(key) DO UPDATE SET updated_at=NOW()"
for ((attempt=1; attempt<=120; attempt++)); do
  busy=$(query_db <<< "SELECT count(*) FROM pg_locks WHERE locktype='advisory' AND classid=387214 AND objid IN (2,3,4) AND granted")
  [[ $busy != 0 ]] || break
  sleep 5
done
[[ $busy == 0 ]] || { echo "Active generation still running. Leaving current release online." >&2; exit 1; }
switch_started=1
compose "$candidate" up -d --no-deps --pull never --wait --wait-timeout 110 video-worker album-worker
compose "$candidate" up -d --no-deps --pull never --wait --wait-timeout 110 web
for ((attempt=1; attempt<=15; attempt++)); do
  [[ $(http_status /) != 200 ]] || break
  sleep 3
done
smoke
# release.env is the authoritative rollback target until the public checks pass.
mv -f -- "$candidate" release.env
switch_started=0
mv -f -- "$revision_file" SOURCE_COMMIT
echo "Deployed $sha"
