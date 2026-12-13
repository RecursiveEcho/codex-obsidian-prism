#!/bin/zsh
set -eu
src="${0:A:h}"
node_bin="$(command -v node)"
"$node_bin" -e 'if (Number(process.versions.node.split(".")[0]) < 24) throw Error("请使用 Node.js 24 或更高版本")'
cd "$src"
"$node_bin" test.mjs
bundle="$HOME/Applications/Codex Prism.app"
dest="$bundle/Contents"
app=$("$node_bin" --input-type=module -e 'import {app} from "./prism.mjs"; if(!app)throw Error("未找到官方 Codex"); console.log(app)')
/usr/bin/codesign -v --strict -R='identifier "com.openai.codex" and anchor apple generic and certificate leaf[subject.OU] = "2DC432GLL2"' "$app"
if [[ -d "$dest" && "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$dest/Info.plist")" != local.codex-prism.launcher ]]; then
  print -u2 "目标位置已有其他应用，未覆盖"
  exit 1
fi
mkdir -p "$dest/MacOS" "$dest/Resources"
icon=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIconFile' "$app/Contents/Info.plist")
cp "$app/Contents/Resources/${icon%.icns}.icns" "$dest/Resources/AppIcon.icns"
cat > "$dest/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Codex Prism</string>
<key>CFBundleExecutable</key><string>launch</string>
<key>CFBundleIdentifier</key><string>local.codex-prism.launcher</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.1</string>
<key>CFBundleVersion</key><string>2</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST
printf '#!/bin/zsh\ncd %q || exit 1\nnode_bin=%q\n' "$src" "$node_bin" > "$dest/MacOS/launch"
cat >> "$dest/MacOS/launch" <<'LAUNCH'
log="$HOME/Library/Logs/Codex-Prism.log"
umask 077
if [[ "${1-}" == --background ]]; then
  exec "$node_bin" prism.mjs on >"$log" 2>&1
fi
"$node_bin" prism.mjs on --show >"$log" 2>&1 || /usr/bin/osascript -e 'display alert "Codex Prism 未能打开" message "请检查独立窗口的登录状态，或查看 ~/Library/Logs/Codex-Prism.log。原窗口不会被重启。"'
LAUNCH
chmod 700 "$dest/MacOS/launch"
/usr/bin/plutil -lint "$dest/Info.plist"
/usr/bin/codesign --force -s - "$bundle"
/usr/bin/codesign -v --strict "$bundle"
if [[ "${1-}" == --dock ]]; then /usr/bin/swift dock.swift install; fi
