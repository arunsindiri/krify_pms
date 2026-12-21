#!/usr/bin/env bash
# Builds the whole GitHub Pages site into ./site (run from a checkout of main
# with every branch fetched):
#   main          -> /                      (the public demo)
#   other branch  -> /preview/<branch-slug>/ (check it before merging)
#   /preview/     -> a list of the previews
# A branch whose build fails is left out; it never blocks the main demo.
set -euo pipefail

DOMAIN="pms.6281401.xyz"
ROOT="$PWD"
OUT="$ROOT/site"
WORK="${RUNNER_TEMP:-/tmp}/pages-branches"
rm -rf "$OUT" "$WORK"
mkdir -p "$OUT/preview" "$WORK"

# Deep links (e.g. /preview/x/automations) reach 404.html, which sends them to
# their app as ?__spa=<path>. This script, put first in each index.html, puts
# the path back before the app starts, so the router opens the right page.
export RESTORE_SCRIPT='<script>(function(){var p=new URLSearchParams(location.search).get("__spa");if(p&&p.charAt(0)==="/"&&p.charAt(1)!=="/")history.replaceState(null,"",p)})()</script>'

# build <source dir> <public base path> <destination dir>
build() {
  (
    cd "$1"
    npm ci --no-audit --no-fund
    PAGES_BASE="$2" npm run build:demo
  )
  mkdir -p "$3"
  cp -R "$1/dist/." "$3/"
  node -e '
    const fs = require("fs")
    const file = process.argv[1]
    const html = fs.readFileSync(file, "utf8")
    fs.writeFileSync(file, html.replace("<head>", "<head>" + process.env.RESTORE_SCRIPT))
  ' "$3/index.html"
}

slug() {
  printf '%s' "$1" | tr 'A-Z' 'a-z' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//'
}

echo "::group::main -> /"
build "$ROOT" "/" "$OUT"
echo "::endgroup::"

LINKS=""
while read -r branch; do
  [ -z "$branch" ] && continue
  name="$(slug "$branch")"
  [ -z "$name" ] && continue
  echo "::group::$branch -> /preview/$name/"
  git worktree add --detach "$WORK/$name" "origin/$branch" >/dev/null
  if build "$WORK/$name" "/preview/$name/" "$OUT/preview/$name"; then
    LINKS="$LINKS<li><a href=\"/preview/$name/\">$branch</a></li>"
  else
    echo "::warning::Preview of $branch could not be built; skipped."
    rm -rf "$OUT/preview/$name"
  fi
  echo "::endgroup::"
done < <(git for-each-ref --format='%(refname:lstrip=3)' refs/remotes/origin |
  grep -vxE 'HEAD|main|gh-pages' || true)

cat > "$OUT/preview/index.html" <<EOF
<!doctype html>
<html lang="en">
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Krify PMS previews</title>
<body style="font-family: system-ui, sans-serif; max-width: 40rem; margin: 3rem auto; padding: 0 1rem">
  <h1>Branch previews</h1>
  <p>Each branch other than main, built from its latest push. <a href="/">Main demo</a></p>
  <ul>${LINKS:-<li>No other branches.</li>}</ul>
</body>
</html>
EOF

cat > "$OUT/404.html" <<'EOF'
<!doctype html>
<html lang="en">
<meta charset="utf-8" />
<title>Krify PMS</title>
<script>
  // GitHub Pages serves this page for every path without a file. Send the
  // path to the app it belongs to (a branch preview or the main demo), which
  // puts it back (see RESTORE_SCRIPT in build-pages-site.sh).
  var match = location.pathname.match(/^\/preview\/[^/]+\//)
  var root = match ? match[0] : '/'
  if (new URLSearchParams(location.search).has('__spa')) {
    // Already sent once and still missing: that preview does not exist.
    document.addEventListener('DOMContentLoaded', function () {
      document.body.innerHTML =
        '<p style="font-family: system-ui, sans-serif">Page not found. <a href="/preview/">Branch previews</a> · <a href="/">Main demo</a></p>'
    })
  } else {
    location.replace(
      root + '?__spa=' +
        encodeURIComponent(location.pathname + location.search + location.hash),
    )
  }
</script>
<body></body>
</html>
EOF

echo "$DOMAIN" > "$OUT/CNAME"
touch "$OUT/.nojekyll"
echo "Site built: main at /, previews: ${LINKS:-none}"
