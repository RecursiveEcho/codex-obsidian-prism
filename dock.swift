// Codex Prism • update only the pinned launcher's tile, without quitting either Codex.
import Foundation
import AppKit

typealias Tile = [String: Any]
let domain = "com.apple.dock" as CFString
let key = "persistent-apps" as CFString
let home = FileManager.default.homeDirectoryForCurrentUser
let folder = home.appendingPathComponent("Library/Application Support/Codex Prism")
let backup = folder.appendingPathComponent("original-dock-tile.plist")
let launcher = home.appendingPathComponent("Applications/Codex Prism.app", isDirectory: true)
let prism = "local.codex-prism.launcher"
let original = "com.openai.codex"

func stop(_ reason: String) -> Never {
    FileHandle.standardError.write(Data((reason+"\n").utf8))
    exit(1)
}
func current() -> [Tile] {
    guard let tiles = CFPreferencesCopyAppValue(key,domain) as? [Tile] else { stop("无法读取 Dock 固定项目") }
    return tiles
}
func identifier(_ item: Tile) -> String? {
    (item["tile-data"] as? Tile)?["bundle-identifier"] as? String
}
guard CommandLine.arguments.count == 2 else { stop("swift dock.swift status | install | restore") }
let action = CommandLine.arguments[1]
var items = current()
let prior = items.firstIndex { identifier($0) == original }
let slot = items.firstIndex { identifier($0) == prism }
if action == "status" {
    print("Codex \(prior.map { String($0+1) } ?? "–")  ·  Codex Prism \(slot.map { String($0+1) } ?? "–")  ·  \(items.count) 项")
    exit(0)
}
if action == "install" {
    if slot != nil { print("已固定 Codex Prism"); exit(0) }
    guard Bundle(url:launcher)?.bundleIdentifier == prism else { stop("请先运行 ./install.zsh") }
    try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
    let saved: Tile = prior.map { items[$0] } ?? [:]
    let copy = try PropertyListSerialization.data(fromPropertyList:saved,format:.binary,options:0)
    try copy.write(to:backup,options:.atomic)
    let bookmark = try launcher.bookmarkData(options:.minimalBookmark,includingResourceValuesForKeys:nil,relativeTo:nil)
    let meta: Tile = ["file-data":["_CFURLString":launcher.absoluteString,"_CFURLStringType":15] as Tile,
                      "book":bookmark,"bundle-identifier":prism,"file-label":"Codex Prism",
                      "file-type":41,"dock-extra":false,"is-beta":false]
    var entry:Tile = ["tile-type":"file-tile","tile-data":meta]
    if let i=prior {
        entry["GUID"]=items[i]["GUID"]
        items[i]=entry
    } else { items.append(entry) }
} else if action == "restore" {
    guard let i=slot else { print("Dock 中没有美化入口"); exit(0) }
    let copy = try Data(contentsOf:backup)
    guard let old = try PropertyListSerialization.propertyList(from:copy,format:nil) as? Tile,
          old.isEmpty || identifier(old)==original else {stop("原始 Dock 记录不匹配")}
    if old.isEmpty || prior != nil { items.remove(at:i) } else { items[i]=old }
} else { stop("未知操作") }
CFPreferencesSetAppValue(key,items as CFArray,domain)
guard CFPreferencesAppSynchronize(domain),
      current().map(identifier)==items.map(identifier) else { stop("Dock 写入未通过检查") }
let dock = NSRunningApplication.runningApplications(withBundleIdentifier:"com.apple.dock")
guard dock.count==1, kill(dock[0].processIdentifier,SIGTERM)==0 else { stop("偏好已写入，Dock 未刷新") }
print("已更新 Codex 的 Dock 入口")
